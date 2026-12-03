use crate::database::open_exclusive;
use crate::settings_util::{read_setting, write_setting};
use ed25519_dalek::{Signature, Verifier, VerifyingKey};
use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

/// Clave pública Ed25519 (hex). Regenerar con `node scripts/gen-license-keys.mjs` en producción.
const LICENSE_PUBLIC_KEY_HEX: &str =
    "683fd5deba30783f9a584514125190d4c60f79f15dbecb4636c4cd5f02297d88";

const TOKEN_PREFIX: &str = "GC1";
const OFFLINE_GRACE_DAYS: i64 = 14;
/// Base permanente de 30 días — no depende de ninguna promo.
/// Cambio coordinado en 3 archivos: src/config/trialPromo.ts, workers/license-api/src/trialPromo.ts, src-tauri/src/license.rs.
const TRIAL_DAYS: i64 = 30;
const TRIAL_OFFER_WINDOW_SECS: i64 = 86_400;

/// Promos de prueba: la prueba empezada dentro de la ventana (hora de Argentina) dura `days`.
/// Igual que TRIAL_PROMOS en src/config/trialPromo.ts y en workers/license-api.
struct TrialPromo {
    name: &'static str,
    starts_at: i64,
    ends_at: i64,
    days: i64,
}

const TRIAL_PROMOS: &[TrialPromo] = &[
    // 02/11/2026 00:00 a 08/11/2026 23:59:59
    TrialPromo { name: "Promo Cyber", starts_at: 1_793_588_400, ends_at: 1_794_193_199, days: 30 },
    // 09/11/2026 00:00 a 31/12/2026 23:59:59
    TrialPromo { name: "Promo Fin de Año", starts_at: 1_794_193_200, ends_at: 1_798_772_399, days: 30 },
];

fn trial_promo_at(started: i64) -> Option<&'static TrialPromo> {
    TRIAL_PROMOS
        .iter()
        .find(|p| (p.starts_at..=p.ends_at).contains(&started))
}

fn trial_length_days(started: i64) -> i64 {
    trial_promo_at(started).map_or(TRIAL_DAYS, |p| p.days.max(TRIAL_DAYS))
}

fn trial_promo_name(started: i64) -> Option<String> {
    trial_promo_at(started).map(|p| p.name.to_string())
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LicensePayload {
    pub v: u8,
    pub lid: String,
    pub plan: String,
    pub max_devices: u32,
    pub machine_id: String,
    pub pro: bool,
    pub iat: i64,
    pub key_mask: String,
    #[serde(default)]
    pub exp: i64,
    #[serde(default = "default_billing")]
    pub billing: String,
    /// Tope de productos que puso el panel para esta licencia (-1 = sin tope). Sin dato, el del plan.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub max_products: Option<i64>,
    /// Catálogo de ~200.000 productos habilitado a mano para una licencia Permanente.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub catalog_super: Option<bool>,
}

fn default_billing() -> String {
    "perpetual".to_string()
}

#[derive(Debug, Clone, Serialize)]
pub struct LicenseStatus {
    pub active: bool,
    pub plan: String,
    pub pro_enabled: bool,
    pub max_devices: u32,
    pub machine_id: String,
    pub key_mask: Option<String>,
    pub message: Option<String>,
    pub needs_activation: bool,
    pub offline_grace_days_left: Option<i32>,
    pub billing: String,
    pub expires_at: Option<i64>,
    pub days_until_expiry: Option<i32>,
    pub is_trial: bool,
    pub trial_days_left: Option<i32>,
    pub trial_offer_pending: bool,
    /// Días de la prueba en curso, o de la que empezaría hoy si todavía no hay prueba.
    pub trial_length_days: i32,
    /// "Promo Cyber" si esa prueba entra en la promo.
    pub trial_promo: Option<String>,
    /// Tope de productos puesto en el panel (-1 = sin tope; None = el del plan). Solo lo usa la Permanente.
    pub max_products: Option<i64>,
    /// Catálogo de ~200.000 productos habilitado para esta licencia Permanente.
    pub catalog_super: bool,
}

#[derive(Debug, Deserialize)]
struct ActivateResponse {
    ok: bool,
    token: Option<String>,
    plan: Option<String>,
    pro: Option<bool>,
    max_devices: Option<u32>,
    error: Option<String>,
    message: Option<String>,
}

#[derive(Debug, Deserialize)]
struct ValidateResponse {
    ok: bool,
    valid: Option<bool>,
    token: Option<String>,
    error: Option<String>,
    message: Option<String>,
}

pub(crate) fn license_api_url() -> String {
    option_env!("LICENSE_API_URL")
        .unwrap_or("https://gestion-comercios-license.walphur.workers.dev")
        .to_string()
}

fn verifying_key() -> Result<VerifyingKey, String> {
    let bytes = hex::decode(LICENSE_PUBLIC_KEY_HEX).map_err(|e| e.to_string())?;
    let arr: [u8; 32] = bytes
        .try_into()
        .map_err(|_| "clave pública de licencia inválida".to_string())?;
    VerifyingKey::from_bytes(&arr).map_err(|e| e.to_string())
}

pub fn get_machine_id() -> String {
    static MACHINE_GUID: OnceLock<String> = OnceLock::new();
    let raw = match MACHINE_GUID.get() {
        Some(guid) => guid.clone(),
        None => match machine_guid_raw() {
            Some(guid) => MACHINE_GUID.get_or_init(|| guid).clone(),
            None => fallback_machine_raw(),
        },
    };
    let digest = Sha256::digest(raw.as_bytes());
    format!("{:x}", digest)
}

fn machine_guid_raw() -> Option<String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let out = std::process::Command::new("reg")
            .creation_flags(CREATE_NO_WINDOW)
            .args([
                "query",
                r"HKLM\SOFTWARE\Microsoft\Cryptography",
                "/v",
                "MachineGuid",
            ])
            .output()
            .ok()?;
        if !out.status.success() {
            return None;
        }
        let text = String::from_utf8_lossy(&out.stdout);
        for line in text.lines() {
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 3 && parts[1].eq_ignore_ascii_case("REG_SZ") {
                return Some(parts[2].to_string());
            }
            if parts.len() >= 2 && parts[0].eq_ignore_ascii_case("MachineGuid") {
                return parts.last().map(|s| s.to_string());
            }
        }
    }
    None
}

fn fallback_machine_raw() -> String {
    let host = std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .unwrap_or_else(|_| "unknown-host".to_string());
    let user = std::env::var("USERNAME").unwrap_or_else(|_| "unknown-user".to_string());
    format!("{host}:{user}")
}

fn now_epoch() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

fn parse_token(token: &str) -> Result<(LicensePayload, Vec<u8>), String> {
    let parts: Vec<&str> = token.split('.').collect();
    if parts.len() != 3 || parts[0] != TOKEN_PREFIX {
        return Err("Formato de licencia inválido".to_string());
    }
    let payload_bytes =
        base64::Engine::decode(&base64::engine::general_purpose::URL_SAFE_NO_PAD, parts[1])
            .map_err(|e| format!("Licencia corrupta: {e}"))?;
    let sig_bytes =
        base64::Engine::decode(&base64::engine::general_purpose::URL_SAFE_NO_PAD, parts[2])
            .map_err(|e| format!("Firma inválida: {e}"))?;
    let payload: LicensePayload = serde_json::from_slice(&payload_bytes)
        .map_err(|e| format!("Datos de licencia inválidos: {e}"))?;
    Ok((payload, sig_bytes))
}

