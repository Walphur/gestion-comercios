use crate::arca::secrets::{decrypt_secret, encrypt_secret};
use crate::database::open_exclusive;
use crate::settings_util::{read_setting, write_setting};
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use std::time::Duration;

static WORKER_RUNNING: AtomicBool = AtomicBool::new(false);

const SETTING_TOKEN: &str = "catalog_mobile_token";
const SETTING_CODE: &str = "catalog_mobile_pair_code";
const SETTING_EXPIRES: &str = "catalog_mobile_pair_expires";
const SETTING_LAST_SYNC: &str = "catalog_mobile_last_sync_at";
const SETTING_LAST_ERROR: &str = "catalog_mobile_last_error";
const SETTING_PHONES: &str = "catalog_mobile_phones";
const SETTING_BOOKING_CODE: &str = "catalog_mobile_booking_code";
const SETTING_BOOKING_SLUG: &str = "catalog_mobile_booking_slug";
const SETTING_BOOKING_SLUG_TAKEN: &str = "catalog_mobile_booking_slug_taken";
const SETTING_STATE_TENANT: &str = "catalog_mobile_state_tenant";

static MACHINE_OWNER: std::sync::OnceLock<String> = std::sync::OnceLock::new();

/// Stable id of the business for the server (hash only, the license key never leaves the PC).
fn owner_key(conn: &Connection) -> String {
    use sha2::{Digest, Sha256};
    let license = read_setting(conn, "license_key")
        .or_else(|| read_setting(conn, "account_license_key"))
        .map(|k| k.trim().to_uppercase())
        .filter(|k| k.len() >= 8);
    let raw = match license {
        Some(key) => format!("walqo-turnos:{key}"),
        None => format!(
            "walqo-turnos-pc:{}",
            MACHINE_OWNER.get_or_init(crate::license::get_machine_id)
        ),
    };
    format!("{:x}", Sha256::digest(raw.as_bytes()))
}

/// The upload state belongs to one server account: a different token starts the catalog upload over.
fn reset_push_state_if_new_tenant(conn: &Connection, token: &str) -> Result<(), String> {
    use sha2::{Digest, Sha256};
    let marker: String = format!("{:x}", Sha256::digest(token.as_bytes()))
        .chars()
        .take(16)
        .collect();
    if read_setting(conn, SETTING_STATE_TENANT).as_deref() == Some(marker.as_str()) {
        return Ok(());
    }
    conn.execute("DELETE FROM catalog_mobile_state", [])
        .map_err(|e| e.to_string())?;
    write_setting(conn, SETTING_STATE_TENANT, &marker)
}

fn remember_slug(conn: &Connection, slug: Option<&str>, taken: Option<&str>) -> Result<(), String> {
    if let Some(slug) = slug.filter(|s| !s.is_empty()) {
        write_setting(conn, SETTING_BOOKING_SLUG, slug)?;
    }
    write_setting(conn, SETTING_BOOKING_SLUG_TAKEN, taken.unwrap_or(""))
}

fn api_url() -> String {
    option_env!("CATALOGO_MOVIL_API_URL")
        .unwrap_or("https://gestion-catalogo-movil.walphur.workers.dev")
        .to_string()
}

pub fn phone_url() -> String {
    "https://walqo.pro/celular".to_string()
}

#[derive(Debug, Clone, Serialize)]
pub struct CatalogMobileStatus {
    pub linked: bool,
    pub pair_code: Option<String>,
    pub pair_expires_at: Option<String>,
    pub phone_url: String,
    pub last_sync_at: Option<String>,
    pub last_error: Option<String>,
    pub phones: u32,
    pub conflicts: u32,
    pub booking_url: Option<String>,
    pub booking_slug_taken: Option<String>,
}

#[derive(Debug, Deserialize)]
struct PairResponse {
    ok: bool,
    api_token: Option<String>,
    pair_code: Option<String>,
    pair_expires_at: Option<String>,
    #[serde(default)]
    public_code: Option<String>,
    #[serde(default)]
    public_slug: Option<String>,
    #[serde(default)]
    slug_taken: Option<String>,
    error: Option<String>,
}

#[derive(Debug, Deserialize)]
struct SlugResponse {
    ok: bool,
    #[serde(default)]
    public_slug: Option<String>,
    error: Option<String>,
}

#[derive(Debug, Deserialize)]
struct AcceptedRev {
    sync_id: String,
    #[serde(default)]
    variant_sync_id: String,
    content_rev: i64,
}

#[derive(Debug, Deserialize)]
struct ApplyVariant {
    sync_id: String,
    #[serde(default)]
    label: String,
    #[serde(default)]
    attributes_json: String,
    #[serde(default)]
    sku: String,
    price: Option<f64>,
    #[serde(default)]
    content_rev: i64,
    #[serde(default)]
    create: bool,
    #[serde(default)]
    initial_stock: f64,
}

#[derive(Debug, Deserialize)]
struct ApplyProduct {
    sync_id: String,
    #[serde(default)]
    name: String,
    #[serde(default)]
    sku: String,
    #[serde(default)]
    barcode: String,
    #[serde(default)]
    price: f64,
    #[serde(default)]
    cost: f64,
    #[serde(default)]
    unit: String,
    #[serde(default = "one")]
    active: i64,
    #[serde(default)]
    has_variants: i64,
    #[serde(default)]
    content_rev: i64,
    #[serde(default)]
    create: bool,
    #[serde(default)]
    initial_stock: f64,
    #[serde(default)]
    variants: Vec<ApplyVariant>,
}

fn one() -> i64 {
    1
}

#[derive(Debug, Deserialize)]
struct StockOpDto {
    id: String,
    sync_id: String,
    #[serde(default)]
    variant_sync_id: String,
    delta: f64,
}

#[derive(Debug, Deserialize)]
struct ConflictDto {
    sync_id: String,
    #[serde(default)]
    variant_sync_id: String,
    field: String,
    kept: String,
    discarded: String,
    #[serde(default)]
    created_at: String,
}

#[derive(Debug, Deserialize)]
struct SyncResponse {
    ok: bool,
    #[serde(default)]
    accepted: Vec<AcceptedRev>,
    #[serde(default)]
    apply: Vec<ApplyProduct>,
    #[serde(default)]
    stock_ops: Vec<StockOpDto>,
    #[serde(default)]
    conflicts: Vec<ConflictDto>,
    #[serde(default)]
    phones: u32,
    #[serde(default)]
    phone_sales: Vec<Value>,
    #[serde(default)]
    phone_workshop_ops: Vec<Value>,
    #[serde(default)]
    web_bookings: Vec<Value>,
    #[serde(default)]
    booking_status_ops: Vec<Value>,
    #[serde(default)]
    public_code: Option<String>,
    #[serde(default)]
    public_slug: Option<String>,
    #[serde(default)]
    slug_taken: Option<String>,
    error: Option<String>,
}

struct PushVariant {
    sync_id: String,
    label: String,
    attributes_json: String,
    sku: String,
    price: Option<f64>,
    stock: f64,
    content_changed: bool,
    content_rev: i64,
    hash: String,
}

struct PushProduct {
    sync_id: String,
    name: String,
    sku: String,
    barcode: String,
    price: f64,
    cost: f64,
    unit: String,
    active: i64,
    has_variants: bool,
    stock: f64,
    content_changed: bool,
    content_rev: i64,
    hash: String,
    variants: Vec<PushVariant>,
}

fn read_token(conn: &Connection) -> Option<String> {
    let stored = read_setting(conn, SETTING_TOKEN)?;
    decrypt_secret(&stored).ok()
}

fn write_token(conn: &Connection, token: &str) -> Result<(), String> {
    let enc = encrypt_secret(token)?;
    write_setting(conn, SETTING_TOKEN, &enc)
}

fn booking_url_from(conn: &Connection) -> Option<String> {
    if let Some(slug) = read_setting(conn, SETTING_BOOKING_SLUG).filter(|s| !s.is_empty()) {
        return Some(format!("https://walqo.pro/{slug}"));
    }
    let code = read_setting(conn, SETTING_BOOKING_CODE).filter(|s| !s.is_empty())?;
    Some(format!("https://walqo.pro/turnos/?t={code}"))
}

fn status_from(conn: &Connection) -> CatalogMobileStatus {
    let conflicts: u32 = conn
        .query_row("SELECT COUNT(*) FROM catalog_mobile_conflicts", [], |r| r.get(0))
        .unwrap_or(0);
    let phones: u32 = read_setting(conn, SETTING_PHONES)
        .and_then(|v| v.parse().ok())
        .unwrap_or(0);
    CatalogMobileStatus {
        linked: read_token(conn).is_some(),
        pair_code: read_setting(conn, SETTING_CODE).filter(|s| !s.is_empty()),
        pair_expires_at: read_setting(conn, SETTING_EXPIRES).filter(|s| !s.is_empty()),
        phone_url: phone_url(),
        last_sync_at: read_setting(conn, SETTING_LAST_SYNC).filter(|s| !s.is_empty()),
        last_error: read_setting(conn, SETTING_LAST_ERROR).filter(|s| !s.is_empty()),
        phones,
        conflicts,
        booking_url: booking_url_from(conn),
        booking_slug_taken: read_setting(conn, SETTING_BOOKING_SLUG_TAKEN).filter(|s| !s.is_empty()),
    }
}

pub fn catalog_mobile_status() -> CatalogMobileStatus {
    open_exclusive()
        .map(|conn| status_from(&conn))
        .unwrap_or(CatalogMobileStatus {
            linked: false,
            pair_code: None,
            pair_expires_at: None,
            phone_url: phone_url(),
            last_sync_at: None,
            last_error: Some("Base de datos no disponible.".into()),
            phones: 0,
            conflicts: 0,
            booking_url: None,
            booking_slug_taken: None,
        })
}

