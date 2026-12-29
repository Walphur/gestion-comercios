//! Carga de configuración ARCA persistida (settings cifrados).

use crate::arca::models::AccessTicket;
use crate::arca::{ArcaConfig, ArcaEnvironment};
use crate::db_manager::DbManager;
use crate::settings_util::{read_setting, write_setting};

const K_CUIT: &str = "arca_cuit";
const K_PV: &str = "arca_punto_venta";
const K_AMB: &str = "arca_ambiente";
const K_CERT: &str = "arca_cert_enc";
const K_KEY: &str = "arca_key_enc";
const K_CBTE_TIPO: &str = "arca_cbte_tipo";
const K_TA: &str = "arca_ta_enc";

/// Persiste el Ticket de Acceso (cifrado) para reutilizarlo tras reiniciar.
///
/// ARCA rechaza pedir un TA nuevo mientras el anterior siga vigente
/// (`coe.alreadyAuthenticated`). Guardarlo en disco evita ese error al reabrir.
pub fn save_access_ticket(ta: &AccessTicket) -> Result<(), String> {
    let json = serde_json::to_string(ta).map_err(|e| e.to_string())?;
    let enc = crate::arca::secrets::encrypt_secret(&json)?;
    DbManager::with_connection(|conn| write_setting(conn, K_TA, &enc))
}

/// Carga el TA persistido, si existe y descifra correctamente.
pub fn load_access_ticket() -> Option<AccessTicket> {
    let enc = DbManager::with_connection(|conn| Ok(read_setting(conn, K_TA)))
        .ok()
        .flatten()
        .filter(|s| !s.trim().is_empty())?;
    let json = crate::arca::secrets::decrypt_secret(&enc).ok()?;
    serde_json::from_str(&json).ok()
}

/// Borra el TA persistido (al invalidar o renovar forzadamente).
pub fn clear_access_ticket() {
    let _ = DbManager::with_connection(|conn| write_setting(conn, K_TA, ""));
}

/// El comercio factura contra ARCA real. Un `arca_simulation` viejo se ignora.
pub fn is_simulation_mode() -> bool {
    false
}

/// Tipo de comprobante por defecto (11 = Factura C).
pub fn default_cbte_tipo() -> u32 {
    DbManager::with_connection(|conn| {
        Ok(read_setting(conn, K_CBTE_TIPO)
            .and_then(|s| s.parse().ok())
            .unwrap_or(11))
    })
    .unwrap_or(11)
}

/// ¿Hay configuración ARCA mínima guardada?
pub fn is_configured() -> bool {
    DbManager::with_connection(|conn| {
        let cuit = read_setting(conn, K_CUIT).filter(|s| !s.trim().is_empty());
        let cert = read_setting(conn, K_CERT);
        let key = read_setting(conn, K_KEY);
        Ok(cuit.is_some() && cert.is_some() && key.is_some())
    })
    .unwrap_or(false)
}

/// WalQo factura solo contra ARCA de producción. Si quedó guardado homologación,
/// se pasa a producción y se descarta el ticket viejo.
pub fn ensure_production_ambiente() {
    let _ = DbManager::with_connection(|conn| {
        let amb = read_setting(conn, K_AMB).unwrap_or_default();
        if amb != "prod" {
            write_setting(conn, K_AMB, "prod")?;
            write_setting(conn, K_TA, "")?;
        }
        Ok(())
    });
}

/// Reconstruye [`ArcaConfig`] desde la base de datos.
pub fn load_arca_config() -> Result<ArcaConfig, String> {
    ensure_production_ambiente();
    let (cuit, pv, cert_enc, key_enc) = DbManager::with_connection(|conn| {
        let cuit = read_setting(conn, K_CUIT)
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| "Falta el CUIT.".to_string())?;
        let pv = read_setting(conn, K_PV)
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| "Falta el punto de venta.".to_string())?;
        let cert_enc =
            read_setting(conn, K_CERT).ok_or_else(|| "Falta el certificado.".to_string())?;
        let key_enc =
            read_setting(conn, K_KEY).ok_or_else(|| "Falta la clave privada.".to_string())?;
        Ok((cuit, pv, cert_enc, key_enc))
    })?;

    let cuit_num: u64 = cuit
        .trim()
        .parse()
        .map_err(|_| "El CUIT almacenado es inválido.".to_string())?;
    let pv_num: u32 = pv
        .trim()
        .parse()
        .map_err(|_| "El punto de venta almacenado es inválido.".to_string())?;

    let cert_pem = crate::arca::secrets::decrypt_secret(&cert_enc)?;
    let key_pem = crate::arca::secrets::decrypt_secret(&key_enc)?;

    let environment = ArcaEnvironment::Produccion;

    ArcaConfig::new(cuit_num, pv_num, cert_pem, key_pem, environment).map_err(|e| e.to_string())
}