fn verify_token_signature(token: &str) -> Result<LicensePayload, String> {
    let parts: Vec<&str> = token.split('.').collect();
    if parts.len() != 3 {
        return Err("Licencia incompleta".to_string());
    }
    let signed = format!("{}.{}", parts[0], parts[1]);
    let (_, sig_bytes) = parse_token(token)?;
    let sig_arr: [u8; 64] = sig_bytes
        .try_into()
        .map_err(|_| "Firma de licencia inválida".to_string())?;
    let signature = Signature::from_bytes(&sig_arr);
    verifying_key()?
        .verify(signed.as_bytes(), &signature)
        .map_err(|_| "La licencia no es auténtica".to_string())?;
    let (payload, _) = parse_token(token)?;
    Ok(payload)
}

fn read_stored_token(conn: &Connection) -> Option<String> {
    read_setting(conn, "license_token")
}

fn clear_license_settings(conn: &Connection) -> Result<(), String> {
    write_setting(conn, "license_token", "")?;
    write_setting(conn, "license_key_mask", "")?;
    write_setting(conn, "license_key", "")?;
    write_setting(conn, "license_plan", "")?;
    write_setting(conn, "license_max_devices", "0")?;
    write_setting(conn, "pro_plan_enabled", "0")?;
    write_setting(
        conn,
        "pro_modules",
        r#"{"quotes":false,"appointments":false,"delivery_notes":false,"service_orders":false}"#,
    )?;
    Ok(())
}

/// Clave de una suscripción vencida: se guarda para reactivar sola cuando se registra el pago.
const RENEW_KEY_SETTING: &str = "license_renew_key";
const EXPIRED_FREE_MESSAGE: &str = "Tu suscripción venció. Seguís en plan gratis, con tope de productos y de ventas por mes. Cuando se registre el pago, WalQo vuelve solo a tu plan.";

fn read_renew_key(conn: &Connection) -> Option<String> {
    read_setting(conn, RENEW_KEY_SETTING)
        .map(|k| k.trim().to_uppercase())
        .filter(|k| k.len() >= 8)
}

fn clear_expired_license(conn: &Connection) {
    let key = read_setting(conn, "license_key")
        .map(|k| k.trim().to_uppercase())
        .filter(|k| k.len() >= 8)
        .or_else(|| read_renew_key(conn));
    let _ = clear_license_settings(conn);
    if let Some(k) = key {
        let _ = write_setting(conn, RENEW_KEY_SETTING, &k);
    }
}

fn renew_with_saved_key(key: String) -> LicenseStatus {
    let mut status = activate_license(key);
    let conn = match open_exclusive() {
        Ok(c) => c,
        Err(e) => return inactive_status(format!("Base de datos: {e}")),
    };
    if status.active {
        let _ = write_setting(&conn, RENEW_KEY_SETTING, "");
        status.message = Some("Se registró el pago: tu plan volvió a estar activo.".to_string());
        return status;
    }
    let reason = status.message.unwrap_or_default().to_lowercase();
    if reason.contains("revocada") || reason.contains("incorrecta") {
        let _ = write_setting(&conn, RENEW_KEY_SETTING, "");
    }
    disable_pro_modules(&conn);
    free_status(Some(EXPIRED_FREE_MESSAGE.to_string()))
}

fn write_license_settings(
    conn: &Connection,
    token: &str,
    payload: &LicensePayload,
) -> Result<(), String> {
    write_setting(conn, "license_token", token)?;
    write_setting(conn, "license_key_mask", &payload.key_mask)?;
    write_setting(conn, "license_plan", &payload.plan)?;
    write_setting(
        conn,
        "license_max_devices",
        &payload.max_devices.to_string(),
    )?;
    write_setting(conn, "license_last_online_at", &now_epoch().to_string())?;
    write_setting(conn, "pro_plan_enabled", if payload.pro { "1" } else { "0" })?;
    // No prender todos los módulos: en comercios (ropa, kiosco…) el menú PRO queda vacío
    // hasta que el usuario active lo que necesita en Planes y módulos.
    if !payload.pro {
        write_setting(
            conn,
            "pro_modules",
            r#"{"quotes":false,"appointments":false,"delivery_notes":false,"service_orders":false}"#,
        )?;
    }
    Ok(())
}

fn read_trial_started_at(conn: &Connection) -> Option<i64> {
    read_setting(conn, "trial_started_at")?
        .parse::<i64>()
        .ok()
        .filter(|ts| *ts > 0)
}

fn trial_expires_at(started: i64) -> i64 {
    started + trial_length_days(started) * 86_400
}

fn trial_days_left(started: i64) -> i32 {
    let left = (trial_expires_at(started) - now_epoch()) / 86_400;
    left.max(0) as i32
}

fn trial_expired(started: i64) -> bool {
    now_epoch() >= trial_expires_at(started)
}

/// get_license_status corre en cada venta y pantalla: escribir sin cambios toma la base
/// y espera a cualquier transacción abierta del frontend.
fn write_setting_if_changed(conn: &Connection, key: &str, value: &str) -> Result<(), String> {
    if read_setting(conn, key).as_deref() == Some(value) {
        return Ok(());
    }
    write_setting(conn, key, value)
}

fn enable_trial_pro_modules(conn: &Connection) -> Result<(), String> {
    write_setting_if_changed(conn, "pro_plan_enabled", "1")?;
    // Habilita el plan Pro en settings, pero no fuerza el menú (turnos/órdenes/etc.).
    // Cada rubro activa lo que corresponde; comercios quedan limpios.
    Ok(())
}

fn read_first_open_at(conn: &Connection) -> Option<i64> {
    read_setting(conn, "first_open_at")?
        .parse::<i64>()
        .ok()
        .filter(|ts| *ts > 0)
}

fn trial_offer_was_shown(conn: &Connection) -> bool {
    read_setting(conn, "trial_offer_shown").as_deref() == Some("1")
}

fn mark_trial_offer_shown(conn: &Connection) -> Result<(), String> {
    write_setting(conn, "trial_offer_shown", "1")
}

fn ensure_first_open_at(conn: &Connection) -> Result<i64, String> {
    if let Some(ts) = read_first_open_at(conn) {
        return Ok(ts);
    }
    let now = now_epoch();
    write_setting(conn, "first_open_at", &now.to_string())?;
    Ok(now)
}

fn install_has_sales(conn: &Connection) -> bool {
    conn.query_row("SELECT COUNT(*) FROM sales", [], |r| r.get::<_, i64>(0))
        .map(|n| n > 0)
        .unwrap_or(true)
}

/// Sin cuenta ni ventas, la pantalla de cuenta vuelve aunque pase la ventana de 24 h.
fn should_show_trial_offer(conn: &Connection) -> bool {
    if trial_offer_was_shown(conn) {
        return false;
    }
    if read_setting(conn, "account_verified").as_deref() == Some("1") {
        return false;
    }
    let first = match read_first_open_at(conn) {
        Some(ts) => ts,
        None => return true,
    };
    if now_epoch() - first < TRIAL_OFFER_WINDOW_SECS {
        return true;
    }
    !install_has_sales(conn)
}

fn start_trial(conn: &Connection) -> Result<i64, String> {
    if let Some(ts) = read_trial_started_at(conn) {
        return Ok(ts);
    }
    let now = now_epoch();
    write_setting(conn, "trial_started_at", &now.to_string())?;
    mark_trial_offer_shown(conn)?;
    enable_trial_pro_modules(conn)?;
    Ok(now)
}