fn post_json<T: for<'de> Deserialize<'de>>(
    path: &str,
    body: &Value,
    bearer: Option<&str>,
) -> Result<T, String> {
    let url = format!("{}{}", api_url(), path);
    let client = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(60))
        .http1_only()
        .build()
        .map_err(|e| e.to_string())?;
    let mut req = client.post(&url).json(body);
    if let Some(token) = bearer {
        req = req.header("authorization", format!("Bearer {token}"));
    }
    let res = req.send().map_err(|e| {
        let detail = e.to_string();
        if detail.contains("timed out") || detail.contains("error sending request") {
            "No se pudo sincronizar con el celular. Esperá unos segundos y tocá Sincronizar ahora."
                .to_string()
        } else {
            format!("Sin conexión con la app del celular: {detail}")
        }
    })?;
    let status = res.status();
    let text = res.text().map_err(|e| e.to_string())?;
    if !status.is_success() {
        if let Ok(err) = serde_json::from_str::<PairResponse>(&text) {
            if let Some(message) = err.error {
                return Err(message);
            }
        }
        return Err(format!("La app del celular respondió {status}"));
    }
    serde_json::from_str(&text).map_err(|e| format!("Respuesta inválida: {e}"))
}

fn num(n: f64) -> String {
    format!("{n:.4}")
}

fn product_hash(name: &str, price: f64, sku: &str, barcode: &str, cost: f64, unit: &str, active: i64) -> String {
    format!("{name}|{}|{sku}|{barcode}|{}|{unit}|{active}", num(price), num(cost))
}

fn variant_hash(label: &str, sku: &str, price: Option<f64>) -> String {
    format!("{label}|{sku}|{}", price.map(num).unwrap_or_default())
}

fn variant_label(attributes: &str) -> String {
    let Ok(value) = serde_json::from_str::<Value>(attributes) else {
        let trimmed = attributes.trim();
        return if trimmed.is_empty() { "Modelo".into() } else { trimmed.into() };
    };
    if let Some(obj) = value.as_object() {
        let parts: Vec<&str> = obj
            .values()
            .filter_map(|v| v.as_str())
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .collect();
        if !parts.is_empty() {
            return parts.join(" · ");
        }
    }
    "Modelo".into()
}

fn ensure_sync_ids(conn: &Connection) -> Result<(), String> {
    conn.execute(
        "UPDATE products SET sync_id = lower(hex(randomblob(16))) WHERE sync_id IS NULL OR trim(sync_id) = ''",
        [],
    )
    .map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE product_variants SET sync_id = lower(hex(randomblob(16))) WHERE sync_id IS NULL OR trim(sync_id) = ''",
        [],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn unacked_deltas(conn: &Connection) -> Result<HashMap<(String, String), f64>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT sync_id, variant_sync_id, COALESCE(SUM(delta), 0)
             FROM catalog_mobile_applied WHERE acked = 0 GROUP BY sync_id, variant_sync_id",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok((
                (row.get::<_, String>(0)?, row.get::<_, String>(1)?),
                row.get::<_, f64>(2)?,
            ))
        })
        .map_err(|e| e.to_string())?;
    let mut map = HashMap::new();
    for row in rows {
        let (key, delta) = row.map_err(|e| e.to_string())?;
        map.insert(key, delta);
    }
    Ok(map)
}

fn collect_changes(conn: &Connection) -> Result<Vec<PushProduct>, String> {
    ensure_sync_ids(conn)?;
    let deltas = unacked_deltas(conn)?;
    let mut state: HashMap<(String, String), (i64, String, Option<f64>)> = HashMap::new();
    let mut stmt = conn
        .prepare("SELECT sync_id, variant_sync_id, content_rev, content_hash, pushed_stock FROM catalog_mobile_state")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok((
                (row.get::<_, String>(0)?, row.get::<_, String>(1)?),
                (row.get::<_, i64>(2)?, row.get::<_, String>(3)?, row.get::<_, Option<f64>>(4)?),
            ))
        })
        .map_err(|e| e.to_string())?;
    for row in rows {
        let (key, value) = row.map_err(|e| e.to_string())?;
        state.insert(key, value);
    }

    let mut products: Vec<PushProduct> = Vec::new();
    let mut stmt = conn
        .prepare(
            "SELECT sync_id, name, COALESCE(sku, ''), COALESCE(barcode, ''), price, cost, stock,
                    COALESCE(unit, 'unidad'), active, has_variants
             FROM products
             WHERE COALESCE(product_kind, 'standard') != 'ingredient'
             ORDER BY CASE
                        WHEN lower(replace(replace(replace(replace(COALESCE(unit, ''), 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'))
                             IN ('servicio', 'practica', 'sesion') THEN 0
                        ELSE 1
                      END,
                      id DESC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
                row.get::<_, String>(3)?,
                row.get::<_, f64>(4)?,
                row.get::<_, f64>(5)?,
                row.get::<_, f64>(6)?,
                row.get::<_, String>(7)?,
                row.get::<_, i64>(8)?,
                row.get::<_, i64>(9)?,
            ))
        })
        .map_err(|e| e.to_string())?;
    for row in rows {
        let (sync_id, name, sku, barcode, price, cost, stock, unit, active, has_variants) =
            row.map_err(|e| e.to_string())?;
        let hash = product_hash(&name, price, &sku, &barcode, cost, &unit, active);
        let saved = state.get(&(sync_id.clone(), String::new()));
        let content_rev = saved.map(|s| s.0).unwrap_or(0);
        let content_changed = saved.map(|s| s.1 != hash).unwrap_or(true);
        let pending = deltas.get(&(sync_id.clone(), String::new())).copied().unwrap_or(0.0);
        let adjusted = stock - pending;
        let stock_changed = has_variants != 1
            && saved
                .and_then(|s| s.2)
                .map(|prev| (prev - adjusted).abs() > 0.0001)
                .unwrap_or(true);
        if content_changed || stock_changed {
            products.push(PushProduct {
                sync_id,
                name,
                sku,
                barcode,
                price,
                cost,
                unit,
                active,
                has_variants: has_variants == 1,
                stock: adjusted,
                content_changed,
                content_rev,
                hash,
                variants: Vec::new(),
            });
        }
    }

    let mut by_id: HashMap<String, usize> = products
        .iter()
        .enumerate()
        .map(|(i, p)| (p.sync_id.clone(), i))
        .collect();

    let mut stmt = conn
        .prepare(
            "SELECT p.sync_id, v.sync_id, COALESCE(v.attributes, ''), COALESCE(v.sku, ''), v.price, v.stock
             FROM product_variants v
             JOIN products p ON p.id = v.product_id
             WHERE p.sync_id IS NOT NULL AND v.sync_id IS NOT NULL",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
                row.get::<_, String>(3)?,
                row.get::<_, Option<f64>>(4)?,
                row.get::<_, f64>(5)?,
            ))
        })
        .map_err(|e| e.to_string())?;
    for row in rows {
        let (product_sync, sync_id, attributes, sku, price, stock) = row.map_err(|e| e.to_string())?;
        let label = variant_label(&attributes);
        let hash = variant_hash(&label, &sku, price);
        let saved = state.get(&(product_sync.clone(), sync_id.clone()));
        let content_changed = saved.map(|s| s.1 != hash).unwrap_or(true);
        let pending = deltas
            .get(&(product_sync.clone(), sync_id.clone()))
            .copied()
            .unwrap_or(0.0);
        let adjusted = stock - pending;
        let stock_changed = saved
            .and_then(|s| s.2)
            .map(|prev| (prev - adjusted).abs() > 0.0001)
            .unwrap_or(true);
        if !content_changed && !stock_changed {
            continue;
        }
        if !by_id.contains_key(&product_sync) {
            if let Some(parent) = load_parent(conn, &product_sync, &state, &deltas)? {
                by_id.insert(parent.sync_id.clone(), products.len());
                products.push(parent);
            }
        }
        if let Some(index) = by_id.get(&product_sync) {
            products[*index].variants.push(PushVariant {
                sync_id,
                label,
                attributes_json: if attributes.trim().is_empty() { "{}".into() } else { attributes },
                sku,
                price,
                stock: adjusted,
                content_changed,
                content_rev: saved.map(|s| s.0).unwrap_or(0),
                hash,
            });
        }
    }

    products.retain(|p| p.content_changed || !p.has_variants || !p.variants.is_empty());
    products.truncate(12);
    Ok(products)
}

fn load_parent(
    conn: &Connection,
    sync_id: &str,
    state: &HashMap<(String, String), (i64, String, Option<f64>)>,
    deltas: &HashMap<(String, String), f64>,
) -> Result<Option<PushProduct>, String> {
    let row = conn
        .query_row(
            "SELECT name, COALESCE(sku, ''), COALESCE(barcode, ''), price, cost, stock,
                    COALESCE(unit, 'unidad'), active, has_variants
             FROM products WHERE sync_id = ?1",
            [sync_id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    row.get::<_, String>(2)?,
                    row.get::<_, f64>(3)?,
                    row.get::<_, f64>(4)?,
                    row.get::<_, f64>(5)?,
                    row.get::<_, String>(6)?,
                    row.get::<_, i64>(7)?,
                    row.get::<_, i64>(8)?,
                ))
            },
        )
        .optional()
        .map_err(|e| e.to_string())?;
    let Some((name, sku, barcode, price, cost, stock, unit, active, has_variants)) = row else {
        return Ok(None);
    };
    let hash = product_hash(&name, price, &sku, &barcode, cost, &unit, active);
    let saved = state.get(&(sync_id.to_string(), String::new()));
    let pending = deltas.get(&(sync_id.to_string(), String::new())).copied().unwrap_or(0.0);
    Ok(Some(PushProduct {
        sync_id: sync_id.to_string(),
        name,
        sku,
        barcode,
        price,
        cost,
        unit,
        active,
        has_variants: has_variants == 1,
        stock: stock - pending,
        content_changed: saved.map(|s| s.1 != hash).unwrap_or(true),
        content_rev: saved.map(|s| s.0).unwrap_or(0),
        hash,
        variants: Vec::new(),
    }))
}