fn trial_offer_pending_status() -> LicenseStatus {
    let days = trial_length_days(now_epoch());
    LicenseStatus {
        active: false,
        plan: "none".to_string(),
        pro_enabled: false,
        max_devices: 0,
        machine_id: get_machine_id(),
        key_mask: None,
        message: Some(format!(
            "Probá WalQo {days} días con Pro+ (taller, ARCA y más), o seguí en plan gratis."
        )),
        needs_activation: true,
        offline_grace_days_left: None,
        billing: "none".to_string(),
        expires_at: None,
        days_until_expiry: None,
        is_trial: false,
        trial_days_left: None,
        trial_offer_pending: true,
        trial_length_days: days as i32,
        trial_promo: trial_promo_name(now_epoch()),
        max_products: None,
        catalog_super: false,
    }
}

fn status_from_trial(started: i64) -> LicenseStatus {
    let days_left = trial_days_left(started);
    LicenseStatus {
        active: true,
        plan: "trial".to_string(),
        pro_enabled: true,
        max_devices: 1,
        machine_id: get_machine_id(),
        key_mask: None,
        message: Some(format!(
            "Prueba gratuita · {days_left} día(s) restante(s)"
        )),
        needs_activation: false,
        offline_grace_days_left: None,
        billing: "trial".to_string(),
        expires_at: Some(trial_expires_at(started)),
        days_until_expiry: Some(days_left),
        is_trial: true,
        trial_days_left: Some(days_left),
        trial_offer_pending: false,
        trial_length_days: trial_length_days(started) as i32,
        trial_promo: trial_promo_name(started),
        max_products: None,
        catalog_super: false,
    }
}

fn free_status(message: Option<String>) -> LicenseStatus {
    LicenseStatus {
        active: true,
        plan: "free".to_string(),
        pro_enabled: false,
        max_devices: 1,
        machine_id: get_machine_id(),
        key_mask: None,
        message: Some(message.unwrap_or_else(|| {
            "Plan gratis · con tope de productos y de ventas por mes".to_string()
        })),
        needs_activation: false,
        offline_grace_days_left: None,
        billing: "free".to_string(),
        expires_at: None,
        days_until_expiry: None,
        is_trial: false,
        trial_days_left: None,
        trial_offer_pending: false,
        trial_length_days: trial_length_days(now_epoch()) as i32,
        trial_promo: trial_promo_name(now_epoch()),
        max_products: None,
        catalog_super: false,
    }
}

fn disable_pro_modules(conn: &Connection) {
    write_setting_if_changed(conn, "pro_plan_enabled", "0").ok();
    write_setting_if_changed(
        conn,
        "pro_modules",
        r#"{"quotes":false,"appointments":false,"delivery_notes":false,"service_orders":false}"#,
    )
    .ok();
}

fn evaluate_trial(conn: &Connection) -> LicenseStatus {
    if let Some(started) = read_trial_started_at(conn) {
        if trial_expired(started) {
            disable_pro_modules(conn);
            return free_status(Some(
                "Tu prueba Pro terminó. Seguís en plan gratis, con tope de productos y de ventas por mes. Activá WalQo Completo o Pro cuando quieras."
                    .to_string(),
            ));
        }
        let _ = enable_trial_pro_modules(conn);
        return status_from_trial(started);
    }

    let _ = ensure_first_open_at(conn);

    if should_show_trial_offer(conn) {
        return trial_offer_pending_status();
    }

    if !trial_offer_was_shown(conn) {
        mark_trial_offer_shown(conn).ok();
    }

    disable_pro_modules(conn);
    free_status(None)
}

fn offline_grace_days_left(conn: &Connection) -> Option<i32> {
    let last = read_setting(conn, "license_last_online_at")?
        .parse::<i64>()
        .ok()?;
    let elapsed_days = (now_epoch() - last) / 86_400;
    let left = OFFLINE_GRACE_DAYS - elapsed_days;
    Some(left.max(0) as i32)
}

fn subscription_expired(payload: &LicensePayload) -> bool {
    payload.exp > 0 && now_epoch() > payload.exp
}

fn days_until_expiry(payload: &LicensePayload) -> Option<i32> {
    if payload.exp <= 0 {
        return None;
    }
    let left = (payload.exp - now_epoch()) / 86_400;
    Some(left.max(0) as i32)
}

fn validate_local(conn: &Connection) -> Result<LicensePayload, String> {
    let token = read_stored_token(conn).ok_or("Sin licencia activada")?;
    let payload = verify_token_signature(&token)?;
    if subscription_expired(&payload) {
        return Err(
            "Tu suscripción venció. Contactá a Waltech por WhatsApp para renovar.".to_string(),
        );
    }
    let machine_id = get_machine_id();
    if payload.machine_id != machine_id {
        return Err(
            "Esta licencia está activada en otra PC. Contactá a Waltech para transferirla."
                .to_string(),
        );
    }
    Ok(payload)
}

fn status_from_payload(
    conn: &Connection,
    payload: &LicensePayload,
    needs_activation: bool,
    message: Option<String>,
) -> LicenseStatus {
    LicenseStatus {
        active: true,
        plan: payload.plan.clone(),
        pro_enabled: payload.pro,
        max_devices: payload.max_devices,
        machine_id: get_machine_id(),
        key_mask: Some(payload.key_mask.clone()),
        message,
        needs_activation,
        offline_grace_days_left: if payload.exp > 0 {
            None
        } else {
            offline_grace_days_left(conn)
        },
        billing: if payload.billing.is_empty() {
            "perpetual".to_string()
        } else {
            payload.billing.clone()
        },
        expires_at: if payload.exp > 0 {
            Some(payload.exp)
        } else {
            None
        },
        days_until_expiry: days_until_expiry(payload),
        is_trial: false,
        trial_days_left: None,
        trial_offer_pending: false,
        trial_length_days: trial_length_days(now_epoch()) as i32,
        trial_promo: trial_promo_name(now_epoch()),
        max_products: payload.max_products,
        catalog_super: payload.catalog_super.unwrap_or(false),
    }
}

fn inactive_status(message: impl Into<String>) -> LicenseStatus {
    LicenseStatus {
        active: false,
        plan: "none".to_string(),
        pro_enabled: false,
        max_devices: 0,
        machine_id: get_machine_id(),
        key_mask: None,
        message: Some(message.into()),
        needs_activation: true,
        offline_grace_days_left: None,
        billing: "none".to_string(),
        expires_at: None,
        days_until_expiry: None,
        is_trial: false,
        trial_days_left: None,
        trial_offer_pending: false,
        trial_length_days: trial_length_days(now_epoch()) as i32,
        trial_promo: trial_promo_name(now_epoch()),
        max_products: None,
        catalog_super: false,
    }
}

/// Productos activos (sin ejemplos) de la licencia Permanente. Igual que PERMANENT_MAX_PRODUCTS en src/config/planEntitlements.ts.
pub const PERMANENT_MAX_PRODUCTS: u32 = 1000;

/// Tope de la Permanente: el del panel si lo hay (-1 = sin tope → None), si no PERMANENT_MAX_PRODUCTS.
/// Igual que permanentMaxProducts() en src/config/planEntitlements.ts.
pub fn permanent_max_products(status: &LicenseStatus) -> Option<u32> {
    match status.max_products {
        Some(n) if n < 0 => None,
        Some(n) if n > 0 => Some(n.min(u32::MAX as i64) as u32),
        _ => Some(PERMANENT_MAX_PRODUCTS),
    }
}

/// Licencia Permanente (pago único). Misma regla que resolvePlanEntitlements() → PERMANENT en src/config/planEntitlements.ts.
pub fn is_permanent_plan(status: &LicenseStatus) -> bool {
    if !status.active || status.is_trial || status.billing == "trial" || status.plan == "trial" {
        return false;
    }
    if status.plan == "free" || status.billing == "free" {
        return false;
    }
    match status.billing.as_str() {
        "perpetual" => true,
        "monthly" => false,
        _ => status.plan == "basic" && !status.pro_enabled,
    }
}

static E2E_BILLING_OVERRIDE: Mutex<Option<String>> = Mutex::new(None);

/// Solo E2E: fuerza billing del bypass (`monthly` | `perpetual` | `trial` | `free`).
pub fn e2e_set_billing_override(billing: &str) -> Result<(), String> {
    let normalized = billing.trim().to_lowercase();
    match normalized.as_str() {
        "monthly" | "perpetual" | "trial" | "free" => {
            *E2E_BILLING_OVERRIDE.lock().unwrap() = Some(normalized);
            Ok(())
        }
        _ => Err("billing E2E inválido (monthly|perpetual|trial|free)".into()),
    }
}

pub fn e2e_clear_billing_override() {
    *E2E_BILLING_OVERRIDE.lock().unwrap() = None;
}

fn e2e_billing() -> String {
    E2E_BILLING_OVERRIDE
        .lock()
        .unwrap()
        .clone()
        .unwrap_or_else(|| "monthly".to_string())
}

fn dev_license_bypass() -> Option<LicenseStatus> {
    let e2e = std::env::var("GESTION_E2E").ok().as_deref() == Some("1");
    let dev =
        cfg!(debug_assertions) && std::env::var("GESTION_LICENSE_DEV").ok().as_deref() == Some("1");
    if e2e || dev {
        let billing = if e2e {
            e2e_billing()
        } else {
            "perpetual".to_string()
        };
        let is_free = billing == "free";
        let is_trial = billing == "trial";
        return Some(LicenseStatus {
            active: !is_free,
            plan: if is_free {
                "free".to_string()
            } else if is_trial || billing == "monthly" {
                "pro".to_string()
            } else {
                "basic".to_string()
            },
            pro_enabled: !is_free && (billing == "monthly" || is_trial),
            max_devices: 99,
            machine_id: get_machine_id(),
            key_mask: Some(if e2e { "E2E" } else { "DEV" }.to_string()),
            message: Some(if e2e {
                format!("Modo pruebas E2E ({billing})")
            } else {
                "Modo desarrollo sin licencia".to_string()
            }),
            needs_activation: false,
            offline_grace_days_left: None,
            billing,
            expires_at: None,
            days_until_expiry: None,
            is_trial,
            trial_days_left: if is_trial { Some(TRIAL_DAYS as i32) } else { None },
            trial_offer_pending: false,
            trial_length_days: TRIAL_DAYS as i32,
            trial_promo: None,
            max_products: None,
            catalog_super: false,
        });
    }
    None
}

pub fn get_license_status() -> LicenseStatus {
    if let Some(status) = dev_license_bypass() {
        return status;
    }

    let conn = match open_exclusive() {
        Ok(c) => c,
        Err(e) => return inactive_status(format!("Base de datos: {e}")),
    };

    report_app_open_once(&conn);

    let has_token = read_stored_token(&conn)
        .map(|t| !t.trim().is_empty())
        .unwrap_or(false);
    if !has_token {
        if read_renew_key(&conn).is_some() {
            disable_pro_modules(&conn);
            return free_status(Some(EXPIRED_FREE_MESSAGE.to_string()));
        }
        return evaluate_trial(&conn);
    }

    match validate_local(&conn) {
        Ok(payload) => status_from_payload(&conn, &payload, false, None),
        Err(msg) => {
            let lower = msg.to_lowercase();
            if lower.contains("venció") || lower.contains("vencida") {
                clear_expired_license(&conn);
                return free_status(Some(EXPIRED_FREE_MESSAGE.to_string()));
            }
            inactive_status(msg)
        }
    }
}

fn post_json<T: for<'de> Deserialize<'de>>(
    path: &str,
    body: &serde_json::Value,
) -> Result<T, String> {
    let url = format!("{}{}", license_api_url(), path);
    let client = reqwest::blocking::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .map_err(|e| e.to_string())?;
    let res = client
        .post(&url)
        .json(body)
        .send()
        .map_err(|e| format!("Sin conexión al servidor de licencias: {e}"))?;
    let status = res.status();
    let text = res.text().map_err(|e| e.to_string())?;
    if !status.is_success() {
        if let Ok(err) = serde_json::from_str::<ActivateResponse>(&text) {
            return Err(err
                .message
                .or(err.error)
                .unwrap_or_else(|| "Error de activación".to_string()));
        }
        return Err(format!("Servidor de licencias respondió {status}"));
    }
    serde_json::from_str(&text).map_err(|e| format!("Respuesta inválida del servidor: {e}"))
}

pub fn activate_license(key: String) -> LicenseStatus {
    if let Some(status) = dev_license_bypass() {
        return status;
    }

    let key = key.trim().to_uppercase();
    if key.len() < 8 {
        return inactive_status("Clave de licencia inválida");
    }

    let body = serde_json::json!({
        "key": key,
        "machine_id": get_machine_id(),
        "app": "gestion-comercios",
        "app_version": product_version(),
        "device_name": computer_name(),
    });

    let resp: ActivateResponse = match post_json("/v1/activate", &body) {
        Ok(r) => r,
        Err(e) => return inactive_status(e),
    };

    if !resp.ok {
        return inactive_status(
            resp.message
                .or(resp.error)
                .unwrap_or_else(|| "No se pudo activar la licencia".to_string()),
        );
    }

    let token = match resp.token {
        Some(t) => t,
        None => return inactive_status("El servidor no devolvió la licencia"),
    };

    let payload = match verify_token_signature(&token) {
        Ok(p) => p,
        Err(e) => return inactive_status(e),
    };

    let conn = match open_exclusive() {
        Ok(c) => c,
        Err(e) => return inactive_status(format!("Base de datos: {e}")),
    };

    if let Err(e) = write_license_settings(&conn, &token, &payload) {
        return inactive_status(e);
    }
    // Clave completa para servicios cloud (p. ej. panel web del dueño).
    let _ = write_setting(&conn, "license_key", &key);

    status_from_payload(
        &conn,
        &payload,
        false,
        Some("Licencia activada correctamente".to_string()),
    )
}

pub fn refresh_license_online() -> LicenseStatus {
    if let Some(status) = dev_license_bypass() {
        return status;
    }

    // Leer token y cerrar la conexión ANTES del HTTP. Mantener un Connection
    // abierto durante post_json (hasta 20s) deja locks de lectura SQLite y
    // congela el frontend ("No responde") en cada transición de pantalla.
    let token = {
        let conn = match open_exclusive() {
            Ok(c) => c,
            Err(e) => return inactive_status(format!("Base de datos: {e}")),
        };
        match read_stored_token(&conn) {
            Some(t) if !t.trim().is_empty() => t,
            _ => match read_renew_key(&conn) {
                Some(key) => {
                    drop(conn);
                    return renew_with_saved_key(key);
                }
                None => return evaluate_trial(&conn),
            },
        }
    };

    let body = serde_json::json!({
        "token": token,
        "machine_id": get_machine_id(),
        "app_version": product_version(),
        "device_name": computer_name(),
    });

    let resp: ValidateResponse = match post_json("/v1/validate", &body) {
        Ok(r) => r,
        Err(e) => {
            let conn = match open_exclusive() {
                Ok(c) => c,
                Err(_) => return inactive_status(e),
            };
            if e.to_lowercase().contains("venció") {
                clear_expired_license(&conn);
                return free_status(Some(EXPIRED_FREE_MESSAGE.to_string()));
            }
            if let Ok(payload) = validate_local(&conn) {
                if subscription_expired(&payload) {
                    clear_expired_license(&conn);
                    return free_status(Some(EXPIRED_FREE_MESSAGE.to_string()));
                }
                if let Some(left) = offline_grace_days_left(&conn) {
                    if left > 0 {
                        return status_from_payload(
                            &conn,
                            &payload,
                            false,
                            Some(format!("Modo offline ({left} días restantes)")),
                        );
                    }
                }
            }
            return inactive_status(e);
        }
    };

    let conn = match open_exclusive() {
        Ok(c) => c,
        Err(e) => return inactive_status(format!("Base de datos: {e}")),
    };

    if !resp.ok || resp.valid != Some(true) {
        let msg = resp
            .message
            .or(resp.error)
            .unwrap_or_else(|| "Licencia no válida".to_string());
        if msg.to_lowercase().contains("venció") {
            clear_expired_license(&conn);
            return free_status(Some(EXPIRED_FREE_MESSAGE.to_string()));
        }
        let _ = clear_license_settings(&conn);
        return inactive_status(msg);
    }

    if let Some(new_token) = resp.token {
        if let Ok(payload) = verify_token_signature(&new_token) {
            let _ = write_license_settings(&conn, &new_token, &payload);
            return status_from_payload(&conn, &payload, false, None);
        }
    }

    if let Ok(payload) = validate_local(&conn) {
        write_setting(&conn, "license_last_online_at", &now_epoch().to_string()).ok();
        return status_from_payload(&conn, &payload, false, None);
    }

    inactive_status("Licencia no válida")
}