fn push_body(products: &[PushProduct]) -> Value {
    json!({
        "products": products.iter().map(|p| json!({
            "sync_id": p.sync_id,
            "name": p.name,
            "sku": p.sku,
            "barcode": p.barcode,
            "price": p.price,
            "cost": p.cost,
            "unit": p.unit,
            "active": p.active,
            "has_variants": if p.has_variants { 1 } else { 0 },
            "stock": p.stock,
            "content_changed": p.content_changed,
            "content_rev": p.content_rev,
            "variants": p.variants.iter().map(|v| json!({
                "sync_id": v.sync_id,
                "label": v.label,
                "attributes_json": v.attributes_json,
                "sku": v.sku,
                "price": v.price,
                "stock": v.stock,
                "content_changed": v.content_changed,
                "content_rev": v.content_rev,
            })).collect::<Vec<_>>(),
        })).collect::<Vec<_>>(),
    })
}

fn remember_push(conn: &Connection, products: &[PushProduct], accepted: &[AcceptedRev]) -> Result<(), String> {
    let mut revs: HashMap<(String, String), i64> = HashMap::new();
    for item in accepted {
        revs.insert((item.sync_id.clone(), item.variant_sync_id.clone()), item.content_rev);
    }
    for product in products {
        let rev = revs
            .get(&(product.sync_id.clone(), String::new()))
            .copied()
            .unwrap_or(product.content_rev);
        conn.execute(
            "INSERT INTO catalog_mobile_state (sync_id, variant_sync_id, content_rev, content_hash, pushed_stock)
             VALUES (?1, '', ?2, ?3, ?4)
             ON CONFLICT(sync_id, variant_sync_id) DO UPDATE SET
               content_rev = excluded.content_rev,
               content_hash = excluded.content_hash,
               pushed_stock = excluded.pushed_stock",
            params![product.sync_id, rev, product.hash, product.stock],
        )
        .map_err(|e| e.to_string())?;
        for variant in &product.variants {
            let rev = revs
                .get(&(product.sync_id.clone(), variant.sync_id.clone()))
                .copied()
                .unwrap_or(variant.content_rev);
            conn.execute(
                "INSERT INTO catalog_mobile_state (sync_id, variant_sync_id, content_rev, content_hash, pushed_stock)
                 VALUES (?1, ?2, ?3, ?4, ?5)
                 ON CONFLICT(sync_id, variant_sync_id) DO UPDATE SET
                   content_rev = excluded.content_rev,
                   content_hash = excluded.content_hash,
                   pushed_stock = excluded.pushed_stock",
                params![product.sync_id, variant.sync_id, rev, variant.hash, variant.stock],
            )
            .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

fn blank(value: &str) -> Option<&str> {
    let trimmed = value.trim();
    if trimmed.is_empty() { None } else { Some(trimmed) }
}

fn apply_phone(conn: &Connection, response: &SyncResponse) -> Result<(Vec<String>, Vec<Value>), String> {
    let tx = conn.unchecked_transaction().map_err(|e| e.to_string())?;
    let mut seen: Vec<Value> = Vec::new();
    let mut touched_stock: Vec<i64> = Vec::new();

    for product in &response.apply {
        let local_rev: i64 = tx
            .query_row(
                "SELECT content_rev FROM catalog_mobile_state WHERE sync_id = ?1 AND variant_sync_id = ''",
                [&product.sync_id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let exists: Option<i64> = tx
            .query_row(
                "SELECT id FROM products WHERE sync_id = ?1",
                [&product.sync_id],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?;
        if product.create && exists.is_none() {
            let variant_sum: f64 = product.variants.iter().filter(|v| v.create).map(|v| v.initial_stock).sum();
            let has_variants = if product.variants.is_empty() { product.has_variants } else { 1 };
            let stock = if has_variants == 1 { variant_sum } else { product.initial_stock };
            let unit = if product.unit.trim().is_empty() { "unidad" } else { product.unit.as_str() };
            tx.execute(
                &format!(
                    "INSERT INTO products (sync_id, name, sku, barcode, cost, price, stock, min_stock, unit, tax_rate, has_variants, active, show_on_menu)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 0, ?8, 21, ?9, ?10, {})",
                    crate::import_products::WEB_STORE_DEFAULT_SQL
                ),
                params![
                    product.sync_id,
                    if product.name.trim().is_empty() { "Producto" } else { product.name.as_str() },
                    blank(&product.sku),
                    blank(&product.barcode),
                    product.cost,
                    product.price,
                    stock,
                    unit,
                    has_variants,
                    product.active,
                ],
            )
            .map_err(|e| e.to_string())?;
        } else if exists.is_some() && product.content_rev > local_rev {
            let unit = if product.unit.trim().is_empty() { "unidad" } else { product.unit.as_str() };
            tx.execute(
                "UPDATE products SET name=?1, sku=?2, barcode=?3, price=?4, cost=?5, unit=?6, active=?7,
                 updated_at=datetime('now','localtime') WHERE sync_id=?8",
                params![
                    if product.name.trim().is_empty() { "Producto" } else { product.name.as_str() },
                    blank(&product.sku),
                    blank(&product.barcode),
                    product.price,
                    product.cost,
                    unit,
                    product.active,
                    product.sync_id,
                ],
            )
            .map_err(|e| e.to_string())?;
        }
        let hash = product_hash(
            if product.name.trim().is_empty() { "Producto" } else { &product.name },
            product.price,
            &product.sku,
            &product.barcode,
            product.cost,
            if product.unit.trim().is_empty() { "unidad" } else { &product.unit },
            product.active,
        );
        tx.execute(
            "INSERT INTO catalog_mobile_state (sync_id, variant_sync_id, content_rev, content_hash, pushed_stock)
             VALUES (?1, '', ?2, ?3, COALESCE((SELECT pushed_stock FROM catalog_mobile_state WHERE sync_id=?1 AND variant_sync_id=''), ?4))
             ON CONFLICT(sync_id, variant_sync_id) DO UPDATE SET content_rev=excluded.content_rev, content_hash=excluded.content_hash",
            params![product.sync_id, product.content_rev, hash, product.initial_stock],
        )
        .map_err(|e| e.to_string())?;
        seen.push(json!({
            "sync_id": product.sync_id,
            "variant_sync_id": "",
            "content_rev": product.content_rev,
        }));

        let product_id: i64 = tx
            .query_row("SELECT id FROM products WHERE sync_id=?1", [&product.sync_id], |r| r.get(0))
            .map_err(|e| e.to_string())?;
        for variant in &product.variants {
            let local_rev: i64 = tx
                .query_row(
                    "SELECT content_rev FROM catalog_mobile_state WHERE sync_id=?1 AND variant_sync_id=?2",
                    params![product.sync_id, variant.sync_id],
                    |r| r.get(0),
                )
                .unwrap_or(0);
            let variant_exists: Option<i64> = tx
                .query_row(
                    "SELECT id FROM product_variants WHERE sync_id=?1",
                    [&variant.sync_id],
                    |r| r.get(0),
                )
                .optional()
                .map_err(|e| e.to_string())?;
            let attributes = if variant.attributes_json.trim().is_empty() {
                json!({ "modelo": if variant.label.trim().is_empty() { "Modelo" } else { variant.label.as_str() } }).to_string()
            } else {
                variant.attributes_json.clone()
            };
            if variant.create && variant_exists.is_none() {
                tx.execute(
                    "INSERT INTO product_variants (product_id, attributes, sku, price, stock, min_stock, sync_id)
                     VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)",
                    params![
                        product_id,
                        attributes,
                        blank(&variant.sku),
                        variant.price,
                        variant.initial_stock,
                        variant.sync_id,
                    ],
                )
                .map_err(|e| e.to_string())?;
                if product.create {
                    tx.execute("UPDATE products SET has_variants=1 WHERE id=?1", [product_id])
                        .map_err(|e| e.to_string())?;
                } else {
                    tx.execute(
                        "UPDATE products SET has_variants=1, stock=stock+?1 WHERE id=?2",
                        params![variant.initial_stock, product_id],
                    )
                    .map_err(|e| e.to_string())?;
                    touched_stock.push(product_id);
                }
            } else if variant_exists.is_some() && variant.content_rev > local_rev {
                tx.execute(
                    "UPDATE product_variants SET attributes=?1, sku=?2, price=?3 WHERE sync_id=?4",
                    params![attributes, blank(&variant.sku), variant.price, variant.sync_id],
                )
                .map_err(|e| e.to_string())?;
            }
            let label = if variant.label.trim().is_empty() { variant_label(&attributes) } else { variant.label.clone() };
            let hash = variant_hash(&label, &variant.sku, variant.price);
            tx.execute(
                "INSERT INTO catalog_mobile_state (sync_id, variant_sync_id, content_rev, content_hash, pushed_stock)
                 VALUES (?1, ?2, ?3, ?4, ?5)
                 ON CONFLICT(sync_id, variant_sync_id) DO UPDATE SET content_rev=excluded.content_rev, content_hash=excluded.content_hash",
                params![product.sync_id, variant.sync_id, variant.content_rev, hash, variant.initial_stock],
            )
            .map_err(|e| e.to_string())?;
            seen.push(json!({
                "sync_id": product.sync_id,
                "variant_sync_id": variant.sync_id,
                "content_rev": variant.content_rev,
            }));
        }
    }

    let mut op_ids: Vec<String> = Vec::new();
    for op in &response.stock_ops {
        let already: Option<String> = tx
            .query_row(
                "SELECT op_id FROM catalog_mobile_applied WHERE op_id=?1",
                [&op.id],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?;
        if already.is_some() {
            op_ids.push(op.id.clone());
            continue;
        }
        if (op.delta).abs() < 0.0000001 {
            continue;
        }
        if op.variant_sync_id.is_empty() {
            let found: Option<(i64, i64)> = tx
                .query_row(
                    "SELECT id, has_variants FROM products WHERE sync_id=?1",
                    [&op.sync_id],
                    |r| Ok((r.get(0)?, r.get(1)?)),
                )
                .optional()
                .map_err(|e| e.to_string())?;
            let Some((product_id, has_variants)) = found else { continue };
            if has_variants == 1 {
                continue;
            }
            tx.execute("UPDATE products SET stock=stock+?1 WHERE id=?2", params![op.delta, product_id])
                .map_err(|e| e.to_string())?;
            tx.execute(
                "INSERT INTO stock_movements (product_id, movement_type, qty, reference_type, sync_id)
                 VALUES (?1, 'adjustment', ?2, 'catalogo_movil', ?3)",
                params![product_id, op.delta, op.id],
            )
            .map_err(|e| e.to_string())?;
            touched_stock.push(product_id);
        } else {
            let found: Option<(i64, i64)> = tx
                .query_row(
                    "SELECT id, product_id FROM product_variants WHERE sync_id=?1",
                    [&op.variant_sync_id],
                    |r| Ok((r.get(0)?, r.get(1)?)),
                )
                .optional()
                .map_err(|e| e.to_string())?;
            let Some((variant_id, product_id)) = found else { continue };
            tx.execute(
                "UPDATE product_variants SET stock=stock+?1 WHERE id=?2",
                params![op.delta, variant_id],
            )
            .map_err(|e| e.to_string())?;
            tx.execute("UPDATE products SET stock=stock+?1 WHERE id=?2", params![op.delta, product_id])
                .map_err(|e| e.to_string())?;
            tx.execute(
                "INSERT INTO stock_movements (product_id, movement_type, qty, reference_type, reference_id, sync_id)
                 VALUES (?1, 'adjustment', ?2, 'catalogo_movil', ?3, ?4)",
                params![product_id, op.delta, variant_id, op.id],
            )
            .map_err(|e| e.to_string())?;
            touched_stock.push(product_id);
        }
        tx.execute(
            "INSERT INTO catalog_mobile_applied (op_id, sync_id, variant_sync_id, delta, acked)
             VALUES (?1, ?2, ?3, ?4, 0)",
            params![op.id, op.sync_id, op.variant_sync_id, op.delta],
        )
        .map_err(|e| e.to_string())?;
        op_ids.push(op.id.clone());
    }

    for conflict in &response.conflicts {
        tx.execute(
            "INSERT INTO catalog_mobile_conflicts (sync_id, variant_sync_id, field, kept, discarded, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, COALESCE(NULLIF(?6, ''), datetime('now','localtime')))",
            params![
                conflict.sync_id,
                conflict.variant_sync_id,
                conflict.field,
                conflict.kept,
                conflict.discarded,
                conflict.created_at,
            ],
        )
        .map_err(|e| e.to_string())?;
    }
    tx.execute(
        "DELETE FROM catalog_mobile_conflicts WHERE id NOT IN (
            SELECT id FROM catalog_mobile_conflicts ORDER BY id DESC LIMIT 40
         )",
        [],
    )
    .map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())?;

    touched_stock.sort_unstable();
    touched_stock.dedup();
    for product_id in touched_stock {
        let _ = crate::tiendanube::enqueue_stock_push(product_id);
    }
    Ok((op_ids, seen))
}

fn ensure_phone_sales(conn: &Connection) -> Result<(), String> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS catalog_mobile_phone_sales (
            id TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            applied INTEGER NOT NULL DEFAULT 0
         )",
        [],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn remember_phone_sales(conn: &Connection, sales: &[Value]) -> Result<(), String> {
    ensure_phone_sales(conn)?;
    for sale in sales {
        let id = sale.get("id").and_then(|v| v.as_str()).unwrap_or("").trim();
        if id.is_empty() {
            continue;
        }
        conn.execute(
            "INSERT OR IGNORE INTO catalog_mobile_phone_sales (id, payload, applied) VALUES (?1, ?2, 0)",
            params![id, sale.to_string()],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

pub fn take_phone_sales() -> Result<Vec<Value>, String> {
    let conn = open_exclusive()?;
    ensure_phone_sales(&conn)?;
    let mut stmt = conn
        .prepare(
            "SELECT payload, applied FROM catalog_mobile_phone_sales WHERE applied<2 ORDER BY rowid LIMIT 20",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?)))
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for row in rows {
        let (payload, applied) = row.map_err(|e| e.to_string())?;
        if let Ok(mut value) = serde_json::from_str::<Value>(&payload) {
            if let Some(obj) = value.as_object_mut() {
                obj.insert("applied".into(), json!(applied));
            }
            out.push(value);
        }
    }
    Ok(out)
}

pub fn mark_phone_sale(id: &str) -> Result<(), String> {
    let conn = open_exclusive()?;
    ensure_phone_sales(&conn)?;
    conn.execute(
        "UPDATE catalog_mobile_phone_sales SET applied=1 WHERE id=?1",
        [id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn finish_phone_sale(id: &str, ok: bool, error: Option<String>) -> Result<(), String> {
    let token = {
        let conn = open_exclusive()?;
        read_token(&conn).ok_or_else(|| "Primero generá el código del celular.".to_string())?
    };
    let _: Value = post_json(
        "/v1/desktop/ack",
        &json!({
            "sale_results": [{
                "id": id,
                "ok": ok,
                "error": error.unwrap_or_default(),
            }]
        }),
        Some(&token),
    )?;
    let conn = open_exclusive()?;
    ensure_phone_sales(&conn)?;
    conn.execute(
        "UPDATE catalog_mobile_phone_sales SET applied=2 WHERE id=?1",
        [id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn ensure_workshop_ops(conn: &Connection) -> Result<(), String> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS catalog_mobile_workshop_ops (
            id TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            applied INTEGER NOT NULL DEFAULT 0
         )",
        [],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn remember_workshop_ops(conn: &Connection, ops: &[Value]) -> Result<(), String> {
    ensure_workshop_ops(conn)?;
    for op in ops {
        let id = op.get("id").and_then(|v| v.as_str()).unwrap_or("").trim();
        if id.is_empty() {
            continue;
        }
        conn.execute(
            "INSERT OR IGNORE INTO catalog_mobile_workshop_ops (id, payload, applied) VALUES (?1, ?2, 0)",
            params![id, op.to_string()],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

pub fn take_workshop_ops() -> Result<Vec<Value>, String> {
    let conn = open_exclusive()?;
    ensure_workshop_ops(&conn)?;
    let mut stmt = conn
        .prepare(
            "SELECT payload, applied FROM catalog_mobile_workshop_ops WHERE applied<2 ORDER BY rowid LIMIT 20",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?)))
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for row in rows {
        let (payload, applied) = row.map_err(|e| e.to_string())?;
        if let Ok(mut value) = serde_json::from_str::<Value>(&payload) {
            if let Some(obj) = value.as_object_mut() {
                obj.insert("applied".into(), json!(applied));
            }
            out.push(value);
        }
    }
    Ok(out)
}

pub fn mark_workshop_op(id: &str) -> Result<(), String> {
    let conn = open_exclusive()?;
    ensure_workshop_ops(&conn)?;
    conn.execute(
        "UPDATE catalog_mobile_workshop_ops SET applied=1 WHERE id=?1",
        [id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn finish_workshop_op(id: &str, ok: bool, error: Option<String>) -> Result<(), String> {
    let token = {
        let conn = open_exclusive()?;
        read_token(&conn).ok_or_else(|| "Primero generá el código del celular.".to_string())?
    };
    let _: Value = post_json(
        "/v1/desktop/ack",
        &json!({
            "workshop_results": [{
                "id": id,
                "ok": ok,
                "error": error.unwrap_or_default(),
            }]
        }),
        Some(&token),
    )?;
    let conn = open_exclusive()?;
    ensure_workshop_ops(&conn)?;
    conn.execute(
        "UPDATE catalog_mobile_workshop_ops SET applied=2 WHERE id=?1",
        [id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn workshop_status_label(status: &str) -> &'static str {
    match status {
        "pending" => "Esperando revisión",
        "in_progress" => "En reparación",
        "waiting_parts" => "Espera repuestos",
        "ready" => "Listo para entrega",
        "delivered" => "Entregada",
        "cancelled" => "Cancelada",
        _ => "En taller",
    }
}

fn workshop_next_action_from_status(status: &str) -> &'static str {
    match status {
        "pending" => "Revisar e iniciar",
        "in_progress" => "Continuar reparación",
        "waiting_parts" => "Conseguir / recibir repuestos",
        "ready" => "Entregar al cliente",
        "delivered" => "Entregada",
        "cancelled" => "Cancelada",
        _ => "Seguir en taller",
    }
}

/// Extrae assignee y próxima acción desde meta `---wq_work_v1---` en notes (sin migración).
fn workshop_meta_board_hints(notes: &str) -> (Option<String>, Option<String>) {
    const MARKER: &str = "---wq_work_v1---";
    let Some(idx) = notes.find(MARKER) else {
        return (None, None);
    };
    let json_part = notes[idx + MARKER.len()..].trim();
    let Ok(parsed) = serde_json::from_str::<Value>(json_part) else {
        return (None, None);
    };
    let Some(items) = parsed.get("items").and_then(|v| v.as_object()) else {
        return (None, None);
    };
    let mut assignee_active: Option<String> = None;
    let mut assignee_any: Option<String> = None;
    let mut best_action: Option<String> = None;
    let mut best_rank: i32 = i32::MAX;
    for (_k, item) in items {
        let ws = item
            .get("work_status")
            .and_then(|v| v.as_str())
            .unwrap_or("pending");
        if let Some(name) = item.get("assignee").and_then(|v| v.as_str()) {
            let trimmed = name.trim();
            if !trimmed.is_empty() {
                if assignee_any.is_none() {
                    assignee_any = Some(trimmed.to_string());
                }
                if ws != "done" && ws != "not_done" && assignee_active.is_none() {
                    assignee_active = Some(trimmed.to_string());
                }
            }
        }
        if ws == "done" || ws == "not_done" {
            continue;
        }
        let (rank, label) = match ws {
            "waiting_auth" => (10, "Pedir autorización"),
            "waiting_parts" => (20, "Conseguir / recibir repuestos"),
            "diagnosing" => (30, "Completar diagnóstico"),
            "pending" => (40, "Iniciar trabajo pendiente"),
            "repairing" => (50, "Continuar reparación"),
            _ => (80, "Seguir trabajo"),
        };
        if rank < best_rank {
            best_rank = rank;
            best_action = Some(label.to_string());
        }
    }
    (assignee_active.or(assignee_any), best_action)
}

fn collect_workshop(conn: &Connection) -> Value {
    let mut board = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT o.id, o.order_number, o.title, o.status, o.updated_at, o.odometer_km,
                COALESCE(c.name, '') AS customer_name,
                COALESCE(v.plate, '') AS plate,
                COALESCE(v.brand, '') AS brand,
                COALESCE(v.model, '') AS model,
                o.service_date, o.created_at, COALESCE(o.notes, ''),
                COALESCE(u.display_name, '') AS seller_name
         FROM service_orders o
         LEFT JOIN customers c ON c.id = o.customer_id
         LEFT JOIN vehicles v ON v.id = o.vehicle_id
         LEFT JOIN users u ON u.id = o.user_id
         WHERE o.status NOT IN ('delivered', 'cancelled')
         ORDER BY o.updated_at DESC
         LIMIT 120",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| {
            let status = r.get::<_, String>(3).unwrap_or_default();
            let notes = r.get::<_, String>(12).unwrap_or_default();
            let seller_name = r.get::<_, String>(13).unwrap_or_default();
            let (meta_assignee, meta_next) = workshop_meta_board_hints(&notes);
            let assignee = meta_assignee
                .filter(|s| !s.is_empty())
                .or_else(|| {
                    let s = seller_name.trim();
                    if s.is_empty() {
                        None
                    } else {
                        Some(s.to_string())
                    }
                })
                .unwrap_or_default();
            let status_label = workshop_status_label(&status);
            let next_action = meta_next.unwrap_or_else(|| {
                workshop_next_action_from_status(&status).to_string()
            });
            Ok(json!({
                "id": r.get::<_, i64>(0)?,
                "order_number": r.get::<_, String>(1).unwrap_or_default(),
                "title": r.get::<_, String>(2).unwrap_or_default(),
                "status": status,
                "status_label": status_label,
                "updated_at": r.get::<_, String>(4).unwrap_or_default(),
                "odometer_km": r.get::<_, Option<i64>>(5)?,
                "customer_name": r.get::<_, String>(6).unwrap_or_default(),
                "plate": r.get::<_, String>(7).unwrap_or_default(),
                "brand": r.get::<_, String>(8).unwrap_or_default(),
                "model": r.get::<_, String>(9).unwrap_or_default(),
                "service_date": r.get::<_, Option<String>>(10)?,
                "created_at": r.get::<_, String>(11).unwrap_or_default(),
                "assignee": assignee,
                "next_action": next_action,
                "pending": false,
            }))
        }) {
            for row in rows.flatten() {
                board.push(row);
            }
        }
    }

    let mut history = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT v.id, v.plate, COALESCE(v.brand, ''), COALESCE(v.model, ''),
                COALESCE(c.name, ''), v.odometer_km, v.year, COALESCE(v.notes, ''),
                v.customer_id, COALESCE(c.phone, ''), COALESCE(c.document, '')
         FROM vehicles v
         LEFT JOIN customers c ON c.id = v.customer_id
         WHERE v.active = 1
         ORDER BY v.updated_at DESC
         LIMIT 2000",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| {
            Ok((
                r.get::<_, i64>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, String>(3)?,
                r.get::<_, String>(4)?,
                r.get::<_, Option<i64>>(5)?,
                r.get::<_, Option<i64>>(6)?,
                r.get::<_, String>(7).unwrap_or_default(),
                r.get::<_, Option<i64>>(8)?,
                r.get::<_, String>(9).unwrap_or_default(),
                r.get::<_, String>(10).unwrap_or_default(),
            ))
        }) {
            for row in rows.flatten() {
                let (
                    vehicle_id,
                    plate,
                    brand,
                    model,
                    customer_name,
                    odometer_km,
                    year,
                    vehicle_notes,
                    customer_id,
                    customer_phone,
                    customer_document,
                ) = row;
                let mut orders = Vec::new();
                if let Ok(mut ostmt) = conn.prepare(
                    "SELECT id, order_number, title, status, total, created_at,
                            odometer_km, service_date, COALESCE(subject_notes, ''),
                            COALESCE(notes, ''), updated_at
                     FROM service_orders WHERE vehicle_id=?1
                     ORDER BY id DESC LIMIT 30",
                ) {
                    if let Ok(orows) = ostmt.query_map(params![vehicle_id], |r| {
                        let status = r.get::<_, String>(3).unwrap_or_default();
                        let status_label = workshop_status_label(&status).to_string();
                        let notes_raw = r.get::<_, String>(9).unwrap_or_default();
                        let notes_human = notes_raw
                            .split("---wq_work_v1---")
                            .next()
                            .unwrap_or("")
                            .trim()
                            .to_string();
                        let subject_notes_raw = r.get::<_, String>(8).unwrap_or_default();
                        let subject_notes = if subject_notes_raw.trim().is_empty() {
                            Value::Null
                        } else {
                            json!(subject_notes_raw)
                        };
                        let notes_value = if notes_human.is_empty() {
                            Value::Null
                        } else {
                            json!(notes_human)
                        };
                        Ok(json!({
                            "id": r.get::<_, i64>(0)?,
                            "order_number": r.get::<_, String>(1).unwrap_or_default(),
                            "title": r.get::<_, String>(2).unwrap_or_default(),
                            "status": status,
                            "status_label": status_label,
                            "total": r.get::<_, f64>(4).unwrap_or(0.0),
                            "created_at": r.get::<_, String>(5).unwrap_or_default(),
                            "odometer_km": r.get::<_, Option<i64>>(6)?,
                            "service_date": r.get::<_, Option<String>>(7)?,
                            "subject_notes": subject_notes,
                            "notes": notes_value,
                            "updated_at": r.get::<_, String>(10).unwrap_or_default(),
                        }))
                    }) {
                        for o in orows.flatten() {
                            orders.push(o);
                        }
                    }
                }
                let mut inspections = Vec::new();
                if let Ok(mut istmt) = conn.prepare(
                    "SELECT i.id, i.inspection_number, i.odometer_km, i.customer_reported, i.created_at,
                            i.checklist_json, i.service_order_id, COALESCE(i.notes, ''),
                            COALESCE(i.fuel_level, ''), COALESCE(i.exterior_condition, ''),
                            COALESCE(i.interior_condition, ''), COALESCE(i.received_by, ''),
                            COALESCE(so.order_number, '')
                     FROM vehicle_inspections i
                     LEFT JOIN service_orders so ON so.id = i.service_order_id
                     WHERE i.vehicle_id=?1
                     ORDER BY i.id DESC LIMIT 30",
                ) {
                    if let Ok(irows) = istmt.query_map(params![vehicle_id], |r| {
                        let notes = r.get::<_, String>(7).unwrap_or_default();
                        let fuel = r.get::<_, String>(8).unwrap_or_default();
                        let exterior = r.get::<_, String>(9).unwrap_or_default();
                        let interior = r.get::<_, String>(10).unwrap_or_default();
                        let received = r.get::<_, String>(11).unwrap_or_default();
                        let order_number = r.get::<_, String>(12).unwrap_or_default();
                        Ok(json!({
                            "id": r.get::<_, i64>(0)?,
                            "inspection_number": r.get::<_, String>(1).unwrap_or_default(),
                            "odometer_km": r.get::<_, Option<i64>>(2)?,
                            "customer_reported": r.get::<_, Option<String>>(3)?,
                            "created_at": r.get::<_, String>(4).unwrap_or_default(),
                            "checklist_json": r.get::<_, Option<String>>(5)?,
                            "service_order_id": r.get::<_, Option<i64>>(6)?,
                            "notes": if notes.trim().is_empty() { Value::Null } else { json!(notes) },
                            "fuel_level": if fuel.trim().is_empty() { Value::Null } else { json!(fuel) },
                            "exterior_condition": if exterior.trim().is_empty() {
                                Value::Null
                            } else {
                                json!(exterior)
                            },
                            "interior_condition": if interior.trim().is_empty() {
                                Value::Null
                            } else {
                                json!(interior)
                            },
                            "received_by": if received.trim().is_empty() {
                                Value::Null
                            } else {
                                json!(received)
                            },
                            "order_number": if order_number.trim().is_empty() {
                                Value::Null
                            } else {
                                json!(order_number)
                            },
                        }))
                    }) {
                        for i in irows.flatten() {
                            inspections.push(i);
                        }
                    }
                }
                // Incluir todos los vehículos activos (aunque no tengan OT/peritaje)
                // para que el celular complete marca/modelo/cliente al tipear la patente o el DNI.
                let customer_phone_val = if customer_phone.trim().is_empty() {
                    Value::Null
                } else {
                    Value::String(customer_phone)
                };
                let customer_document_val = if customer_document.trim().is_empty() {
                    Value::Null
                } else {
                    Value::String(customer_document)
                };
                let notes_val = if vehicle_notes.trim().is_empty() {
                    Value::Null
                } else {
                    Value::String(vehicle_notes)
                };
                history.push(json!({
                    "vehicle_id": vehicle_id,
                    "plate": plate,
                    "brand": brand,
                    "model": model,
                    "year": year,
                    "notes": notes_val,
                    "customer_id": customer_id,
                    "customer_name": customer_name,
                    "customer_phone": customer_phone_val,
                    "customer_document": customer_document_val,
                    "odometer_km": odometer_km,
                    "orders": orders,
                    "inspections": inspections,
                }));
            }
        }
    }

    // Clientes con DNI o con vehículos activos: lookup por DNI desde el celular.
    let mut clients = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT c.id, COALESCE(c.name, ''), COALESCE(c.phone, ''), COALESCE(c.document, '')
         FROM customers c
         WHERE c.active = 1
           AND (
             TRIM(COALESCE(c.document, '')) != ''
             OR EXISTS (
               SELECT 1 FROM vehicles v
               WHERE v.customer_id = c.id AND v.active = 1
             )
           )
         ORDER BY c.id DESC
         LIMIT 2000",
    ) {
        if let Ok(rows) = stmt.query_map([], |r| {
            Ok((
                r.get::<_, i64>(0)?,
                r.get::<_, String>(1).unwrap_or_default(),
                r.get::<_, String>(2).unwrap_or_default(),
                r.get::<_, String>(3).unwrap_or_default(),
            ))
        }) {
            for row in rows.flatten() {
                let (customer_id, name, phone, document) = row;
                let mut vehicles = Vec::new();
                if let Ok(mut vstmt) = conn.prepare(
                    "SELECT id, plate, COALESCE(brand, ''), COALESCE(model, ''), year
                     FROM vehicles
                     WHERE customer_id=?1 AND active = 1
                     ORDER BY updated_at DESC
                     LIMIT 40",
                ) {
                    if let Ok(vrows) = vstmt.query_map(params![customer_id], |r| {
                        Ok((
                            r.get::<_, i64>(0)?,
                            r.get::<_, String>(1)?,
                            r.get::<_, String>(2).unwrap_or_default(),
                            r.get::<_, String>(3).unwrap_or_default(),
                            r.get::<_, Option<i64>>(4)?,
                        ))
                    }) {
                        for v in vrows.flatten() {
                            let (vehicle_id, plate, brand, model, year) = v;
                            vehicles.push(json!({
                                "vehicle_id": vehicle_id,
                                "plate": plate,
                                "brand": brand,
                                "model": model,
                                "year": year,
                            }));
                        }
                    }
                }
                // Solo clientes con DNI o con al menos un vehículo en el snapshot.
                if document.trim().is_empty() && vehicles.is_empty() {
                    continue;
                }
                let phone_val = if phone.trim().is_empty() {
                    Value::Null
                } else {
                    Value::String(phone)
                };
                let document_val = if document.trim().is_empty() {
                    Value::Null
                } else {
                    Value::String(document)
                };
                clients.push(json!({
                    "id": customer_id,
                    "name": name,
                    "phone": phone_val,
                    "document": document_val,
                    "vehicles": vehicles,
                }));
            }
        }
    }

    json!({ "board": board, "history": history, "clients": clients })
}

fn mark_acked(conn: &Connection, op_ids: &[String]) -> Result<(), String> {
    for op_id in op_ids {
        conn.execute(
            "UPDATE catalog_mobile_applied SET acked=1 WHERE op_id=?1",
            [op_id],
        )
        .map_err(|e| e.to_string())?;
        let row: Option<(String, String, f64)> = conn
            .query_row(
                "SELECT sync_id, variant_sync_id, delta FROM catalog_mobile_applied WHERE op_id=?1",
                [op_id],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )
            .optional()
            .map_err(|e| e.to_string())?;
        if let Some((sync_id, variant_id, delta)) = row {
            conn.execute(
                "UPDATE catalog_mobile_state SET pushed_stock = COALESCE(pushed_stock, 0) + ?1
                 WHERE sync_id=?2 AND variant_sync_id=?3",
                params![delta, sync_id, variant_id],
            )
            .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

fn ensure_bookings(conn: &Connection) -> Result<(), String> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS catalog_mobile_bookings (
            web_id TEXT PRIMARY KEY,
            local_id INTEGER,
            status_seq INTEGER NOT NULL DEFAULT 0,
            payload TEXT NOT NULL,
            pending INTEGER NOT NULL DEFAULT 1
         )",
        [],
    )
    .map_err(|e| e.to_string())?;
    conn.execute(
        "CREATE TABLE IF NOT EXISTS catalog_mobile_status_ops (
            id TEXT PRIMARY KEY,
            local_id INTEGER NOT NULL,
            status TEXT NOT NULL,
            acked INTEGER NOT NULL DEFAULT 0
         )",
        [],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

fn query_json_list<F>(conn: &Connection, sql: &str, map: F) -> Result<Vec<Value>, String>
where
    F: FnMut(&rusqlite::Row<'_>) -> rusqlite::Result<Value>,
{
    let mut stmt = conn.prepare(sql).map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], map).map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for row in rows {
        out.push(row.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

fn bookable_rubro(rubro: &str) -> bool {
    matches!(rubro, "estetica" | "clinica" | "taller")
}

fn booking_hours_value(conn: &Connection) -> Value {
    let raw = read_setting(conn, "booking_hours").unwrap_or_default();
    if let Ok(value) = serde_json::from_str::<Value>(&raw) {
        let days_ok = value
            .get("days")
            .and_then(|v| v.as_array())
            .map(|days| !days.is_empty())
            .unwrap_or(false);
        let open_ok = value.get("open").and_then(|v| v.as_str()).map(|s| s.len() == 5).unwrap_or(false);
        let close_ok = value.get("close").and_then(|v| v.as_str()).map(|s| s.len() == 5).unwrap_or(false);
        if days_ok && open_ok && close_ok {
            return value;
        }
    }
    json!({ "days": [0, 1, 2, 3, 4, 5, 6], "open": "09:00", "close": "19:00" })
}

fn collect_agenda(conn: &Connection) -> Value {
    let rubro = read_setting(conn, "rubro").unwrap_or_else(|| "kiosco".into());
    if !bookable_rubro(&rubro) {
        return json!({ "rubro": rubro });
    }
    let _ = ensure_bookings(conn);
    let mut agenda = json!({ "rubro": rubro, "hours": booking_hours_value(conn) });
    let resources = query_json_list(
        conn,
        "SELECT id, name, active FROM workshop_resources ORDER BY sort_order, name LIMIT 80",
        |row| {
            Ok(json!({
                "id": row.get::<_, i64>(0)?,
                "name": row.get::<_, String>(1)?,
                "active": row.get::<_, i64>(2)?,
            }))
        },
    );
    if let Ok(resources) = resources {
        agenda["resources"] = json!(resources);
    }
    let services = query_json_list(
        conn,
        "SELECT p.sync_id, COALESCE(p.duration_min, 0),
                COALESCE((SELECT group_concat(sr.resource_id) FROM service_resources sr WHERE sr.product_id = p.id), ''),
                p.name, p.price
         FROM products p
         WHERE p.active = 1
           AND p.sync_id IS NOT NULL
           AND trim(p.sync_id) != ''
           AND lower(replace(replace(replace(replace(p.unit, 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'))
               IN ('servicio', 'practica', 'sesion')
         ORDER BY p.name
         LIMIT 80",
        |row| {
            let ids = row.get::<_, String>(2)?;
            let resource_ids: Vec<i64> = ids
                .split(',')
                .filter_map(|part| part.trim().parse::<i64>().ok())
                .filter(|id| *id > 0)
                .collect();
            Ok(json!({
                "sync_id": row.get::<_, String>(0)?,
                "duration_min": row.get::<_, i64>(1)?,
                "resource_ids": resource_ids,
                "name": row.get::<_, String>(3)?,
                "price": row.get::<_, f64>(4)?,
            }))
        },
    );
    if let Ok(services) = services {
        agenda["services"] = json!(services);
    }
    let blocks = query_json_list(
        conn,
        "SELECT a.id, a.resource_id, COALESCE(a.resource_name, ''), a.starts_at, a.ends_at, a.status,
                a.title, COALESCE(c.name, ''), COALESCE(c.phone, ''), COALESCE(m.web_id, '')
         FROM appointments a
         LEFT JOIN customers c ON c.id = a.customer_id
         LEFT JOIN catalog_mobile_bookings m ON m.local_id = a.id
         WHERE a.starts_at >= (date('now','localtime','-1 day') || ' 00:00:00')
           AND a.starts_at < (date('now','localtime','+21 day') || ' 00:00:00')
         ORDER BY a.starts_at
         LIMIT 300",
        |row| {
            Ok(json!({
                "local_id": row.get::<_, i64>(0)?,
                "resource_id": row.get::<_, Option<i64>>(1)?,
                "resource_name": row.get::<_, String>(2)?,
                "starts_at": row.get::<_, String>(3)?,
                "ends_at": row.get::<_, String>(4)?,
                "status": row.get::<_, String>(5)?,
                "title": row.get::<_, String>(6)?,
                "customer_name": row.get::<_, String>(7)?,
                "customer_phone": row.get::<_, String>(8)?,
                "web_id": row.get::<_, String>(9)?,
            }))
        },
    );
    if let Ok(blocks) = blocks {
        agenda["blocks"] = json!(blocks);
    }
    let known = query_json_list(
        conn,
        "SELECT m.web_id, m.local_id, m.status_seq, a.status
         FROM catalog_mobile_bookings m
         INNER JOIN appointments a ON a.id = m.local_id
         LIMIT 300",
        |row| {
            Ok(json!({
                "web_id": row.get::<_, String>(0)?,
                "local_id": row.get::<_, i64>(1)?,
                "known_seq": row.get::<_, i64>(2)?,
                "status": row.get::<_, String>(3)?,
            }))
        },
    );
    if let Ok(known) = known {
        agenda["known"] = json!(known);
    }
    agenda
}

fn remember_bookings(conn: &Connection, bookings: &[Value], ops: &[Value]) -> Result<(), String> {
    ensure_bookings(conn)?;
    for booking in bookings {
        let id = booking.get("id").and_then(|v| v.as_str()).unwrap_or("").trim();
        if id.is_empty() {
            continue;
        }
        let seq = booking.get("status_seq").and_then(|v| v.as_i64()).unwrap_or(1);
        let existing: Option<(i64,)> = conn
            .query_row(
                "SELECT status_seq FROM catalog_mobile_bookings WHERE web_id=?1",
                [id],
                |r| Ok((r.get(0)?,)),
            )
            .optional()
            .map_err(|e| e.to_string())?;
        match existing {
            None => {
                conn.execute(
                    "INSERT INTO catalog_mobile_bookings (web_id, local_id, status_seq, payload, pending)
                     VALUES (?1, NULL, 0, ?2, 1)",
                    params![id, booking.to_string()],
                )
                .map_err(|e| e.to_string())?;
            }
            Some((stored,)) if seq > stored => {
                conn.execute(
                    "UPDATE catalog_mobile_bookings SET payload=?1, pending=1 WHERE web_id=?2",
                    params![booking.to_string(), id],
                )
                .map_err(|e| e.to_string())?;
            }
            _ => {}
        }
    }
    for op in ops {
        let id = op.get("id").and_then(|v| v.as_str()).unwrap_or("").trim();
        let local_id = op.get("local_id").and_then(|v| v.as_i64()).unwrap_or(0);
        let status = op.get("status").and_then(|v| v.as_str()).unwrap_or("").trim();
        if id.is_empty() || local_id <= 0 || status.is_empty() {
            continue;
        }
        conn.execute(
            "INSERT OR IGNORE INTO catalog_mobile_status_ops (id, local_id, status, acked)
             VALUES (?1, ?2, ?3, 0)",
            params![id, local_id, status],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

pub fn take_bookings() -> Result<Vec<Value>, String> {
    let conn = open_exclusive()?;
    ensure_bookings(&conn)?;
    let mut stmt = conn
        .prepare(
            "SELECT local_id, payload FROM catalog_mobile_bookings WHERE pending=1 ORDER BY rowid LIMIT 20",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| Ok((r.get::<_, Option<i64>>(0)?, r.get::<_, String>(1)?)))
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for row in rows {
        let (local_id, payload) = row.map_err(|e| e.to_string())?;
        if let Ok(mut value) = serde_json::from_str::<Value>(&payload) {
            if let Some(id) = local_id {
                if let Some(obj) = value.as_object_mut() {
                    obj.insert("local_id".into(), json!(id));
                }
            }
            out.push(value);
        }
    }
    Ok(out)
}

pub fn take_booking_status_ops() -> Result<Vec<Value>, String> {
    let conn = open_exclusive()?;
    ensure_bookings(&conn)?;
    query_json_list(
        &conn,
        "SELECT id, local_id, status FROM catalog_mobile_status_ops WHERE acked=0 ORDER BY rowid LIMIT 20",
        |row| {
            Ok(json!({
                "id": row.get::<_, String>(0)?,
                "local_id": row.get::<_, i64>(1)?,
                "status": row.get::<_, String>(2)?,
            }))
        },
    )
}

pub fn mark_booking(id: &str, local_id: i64) -> Result<(), String> {
    let conn = open_exclusive()?;
    ensure_bookings(&conn)?;
    conn.execute(
        "UPDATE catalog_mobile_bookings SET local_id=?1 WHERE web_id=?2",
        params![local_id, id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn finish_booking(id: &str, local_id: i64, status_seq: i64) -> Result<(), String> {
    let token = {
        let conn = open_exclusive()?;
        read_token(&conn).ok_or_else(|| "Primero generá el código del celular.".to_string())?
    };
    let _: Value = post_json(
        "/v1/desktop/ack",
        &json!({
            "booking_results": [{
                "id": id,
                "local_id": local_id,
                "status_seq": status_seq,
                "ok": true,
            }]
        }),
        Some(&token),
    )?;
    let conn = open_exclusive()?;
    ensure_bookings(&conn)?;
    conn.execute(
        "UPDATE catalog_mobile_bookings SET local_id=?1, status_seq=?2, pending=0 WHERE web_id=?3",
        params![local_id, status_seq, id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn finish_booking_status_op(id: &str) -> Result<(), String> {
    let token = {
        let conn = open_exclusive()?;
        read_token(&conn).ok_or_else(|| "Primero generá el código del celular.".to_string())?
    };
    let _: Value = post_json(
        "/v1/desktop/ack",
        &json!({ "status_op_ids": [id] }),
        Some(&token),
    )?;
    let conn = open_exclusive()?;
    ensure_bookings(&conn)?;
    conn.execute(
        "UPDATE catalog_mobile_status_ops SET acked=1 WHERE id=?1",
        [id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

const MOBILE_APP_BLOCKED: &str = "La app del celular viene con WalQo Completo.";

fn mobile_app_blocked() -> bool {
    crate::license::is_permanent_plan(&crate::license::get_license_status())
}

pub fn run_catalog_mobile_sync_once() -> Result<CatalogMobileStatus, String> {
    let license = crate::license::get_license_status();
    if crate::license::is_permanent_plan(&license) {
        return Err(MOBILE_APP_BLOCKED.into());
    }
    let free_plan = license.plan == "free";
    let (token, body, changes) = {
        let conn = open_exclusive()?;
        let token = read_token(&conn).ok_or_else(|| "Primero generá el código del celular.".to_string())?;
        reset_push_state_if_new_tenant(&conn, &token)?;
        let changes = collect_changes(&conn)?;
        let mut body = push_body(&changes);
        body["agenda"] = collect_agenda(&conn);
        body["workshop"] = collect_workshop(&conn);
        body["owner_key"] = json!(owner_key(&conn));
        if let Some(sections) = read_setting(&conn, "workshop_peritaje_sections").filter(|s| !s.trim().is_empty()) {
            if let Ok(parsed) = serde_json::from_str::<Value>(&sections) {
                body["peritaje_sections"] = parsed;
            }
        }
        body["product_limit"] = if free_plan {
            let (max, room) = crate::import_products::free_plan_product_room(&conn)?;
            json!({ "room": room, "max": max })
        } else {
            Value::Null
        };
        (token, body, changes)
    };
    let response: SyncResponse = post_json("/v1/desktop/sync", &body, Some(&token))?;
    if !response.ok {
        return Err(response.error.unwrap_or_else(|| "No se pudo sincronizar.".into()));
    }
    let (op_ids, seen) = {
        let conn = open_exclusive()?;
        remember_push(&conn, &changes, &response.accepted)?;
        remember_phone_sales(&conn, &response.phone_sales)?;
        remember_workshop_ops(&conn, &response.phone_workshop_ops)?;
        remember_bookings(&conn, &response.web_bookings, &response.booking_status_ops)?;
        if let Some(code) = response.public_code.as_deref().filter(|s| !s.is_empty()) {
            write_setting(&conn, SETTING_BOOKING_CODE, code)?;
        }
        remember_slug(&conn, response.public_slug.as_deref(), response.slug_taken.as_deref())?;
        let applied = apply_phone(&conn, &response)?;
        write_setting(&conn, SETTING_PHONES, &response.phones.to_string())?;
        applied
    };
    let pending = {
        let conn = open_exclusive()?;
        let mut stmt = conn
            .prepare("SELECT op_id FROM catalog_mobile_applied WHERE acked=0")
            .map_err(|e| e.to_string())?;
        let ids = stmt
            .query_map([], |r| r.get::<_, String>(0))
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;
        let mut all = op_ids;
        for id in ids {
            if !all.contains(&id) {
                all.push(id);
            }
        }
        (all, seen)
    };
    let _: Value = post_json(
        "/v1/desktop/ack",
        &json!({ "op_ids": pending.0, "seen": pending.1 }),
        Some(&token),
    )?;
    let conn = open_exclusive()?;
    mark_acked(&conn, &pending.0)?;
    write_setting(&conn, SETTING_LAST_SYNC, &chrono_like_now())?;
    write_setting(&conn, SETTING_LAST_ERROR, "")?;
    let report = build_report(&conn)?;
    drop(conn);
    let _: Value = post_json("/v1/desktop/reports", &json!({ "report": report }), Some(&token))?;
    let conn = open_exclusive()?;
    Ok(status_from(&conn))
}

fn one_pair(conn: &Connection, sql: &str) -> Result<(f64, i64), String> {
    conn.query_row(sql, [], |row| Ok((row.get(0)?, row.get(1)?)))
        .map_err(|e| e.to_string())
}

fn build_report(conn: &Connection) -> Result<Value, String> {
    let (today_total, today_count) = one_pair(
        conn,
        "SELECT COALESCE(SUM(total), 0), COUNT(*) FROM sales
         WHERE voided = 0 AND date(created_at) = date('now','localtime')",
    )?;
    let (yesterday_total, yesterday_count) = one_pair(
        conn,
        "SELECT COALESCE(SUM(total), 0), COUNT(*) FROM sales
         WHERE voided = 0 AND date(created_at) = date('now','localtime','-1 day')",
    )?;
    let mut days = Vec::new();
    let mut stmt = conn
        .prepare(
            "WITH RECURSIVE seq(n) AS (SELECT 0 UNION ALL SELECT n + 1 FROM seq WHERE n < 6),
                  days AS (SELECT date('now','localtime', '-' || (6 - n) || ' days') AS day FROM seq)
             SELECT d.day, COUNT(s.id), COALESCE(SUM(s.total), 0)
             FROM days d
             LEFT JOIN sales s ON s.voided = 0 AND date(s.created_at) = d.day
             GROUP BY d.day
             ORDER BY d.day",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |row| {
        Ok(json!({
            "day": row.get::<_, String>(0)?,
            "count": row.get::<_, i64>(1)?,
            "total": row.get::<_, f64>(2)?,
        }))
    }).map_err(|e| e.to_string())?;
    for row in rows {
        days.push(row.map_err(|e| e.to_string())?);
    }
    drop(stmt);

    let payments = query_objects(
        conn,
        "SELECT COALESCE(payment_method, 'efectivo'), COUNT(*), COALESCE(SUM(total), 0)
         FROM sales WHERE voided = 0 AND date(created_at) = date('now','localtime')
         GROUP BY payment_method ORDER BY SUM(total) DESC LIMIT 8",
        |row| {
            Ok(json!({
                "method": row.get::<_, String>(0)?,
                "count": row.get::<_, i64>(1)?,
                "total": row.get::<_, f64>(2)?,
            }))
        },
    )?;
    let employees = query_objects(
        conn,
        "SELECT COALESCE(u.display_name, 'Sin asignar'), COUNT(*), COALESCE(SUM(s.total), 0)
         FROM sales s LEFT JOIN users u ON u.id = s.user_id
         WHERE s.voided = 0 AND date(s.created_at) = date('now','localtime')
         GROUP BY s.user_id, u.display_name ORDER BY SUM(s.total) DESC LIMIT 8",
        |row| {
            Ok(json!({
                "name": row.get::<_, String>(0)?,
                "count": row.get::<_, i64>(1)?,
                "total": row.get::<_, f64>(2)?,
            }))
        },
    )?;
    let top_products = query_objects(
        conn,
        "SELECT si.name, COALESCE(SUM(si.qty), 0)
         FROM sale_items si INNER JOIN sales s ON s.id = si.sale_id
         WHERE s.voided = 0 AND date(s.created_at) = date('now','localtime')
         GROUP BY si.name ORDER BY SUM(si.qty) DESC LIMIT 8",
        |row| {
            Ok(json!({
                "name": row.get::<_, String>(0)?,
                "qty": row.get::<_, f64>(1)?,
            }))
        },
    )?;
    let low_stock = query_objects(
        conn,
        "SELECT p.name, p.stock, p.min_stock FROM products p
         WHERE p.active = 1 AND (
           (COALESCE(p.track_stock, 1) = 1 AND ((p.min_stock > 0 AND p.stock <= p.min_stock) OR p.stock < 0))
           OR EXISTS (
             SELECT 1 FROM product_variants v
             WHERE v.product_id = p.id AND v.min_stock > 0 AND v.stock <= v.min_stock
           )
         )
         ORDER BY CASE WHEN p.stock < 0 THEN 0 ELSE 1 END, (p.stock - p.min_stock), p.name
         LIMIT 8",
        |row| {
            Ok(json!({
                "name": row.get::<_, String>(0)?,
                "stock": row.get::<_, f64>(1)?,
                "min_stock": row.get::<_, f64>(2)?,
            }))
        },
    )?;
    let recent_sales = query_objects(
        conn,
        "SELECT created_at, total, COALESCE(payment_method, '')
         FROM sales WHERE voided = 0 ORDER BY created_at DESC LIMIT 8",
        |row| {
            Ok(json!({
                "at": row.get::<_, String>(0)?,
                "total": row.get::<_, f64>(1)?,
                "payment_method": row.get::<_, String>(2)?,
            }))
        },
    )?;
    Ok(json!({
        "today_total": today_total,
        "today_count": today_count,
        "yesterday_total": yesterday_total,
        "yesterday_count": yesterday_count,
        "days": days,
        "payments": payments,
        "employees": employees,
        "top_products": top_products,
        "low_stock": low_stock,
        "recent_sales": recent_sales,
    }))
}

fn query_objects<F>(conn: &Connection, sql: &str, map: F) -> Result<Vec<Value>, String>
where
    F: FnMut(&rusqlite::Row<'_>) -> rusqlite::Result<Value>,
{
    let mut stmt = conn.prepare(sql).map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], map).map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for row in rows {
        out.push(row.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

fn chrono_like_now() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    // ISO-8601 UTC is enough for the settings screen; the UI formats it.
    format_unix(secs)
}

fn format_unix(secs: u64) -> String {
    let days = secs / 86400;
    let tod = secs % 86400;
    let hour = tod / 3600;
    let min = (tod % 3600) / 60;
    let sec = tod % 60;
    let z = days + 719468;
    let era = z / 146097;
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = (mp as i64) + if mp < 10 { 3 } else { -9 };
    let year = (y as i64) + if m <= 2 { 1 } else { 0 };
    format!("{year:04}-{m:02}-{d:02}T{hour:02}:{min:02}:{sec:02}Z")
}

pub fn pair_catalog_mobile() -> Result<CatalogMobileStatus, String> {
    if mobile_app_blocked() {
        return Err(MOBILE_APP_BLOCKED.into());
    }
    let (token, business, rubro, owner, peritaje_sections) = {
        let conn = open_exclusive()?;
        let business = read_setting(&conn, "business_name").unwrap_or_else(|| "Mi comercio".into());
        let rubro = read_setting(&conn, "rubro").unwrap_or_default();
        let peritaje_sections = read_setting(&conn, "workshop_peritaje_sections");
        (read_token(&conn), business, rubro, owner_key(&conn), peritaje_sections)
    };
    let mut body = json!({
        "business_name": business,
        "api_token": token,
        "rubro": rubro,
        "owner_key": owner,
    });
    if let Some(sections) = peritaje_sections.filter(|s| !s.trim().is_empty()) {
        if let Ok(parsed) = serde_json::from_str::<Value>(&sections) {
            body["peritaje_sections"] = parsed;
        }
    }
    let res: PairResponse = post_json("/v1/pair", &body, None)?;
    if !res.ok {
        return Err(res.error.unwrap_or_else(|| "No se pudo generar el código.".into()));
    }
    let conn = open_exclusive()?;
    if let Some(api_token) = res.api_token.filter(|s| !s.is_empty()) {
        write_token(&conn, &api_token)?;
    }
    write_setting(&conn, SETTING_CODE, res.pair_code.as_deref().unwrap_or(""))?;
    write_setting(&conn, SETTING_EXPIRES, res.pair_expires_at.as_deref().unwrap_or(""))?;
    if let Some(code) = res.public_code.as_deref().filter(|s| !s.is_empty()) {
        write_setting(&conn, SETTING_BOOKING_CODE, code)?;
    }
    remember_slug(&conn, res.public_slug.as_deref(), res.slug_taken.as_deref())?;
    write_setting(&conn, SETTING_LAST_ERROR, "")?;
    Ok(status_from(&conn))
}

/// Logs the phones out. The PC stays linked to the same account, so the booking link does not change.
pub fn revoke_catalog_mobile() -> Result<CatalogMobileStatus, String> {
    let token = {
        let conn = open_exclusive()?;
        read_token(&conn)
    };
    if let Some(token) = token.as_deref() {
        let _: Value = post_json("/v1/desktop/revoke", &json!({}), Some(token))?;
    }
    let conn = open_exclusive()?;
    write_setting(&conn, SETTING_CODE, "")?;
    write_setting(&conn, SETTING_EXPIRES, "")?;
    write_setting(&conn, SETTING_PHONES, "0")?;
    Ok(status_from(&conn))
}

pub fn set_catalog_mobile_slug(slug: &str) -> Result<CatalogMobileStatus, String> {
    let (token, owner) = {
        let conn = open_exclusive()?;
        let token =
            read_token(&conn).ok_or_else(|| "Primero generá el código del celular.".to_string())?;
        (token, owner_key(&conn))
    };
    let res: SlugResponse = post_json(
        "/v1/desktop/slug",
        &json!({ "slug": slug.trim(), "owner_key": owner }),
        Some(&token),
    )?;
    if !res.ok {
        return Err(res.error.unwrap_or_else(|| "No se pudo guardar el enlace.".into()));
    }
    let conn = open_exclusive()?;
    remember_slug(&conn, res.public_slug.as_deref(), None)?;
    Ok(status_from(&conn))
}

pub fn spawn_catalog_mobile_worker(interval_secs: u64) {
    if WORKER_RUNNING.swap(true, Ordering::SeqCst) {
        return;
    }
    thread::spawn(move || {
        thread::sleep(Duration::from_secs(8));
        loop {
            if mobile_app_blocked() {
                thread::sleep(Duration::from_secs(interval_secs.max(10)));
                continue;
            }
            if let Ok(conn) = open_exclusive() {
                if read_token(&conn).is_some() {
                    drop(conn);
                    if let Err(e) = run_catalog_mobile_sync_once() {
                        eprintln!("[catalogo-movil] {e}");
                        if let Ok(conn) = open_exclusive() {
                            let _ = write_setting(&conn, SETTING_LAST_ERROR, &e);
                        }
                    }
                }
            }
            thread::sleep(Duration::from_secs(interval_secs.max(10)));
        }
    });
}

#[tauri::command]
pub async fn catalog_mobile_get_status() -> Result<CatalogMobileStatus, String> {
    Ok(catalog_mobile_status())
}

#[tauri::command]
pub async fn catalog_mobile_pair() -> Result<CatalogMobileStatus, String> {
    tauri::async_runtime::spawn_blocking(pair_catalog_mobile)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_revoke() -> Result<CatalogMobileStatus, String> {
    tauri::async_runtime::spawn_blocking(revoke_catalog_mobile)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_set_slug(slug: String) -> Result<CatalogMobileStatus, String> {
    tauri::async_runtime::spawn_blocking(move || set_catalog_mobile_slug(&slug))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_sync_now() -> Result<CatalogMobileStatus, String> {
    tauri::async_runtime::spawn_blocking(run_catalog_mobile_sync_once)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_take_phone_sales() -> Result<Vec<Value>, String> {
    tauri::async_runtime::spawn_blocking(take_phone_sales)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_mark_phone_sale(id: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || mark_phone_sale(&id))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_take_bookings() -> Result<Vec<Value>, String> {
    tauri::async_runtime::spawn_blocking(take_bookings)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_take_booking_status_ops() -> Result<Vec<Value>, String> {
    tauri::async_runtime::spawn_blocking(take_booking_status_ops)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_mark_booking(id: String, local_id: i64) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || mark_booking(&id, local_id))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_finish_booking(
    id: String,
    local_id: i64,
    status_seq: i64,
) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || finish_booking(&id, local_id, status_seq))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_finish_booking_status_op(id: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || finish_booking_status_op(&id))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_finish_phone_sale(
    id: String,
    ok: bool,
    error: Option<String>,
) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || finish_phone_sale(&id, ok, error))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_take_workshop_ops() -> Result<Vec<Value>, String> {
    tauri::async_runtime::spawn_blocking(take_workshop_ops)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_mark_workshop_op(id: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || mark_workshop_op(&id))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn catalog_mobile_finish_workshop_op(
    id: String,
    ok: bool,
    error: Option<String>,
) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || finish_workshop_op(&id, ok, error))
        .await
        .map_err(|e| e.to_string())?
}