fn report_trial_start_async() {
    let machine_id = get_machine_id();
    let version = product_version();
    std::thread::spawn(move || {
        let body = serde_json::json!({
            "machine_id": machine_id,
            "app_version": version,
        });
        let url = format!("{}{}", license_api_url(), "/v1/trial/start");
        let _ = reqwest::blocking::Client::builder()
            .timeout(std::time::Duration::from_secs(8))
            .build()
            .and_then(|c| c.post(&url).json(&body).send());
    });
}

/// Versión de producto (tauri.conf), no la de Cargo.toml del crate.
fn product_version() -> String {
    let conf: serde_json::Value =
        serde_json::from_str(include_str!("../tauri.conf.json")).unwrap_or_default();
    conf.get("version")
        .and_then(|v| v.as_str())
        .unwrap_or(env!("CARGO_PKG_VERSION"))
        .to_string()
}

/// Nombre de Windows de la PC, para reconocerla en el panel de licencias.
fn computer_name() -> Option<String> {
    std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .ok()
        .map(|s| s.trim().chars().take(64).collect::<String>())
        .filter(|s| !s.is_empty())
}

/// Una sola vez por PC: la app se abrió (midió el embudo descarga → uso).
/// Se difiere a un hilo para no pelear el lock SQLite con el frontend.
fn report_app_open_once(conn: &Connection) {
    static STARTED: AtomicBool = AtomicBool::new(false);

    if read_setting(conn, "telemetry_open_reported").as_deref() == Some("1") {
        maybe_retry_trial_report(conn);
        return;
    }
    if STARTED.swap(true, Ordering::SeqCst) {
        return;
    }

    std::thread::spawn(|| {
        std::thread::sleep(Duration::from_millis(1200));
        let machine_id = get_machine_id();
        let version = product_version();
        {
            let Ok(conn) = open_exclusive() else {
                STARTED.store(false, Ordering::SeqCst);
                return;
            };
            if read_setting(&conn, "telemetry_open_reported").as_deref() == Some("1") {
                maybe_retry_trial_report(&conn);
                return;
            }
            if write_setting(&conn, "telemetry_open_reported", "1").is_err() {
                STARTED.store(false, Ordering::SeqCst);
                return;
            }
            maybe_retry_trial_report(&conn);
        } // soltar SQLite antes del HTTP

        let body = serde_json::json!({
            "machine_id": machine_id,
            "app_version": version,
        });
        let url = format!("{}{}", license_api_url(), "/v1/telemetry/open");
        if let Ok(c) = reqwest::blocking::Client::builder()
            .timeout(Duration::from_secs(8))
            .build()
        {
            let _ = c.post(&url).json(&body).send();
        }
    });
}

fn maybe_retry_trial_report(conn: &Connection) {
    if read_trial_started_at(conn).is_none() {
        return;
    }
    if read_setting(conn, "telemetry_trial_reported").as_deref() == Some("1") {
        return;
    }
    write_setting(conn, "telemetry_trial_reported", "1").ok();
    report_trial_start_async();
}

pub fn start_trial_license() -> LicenseStatus {
    if let Some(status) = dev_license_bypass() {
        return status;
    }

    let conn = match open_exclusive() {
        Ok(c) => c,
        Err(e) => return inactive_status(format!("Base de datos: {e}")),
    };

    let has_token = read_stored_token(&conn)
        .map(|t| !t.trim().is_empty())
        .unwrap_or(false);
    if has_token {
        return get_license_status();
    }

    let trial_new = read_trial_started_at(&conn).is_none();

    match start_trial(&conn) {
        Ok(started) => {
            if trial_new {
                write_setting(&conn, "telemetry_trial_reported", "1").ok();
                report_trial_start_async();
            }
            status_from_trial(started)
        }
        Err(e) => inactive_status(e),
    }
}

pub fn skip_trial_offer() -> LicenseStatus {
    if let Some(status) = dev_license_bypass() {
        return status;
    }

    let conn = match open_exclusive() {
        Ok(c) => c,
        Err(e) => return inactive_status(format!("Base de datos: {e}")),
    };

    let has_token = read_stored_token(&conn)
        .map(|t| !t.trim().is_empty())
        .unwrap_or(false);
    if has_token {
        return get_license_status();
    }

    mark_trial_offer_shown(&conn).ok();
    disable_pro_modules(&conn);
    let days = trial_length_days(now_epoch());
    free_status(Some(format!(
        "Plan gratis activado, con tope de productos y de ventas por mes. Probá Pro {days} días o activá una licencia cuando quieras."
    )))
}

#[derive(Debug, Clone, Serialize)]
pub struct BiAuthResponse {
    pub token: String,
    pub machine_id: String,
    pub show_profits: bool,
}

#[derive(Debug, Deserialize)]
struct TrialBiTokenResponse {
    ok: bool,
    token: Option<String>,
    message: Option<String>,
}

fn read_show_profits(conn: &Connection) -> bool {
    let user_id: i64 = read_setting(conn, "current_user_id")
        .and_then(|s| s.parse().ok())
        .unwrap_or(1);
    let role: String = conn
        .query_row(
            "SELECT role FROM users WHERE id = ?1 AND active = 1",
            [user_id],
            |r| r.get(0),
        )
        .unwrap_or_else(|_| "cashier".to_string());
    matches!(role.as_str(), "admin" | "manager")
}

fn fetch_trial_bi_token(machine_id: &str) -> Result<String, String> {
    let body = serde_json::json!({ "machine_id": machine_id });
    let res: TrialBiTokenResponse = post_json("/v1/trial/bi-token", &body)?;
    res.token
        .filter(|t| !t.trim().is_empty())
        .ok_or_else(|| res.message.unwrap_or_else(|| "No se pudo obtener token de prueba.".to_string()))
}

fn post_trial_start(machine_id: &str) {
    let body = serde_json::json!({ "machine_id": machine_id, "app_version": env!("CARGO_PKG_VERSION") });
    let _ = post_json::<serde_json::Value>("/v1/trial/start", &body);
}

pub fn get_bi_auth() -> Result<BiAuthResponse, String> {
    let machine_id = get_machine_id();
    let conn = open_exclusive()?;
    let show_profits = read_show_profits(&conn);

    if let Some(token) = read_stored_token(&conn) {
        if validate_local(&conn).is_ok() {
            let (payload, _) = parse_token(&token)?;
            if payload.billing == "monthly" || payload.billing == "trial" {
                return Ok(BiAuthResponse {
                    token,
                    machine_id,
                    show_profits,
                });
            }
            if payload.billing == "perpetual" {
                return Err("Inteligencia IA requiere plan mensual o prueba activa.".to_string());
            }
        }
    }

    if let Some(started) = read_trial_started_at(&conn) {
        if !trial_expired(started) {
            let token = fetch_trial_bi_token(&machine_id)?;
            return Ok(BiAuthResponse {
                token,
                machine_id,
                show_profits,
            });
        }
    }

    if std::env::var("GESTION_E2E").ok().as_deref() == Some("1") {
        post_trial_start(&machine_id);
        if let Ok(token) = fetch_trial_bi_token(&machine_id) {
            return Ok(BiAuthResponse {
                token,
                machine_id,
                show_profits: true,
            });
        }
    }

    Err("Inteligencia IA requiere plan mensual o prueba activa.".to_string())
}

#[derive(Debug, Deserialize)]
struct PortalPushApiResponse {
    #[serde(default)]
    ok: bool,
    #[serde(default)]
    message: Option<String>,
    #[serde(default)]
    error: Option<String>,
}

fn portal_push_error_message(status: reqwest::StatusCode, text: &str) -> String {
    if let Ok(v) = serde_json::from_str::<serde_json::Value>(text) {
        if let Some(m) = v.get("message").and_then(|x| x.as_str()).map(str::trim) {
            if !m.is_empty() {
                return m.to_string();
            }
        }
        if let Some(m) = v.get("error").and_then(|x| x.as_str()).map(str::trim) {
            if !m.is_empty() && m != "INTERNAL" {
                return m.to_string();
            }
        }
    }
    if let Ok(parsed) = serde_json::from_str::<PortalPushApiResponse>(text) {
        if let Some(m) = parsed.message.filter(|s| !s.trim().is_empty()) {
            return m;
        }
        if let Some(m) = parsed.error.filter(|s| !s.trim().is_empty() && s != "INTERNAL") {
            return m;
        }
    }
    match status.as_u16() {
        401 | 403 => "Licencia o sesión rechazada. Reactivá la licencia en Configuración.".into(),
        404 => "Licencia no encontrada en el servidor.".into(),
        429 => "Demasiados intentos. Esperá un minuto e intentá de nuevo.".into(),
        500..=599 => {
            "Error del servidor al guardar el resumen. Probá de nuevo en un minuto.".into()
        }
        code => format!("No se pudo subir el resumen (código {code})."),
    }
}

/// Sube el snapshot del panel web del dueño vía HTTP nativo (evita «Failed to fetch» del WebView).
pub fn push_owner_portal_snapshot(snapshot: serde_json::Value) -> Result<(), String> {
    let conn = open_exclusive().map_err(|e| format!("Base de datos: {e}"))?;
    let token = read_setting(&conn, "license_token")
        .map(|t| t.trim().to_string())
        .filter(|t| t.starts_with("GC1."));
    let license_key = read_setting(&conn, "license_key")
        .or_else(|| read_setting(&conn, "account_license_key"))
        .map(|k| k.trim().to_uppercase())
        .filter(|k| k.len() >= 8);
    if token.is_none() && license_key.is_none() {
        return Err(
            "No hay licencia activa en esta PC. Activá Pro+ o iniciá sesión con tu cuenta WalQo."
                .into(),
        );
    }
    let account_email = read_setting(&conn, "account_email")
        .map(|e| e.trim().to_lowercase())
        .filter(|e| !e.is_empty());
    let device_name = snapshot
        .get("device_name")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string())
        .filter(|s| !s.is_empty())
        .or_else(|| {
            read_setting(&conn, "lan_sync_device_code")
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
        })
        .unwrap_or_else(|| "PC".into());

    // Preferir token; si falla el servidor por token, el Worker aún puede usar license_key.
    let mut body = serde_json::json!({
        "machine_id": get_machine_id(),
        "device_name": device_name,
        "account_email": account_email,
        "snapshot": snapshot,
    });
    if let Some(t) = token {
        body["token"] = serde_json::Value::String(t);
    }
    if let Some(k) = license_key {
        body["license_key"] = serde_json::Value::String(k);
    }

    let url = format!("{}/v1/portal/push", license_api_url());
    let client = reqwest::blocking::Client::builder()
        .timeout(std::time::Duration::from_secs(25))
        .build()
        .map_err(|e| format!("No se pudo iniciar la conexión: {e}"))?;
    let res = client
        .post(&url)
        .header("content-type", "application/json")
        .json(&body)
        .send()
        .map_err(|e| {
            format!(
                "Sin internet o el servidor no responde. Revisá la conexión e intentá de nuevo. ({e})"
            )
        })?;
    let status = res.status();
    let text = res
        .text()
        .map_err(|e| format!("Respuesta inválida del servidor: {e}"))?;
    if status.is_success() {
        if let Ok(parsed) = serde_json::from_str::<PortalPushApiResponse>(&text) {
            if parsed.ok {
                return Ok(());
            }
        } else if text.trim().is_empty() || text.contains("\"ok\":true") {
            return Ok(());
        }
    }
    Err(portal_push_error_message(status, &text))
}

/// Código «Recomendá WalQo» del comercio y cuántos locales lo usaron (`/v1/referral`).
pub fn fetch_referral() -> Result<serde_json::Value, String> {
    let license_key = {
        let conn = open_exclusive().map_err(|e| format!("Base de datos: {e}"))?;
        read_setting(&conn, "license_key")
            .or_else(|| read_setting(&conn, "account_license_key"))
            .map(|k| k.trim().to_uppercase())
            .filter(|k| k.len() >= 8)
    }
    .ok_or_else(|| "Iniciá sesión con tu cuenta WalQo para tener tu código.".to_string())?;

    let client = reqwest::blocking::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .map_err(|e| format!("No se pudo iniciar la conexión: {e}"))?;
    let res = client
        .post(format!("{}/v1/referral", license_api_url()))
        .json(&serde_json::json!({ "license_key": license_key }))
        .send()
        .map_err(|_| "Sin internet o el servidor no responde. Probá de nuevo en un rato.".to_string())?;
    let ok = res.status().is_success();
    let body: serde_json::Value = res
        .json()
        .map_err(|e| format!("Respuesta inválida del servidor: {e}"))?;
    if ok {
        Ok(body)
    } else {
        Err(body
            .get("message")
            .and_then(|m| m.as_str())
            .unwrap_or("No se pudo traer tu código.")
            .to_string())
    }
}

/// Sube el historial del taller para el portal web del cliente (patente/DNI).
pub fn push_workshop_portal_snapshot(snapshot: serde_json::Value) -> Result<(), String> {
    let conn = open_exclusive().map_err(|e| format!("Base de datos: {e}"))?;
    let token = read_setting(&conn, "license_token")
        .map(|t| t.trim().to_string())
        .filter(|t| t.starts_with("GC1."));
    let license_key = read_setting(&conn, "license_key")
        .or_else(|| read_setting(&conn, "account_license_key"))
        .map(|k| k.trim().to_uppercase())
        .filter(|k| k.len() >= 8);
    if token.is_none() && license_key.is_none() {
        return Err(
            "No hay licencia activa en esta PC. Activá Pro+ o iniciá sesión con tu cuenta WalQo."
                .into(),
        );
    }
    let account_email = read_setting(&conn, "account_email")
        .map(|e| e.trim().to_lowercase())
        .filter(|e| !e.is_empty());

    let mut body = serde_json::json!({
        "machine_id": get_machine_id(),
        "account_email": account_email,
        "snapshot": snapshot,
    });
    if let Some(t) = token {
        body["token"] = serde_json::Value::String(t);
    }
    if let Some(k) = license_key {
        body["license_key"] = serde_json::Value::String(k);
    }

    let url = format!("{}/v1/workshop-portal/push", license_api_url());
    let client = reqwest::blocking::Client::builder()
        .timeout(std::time::Duration::from_secs(45))
        .build()
        .map_err(|e| format!("No se pudo iniciar la conexión: {e}"))?;
    let res = client
        .post(&url)
        .header("content-type", "application/json")
        .json(&body)
        .send()
        .map_err(|e| {
            format!(
                "Sin internet o el servidor no responde. Revisá la conexión e intentá de nuevo. ({e})"
            )
        })?;
    let status = res.status();
    let text = res
        .text()
        .map_err(|e| format!("Respuesta inválida del servidor: {e}"))?;
    if status.is_success() {
        if let Ok(parsed) = serde_json::from_str::<PortalPushApiResponse>(&text) {
            if parsed.ok {
                return Ok(());
            }
        } else if text.trim().is_empty() || text.contains("\"ok\":true") {
            return Ok(());
        }
    }
    Err(portal_push_error_message(status, &text))
}

/// Sube la carta pública (gastronomía) para walqo.pro/carta.
pub fn push_menu_portal_snapshot(snapshot: serde_json::Value) -> Result<(), String> {
    let conn = open_exclusive().map_err(|e| format!("Base de datos: {e}"))?;
    let token = read_setting(&conn, "license_token")
        .map(|t| t.trim().to_string())
        .filter(|t| t.starts_with("GC1."));
    let license_key = read_setting(&conn, "license_key")
        .or_else(|| read_setting(&conn, "account_license_key"))
        .map(|k| k.trim().to_uppercase())
        .filter(|k| k.len() >= 8);
    if token.is_none() && license_key.is_none() {
        return Err(
            "No hay licencia activa en esta PC. Activá Pro+ o iniciá sesión con tu cuenta WalQo."
                .into(),
        );
    }
    let account_email = read_setting(&conn, "account_email")
        .map(|e| e.trim().to_lowercase())
        .filter(|e| !e.is_empty());

    let mut body = serde_json::json!({
        "machine_id": get_machine_id(),
        "account_email": account_email,
        "snapshot": snapshot,
    });
    if let Some(t) = token {
        body["token"] = serde_json::Value::String(t);
    }
    if let Some(k) = license_key {
        body["license_key"] = serde_json::Value::String(k);
    }

    let url = format!("{}/v1/menu-portal/push", license_api_url());
    let client = reqwest::blocking::Client::builder()
        .timeout(std::time::Duration::from_secs(45))
        .build()
        .map_err(|e| format!("No se pudo iniciar la conexión: {e}"))?;
    let res = client
        .post(&url)
        .header("content-type", "application/json")
        .json(&body)
        .send()
        .map_err(|e| {
            format!(
                "Sin internet o el servidor no responde. Revisá la conexión e intentá de nuevo. ({e})"
            )
        })?;
    let status = res.status();
    let text = res
        .text()
        .map_err(|e| format!("Respuesta inválida del servidor: {e}"))?;
    if status.is_success() {
        if let Ok(parsed) = serde_json::from_str::<PortalPushApiResponse>(&text) {
            if parsed.ok {
                return Ok(());
            }
        } else if text.trim().is_empty() || text.contains("\"ok\":true") {
            return Ok(());
        }
    }
    Err(portal_push_error_message(status, &text))
}

/// Pedidos de la tienda web: `pull` baja los pendientes, `update` marca cobrado/rechazado/avisado.
/// `photos` lista o sube las fotos de la galería de la tienda.
/// `tables` sube las mesas del salón y devuelve el código firmado del QR de cada una.
/// `waiters` vincula o desvincula celulares de mozos; `waiters_sync` publica el salón y baja sus comandas.
pub fn menu_portal_orders_request(
    action: &str,
    payload: serde_json::Value,
) -> Result<serde_json::Value, String> {
    let path = match action {
        "pull" => "orders/pull",
        "update" => "orders/update",
        "photos" => "photos",
        "tables" => "tables/sync",
        "waiters" => "waiters/manage",
        "waiters_sync" => "waiters/sync",
        "mp_sync" | "mp_clear" => return menu_portal_mp_request(action, &payload),
        _ => return Err("Acción inválida.".into()),
    };
    let (token, license_key) = {
        let conn = open_exclusive().map_err(|e| format!("Base de datos: {e}"))?;
        let token = read_setting(&conn, "license_token")
            .map(|t| t.trim().to_string())
            .filter(|t| t.starts_with("GC1."));
        let license_key = read_setting(&conn, "license_key")
            .or_else(|| read_setting(&conn, "account_license_key"))
            .map(|k| k.trim().to_uppercase())
            .filter(|k| k.len() >= 8);
        (token, license_key)
    };
    if token.is_none() && license_key.is_none() {
        return Err("No hay licencia activa en esta PC.".into());
    }

    let mut body = match payload {
        serde_json::Value::Object(map) => serde_json::Value::Object(map),
        _ => serde_json::json!({}),
    };
    body["machine_id"] = serde_json::Value::String(get_machine_id());
    if let Some(t) = token {
        body["token"] = serde_json::Value::String(t);
    }
    if let Some(k) = license_key {
        body["license_key"] = serde_json::Value::String(k);
    }

    let url = format!("{}/v1/menu-portal/{}", license_api_url(), path);
    let client = reqwest::blocking::Client::builder()
        .timeout(std::time::Duration::from_secs(if action == "photos" { 60 } else { 20 }))
        .build()
        .map_err(|e| format!("No se pudo iniciar la conexión: {e}"))?;
    let res = client
        .post(&url)
        .header("content-type", "application/json")
        .json(&body)
        .send()
        .map_err(|e| format!("Sin internet o el servidor no responde. ({e})"))?;
    let status = res.status();
    let text = res
        .text()
        .map_err(|e| format!("Respuesta inválida del servidor: {e}"))?;
    if !status.is_success() {
        return Err(portal_push_error_message(status, &text));
    }
    serde_json::from_str::<serde_json::Value>(&text)
        .map_err(|e| format!("Respuesta inválida del servidor: {e}"))
}

const MENU_PORTAL_MP_FP_KEY: &str = "menu_portal_mp_token_fp";

/// Token de Mercado Pago del comercio en el servidor, para cobrar la tienda web con la PC apagada.
/// `mp_sync` lo sube solo si cambió (o con `force`); `mp_clear` lo borra. El token nunca pasa por el navegador.
fn menu_portal_mp_request(
    action: &str,
    payload: &serde_json::Value,
) -> Result<serde_json::Value, String> {
    let force = payload.get("force").and_then(|v| v.as_bool()).unwrap_or(false);
    let (token, license_key, mp_token, stored_fp) = {
        let conn = open_exclusive().map_err(|e| format!("Base de datos: {e}"))?;
        let token = read_setting(&conn, "license_token")
            .map(|t| t.trim().to_string())
            .filter(|t| t.starts_with("GC1."));
        let license_key = read_setting(&conn, "license_key")
            .or_else(|| read_setting(&conn, "account_license_key"))
            .map(|k| k.trim().to_uppercase())
            .filter(|k| k.len() >= 8);
        let mp_token = if action == "mp_sync"
            && read_setting(&conn, "mp_simulation").as_deref() != Some("1")
        {
            match crate::mercadopago_oauth::mp_access_token_for_api(&conn) {
                Ok(t) if !t.trim().is_empty() => Some(t.trim().to_string()),
                Ok(_) => None,
                Err(e) => {
                    let saved = read_setting(&conn, "mp_access_token").unwrap_or_default();
                    if !saved.trim().is_empty() {
                        return Err(e);
                    }
                    None
                }
            }
        } else {
            None
        };
        let stored_fp = read_setting(&conn, MENU_PORTAL_MP_FP_KEY).unwrap_or_default();
        (token, license_key, mp_token, stored_fp)
    };
    if token.is_none() && license_key.is_none() {
        return Err("No hay licencia activa en esta PC.".into());
    }

    let fp = mp_token.as_ref().map(|t| {
        let mut h = Sha256::new();
        h.update(b"walqo-mp|");
        h.update(t.as_bytes());
        hex::encode(h.finalize())[..32].to_string()
    });
    if action == "mp_sync" && !force {
        if let Some(fp) = &fp {
            if *fp == stored_fp {
                return Ok(serde_json::json!({ "ok": true, "skipped": true }));
            }
        }
    }

    let mut body = serde_json::json!({
        "machine_id": get_machine_id(),
        "action": if mp_token.is_some() { "set" } else { "clear" },
    });
    if let Some(t) = &mp_token {
        body["access_token"] = serde_json::Value::String(t.clone());
    }
    if let Some(t) = token {
        body["token"] = serde_json::Value::String(t);
    }
    if let Some(k) = license_key {
        body["license_key"] = serde_json::Value::String(k);
    }

    let url = format!("{}/v1/menu-portal/mp/credentials", license_api_url());
    let client = reqwest::blocking::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .map_err(|e| format!("No se pudo iniciar la conexión: {e}"))?;
    let res = client
        .post(&url)
        .header("content-type", "application/json")
        .json(&body)
        .send()
        .map_err(|e| format!("Sin internet o el servidor no responde. ({e})"))?;
    let status = res.status();
    let text = res
        .text()
        .map_err(|e| format!("Respuesta inválida del servidor: {e}"))?;
    if !status.is_success() {
        return Err(portal_push_error_message(status, &text));
    }
    if let Ok(conn) = open_exclusive() {
        let _ = write_setting(&conn, MENU_PORTAL_MP_FP_KEY, fp.as_deref().unwrap_or(""));
    }
    serde_json::from_str::<serde_json::Value>(&text)
        .map_err(|e| format!("Respuesta inválida del servidor: {e}"))
}

fn normalize_license_key(raw: &str) -> String {
    raw.chars()
        .filter(|c| !c.is_whitespace() && *c != '-')
        .map(|c| c.to_ascii_uppercase())
        .collect()
}

/// Recupera el PIN del administrador cuando nadie puede entrar.
/// Exige la clave de licencia activada en este equipo (o el código de equipo si no hay clave).
pub fn recover_admin_pin(license_or_machine: String, new_pin: String) -> Result<(), String> {
    let pin = new_pin.trim();
    if pin.len() < 4 || pin.len() > 12 || !pin.chars().all(|c| c.is_ascii_digit()) {
        return Err("El PIN nuevo debe tener entre 4 y 12 dígitos.".to_string());
    }

    let provided = license_or_machine.trim();
    if provided.is_empty() {
        return Err("Ingresá la clave de licencia (o el código de equipo).".to_string());
    }

    let conn = open_exclusive().map_err(|e| format!("Base de datos: {e}"))?;

    let stored_key = read_setting(&conn, "license_key")
        .or_else(|| read_setting(&conn, "account_license_key"))
        .unwrap_or_default();
    let stored_n = normalize_license_key(&stored_key);
    let provided_n = normalize_license_key(provided);
    let machine = get_machine_id();
    let machine_n = normalize_license_key(&machine);

    let ok = if !stored_n.is_empty() {
        provided_n == stored_n
    } else {
        provided_n == machine_n || provided.eq_ignore_ascii_case(machine.trim())
    };

    if !ok {
        return Err(if stored_n.is_empty() {
            "El código de equipo no coincide. Pedile ayuda a Waltech por WhatsApp.".to_string()
        } else {
            "La clave de licencia no coincide con la de este equipo.".to_string()
        });
    }

    let updated = conn
        .execute(
            "UPDATE users SET pin = ?1, active = 1, updated_at = datetime('now','localtime')
             WHERE id = 1 OR lower(username) = 'admin'",
            rusqlite::params![pin],
        )
        .map_err(|e| format!("No se pudo actualizar el PIN: {e}"))?;

    if updated == 0 {
        return Err("No se encontró el usuario administrador.".to_string());
    }

    write_setting(&conn, "admin_pin", pin)?;
    Ok(())
}

#[cfg(test)]
mod trial_offer_tests {
    use super::*;

    fn conn_with_first_open(age_secs: i64) -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(
            "CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
             CREATE TABLE sales (id INTEGER PRIMARY KEY);",
        )
        .unwrap();
        write_setting(&conn, "first_open_at", &(now_epoch() - age_secs).to_string()).unwrap();
        conn
    }

    #[test]
    fn new_install_without_account_keeps_offer_after_window() {
        let conn = conn_with_first_open(TRIAL_OFFER_WINDOW_SECS * 3);
        assert!(should_show_trial_offer(&conn));
    }

    #[test]
    fn install_with_sales_skips_offer_after_window() {
        let conn = conn_with_first_open(TRIAL_OFFER_WINDOW_SECS * 3);
        conn.execute("INSERT INTO sales (id) VALUES (1)", []).unwrap();
        assert!(!should_show_trial_offer(&conn));
    }

    #[test]
    fn verified_account_or_shown_offer_skips() {
        let conn = conn_with_first_open(0);
        write_setting(&conn, "account_verified", "1").unwrap();
        assert!(!should_show_trial_offer(&conn));

        let conn = conn_with_first_open(0);
        write_setting(&conn, "trial_offer_shown", "1").unwrap();
        assert!(!should_show_trial_offer(&conn));
    }

    #[test]
    fn promo_trials_last_30_days_only_inside_windows() {
        let cyber = &TRIAL_PROMOS[0];
        let fin = &TRIAL_PROMOS[1];
        assert_eq!(trial_length_days(cyber.starts_at), 30);
        assert_eq!(trial_length_days(cyber.starts_at - 1), 7);
        assert_eq!(trial_promo_name(cyber.ends_at).as_deref(), Some("Promo Cyber"));
        assert_eq!(trial_promo_name(cyber.ends_at + 1).as_deref(), Some("Promo Fin de Año"));
        assert_eq!(trial_length_days(fin.ends_at), 30);
        assert_eq!(trial_length_days(fin.ends_at + 1), 7);
        assert_eq!(trial_expires_at(fin.starts_at), fin.starts_at + 30 * 86_400);
        assert_eq!(trial_promo_name(fin.ends_at + 1), None);
    }

    #[test]
    fn permanent_cap_uses_panel_value_or_default() {
        let mut status = inactive_status("x");
        assert_eq!(permanent_max_products(&status), Some(PERMANENT_MAX_PRODUCTS));
        status.max_products = Some(10_000);
        assert_eq!(permanent_max_products(&status), Some(10_000));
        status.max_products = Some(-1);
        assert_eq!(permanent_max_products(&status), None);
        status.max_products = Some(0);
        assert_eq!(permanent_max_products(&status), Some(PERMANENT_MAX_PRODUCTS));
    }

    #[test]
    fn old_tokens_without_new_fields_still_parse() {
        let json = r#"{"v":1,"lid":"a","plan":"basic","max_devices":1,"machine_id":"m","pro":false,"iat":1,"key_mask":"K"}"#;
        let p: LicensePayload = serde_json::from_str(json).unwrap();
        assert_eq!(p.max_products, None);
        assert_eq!(p.catalog_super, None);
        assert_eq!(p.billing, "perpetual");
    }
}
