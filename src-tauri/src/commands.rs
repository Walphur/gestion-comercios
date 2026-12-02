use crate::backup::{run_backup_with_cloud, BackupResult};
use crate::catalog_setup::{
    apply_catalog_choice, count_supermarket_products, list_supermarket_categories,
    read_app_storage_info, read_catalog_import_status, read_catalog_wizard_state,
    remove_demo_catalog_products, remove_supermarket_catalog,
    resolve_supermarket_csv_path_with_override, save_supermarket_csv_path, AppStorageInfo,
    CatalogImportStatus, CatalogWizardState, SupermarketCategory,
};
use crate::database::{
    check_database_health, map_product_delete_error, repair_database, restore_database_from_backup,
    DatabaseHealth,
};
use crate::db_maintenance::{
    count_recoverable_products, deactivate_all_active_products, deactivate_products,
    purge_inactive_import_products, reactivate_import_products,
    CatalogProductCounts, RecoverableProductCounts,
};
use crate::db_manager::DbManager;
use crate::db_path::get_db_path;
use crate::import_products::{import_products_csv, ImportCsvOptions, ImportProductsResult};
use crate::product_search::sync_products_fts_ids;
use crate::sync_worker::{
    emit_fiscal_adjustment, enqueue_fiscal_invoice, enqueue_fiscal_invoice_with, get_sync_status,
    retry_failed_fiscal,
};
use crate::fiscal::FiscalEnqueueOverride;
use crate::workshop_sync::{
    get_status as get_workshop_sync_status, queue_export_smart, run_sync_cycle, set_sync_config,
    WorkshopSyncStatus,
};
use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::PathBuf;
use tauri_plugin_dialog::DialogExt;

#[derive(Serialize)]
pub struct SyncStatusDto {
    pub online: bool,
    pub pending_count: u32,
    pub worker_active: bool,
    pub mode_label: String,
}

#[tauri::command]
pub fn get_connection_status() -> SyncStatusDto {
    let s = get_sync_status();
    let mode_label = if s.online {
        if s.pending_count > 0 {
            "Sincronizando Facturas (Internet Conectado)".to_string()
        } else {
            "Internet Conectado".to_string()
        }
    } else if s.pending_count > 0 {
        "Modo Local Activo (Facturas Pendientes)".to_string()
    } else {
        "Modo Local Activo (Internet Desconectado)".to_string()
    };

    SyncStatusDto {
        online: s.online,
        pending_count: s.pending_count,
        worker_active: s.worker_active,
        mode_label,
    }
}

#[tauri::command(async)]
pub fn queue_fiscal_invoice(
    sale_id: i64,
    cbte_tipo: Option<u32>,
) -> Result<(), String> {
    if let Some(t) = cbte_tipo {
        enqueue_fiscal_invoice_with(
            sale_id,
            FiscalEnqueueOverride {
                cbte_tipo: Some(t),
                ..Default::default()
            },
        )
    } else {
        enqueue_fiscal_invoice(sale_id)
    }
}

#[tauri::command(async)]
pub fn fiscal_emitir_ajuste(
    parent_sale_id: i64,
    kind: String,
    amount: Option<f64>,
) -> Result<i64, String> {
    emit_fiscal_adjustment(parent_sale_id, &kind, amount)
}

#[tauri::command]
pub fn fiscal_obtener_documento(
    sale_id: i64,
) -> Result<Option<crate::fiscal::FiscalResult>, String> {
    DbManager::with_connection(|conn| crate::fiscal::obtener_fiscal_documento(conn, sale_id))
}

#[tauri::command]
pub fn fiscal_reintentar_fallidos() -> Result<u32, String> {
    retry_failed_fiscal()
}

#[tauri::command]
pub fn fiscal_listar_documentos(
    limit: Option<i64>,
) -> Result<Vec<crate::fiscal::FiscalDocResumen>, String> {
    let lim = limit.unwrap_or(100).clamp(1, 500);
    DbManager::with_connection(|conn| crate::fiscal::listar_fiscal_documentos(conn, lim))
}

#[tauri::command]
pub fn fiscal_consultar_comprobante(
    sale_id: i64,
) -> Result<crate::arca::wsfe::FeCompConsultaResp, String> {
    let (cbte_tipo, cbte_nro) = DbManager::with_connection(|conn| {
        conn.query_row(
            "SELECT cbte_tipo, cbte_nro FROM fiscal_documents WHERE sale_id = ?1",
            [sale_id],
            |r| {
                Ok((
                    r.get::<_, Option<u32>>(0)?.unwrap_or(11),
                    r.get::<_, Option<u64>>(1)?.unwrap_or(0),
                ))
            },
        )
        .map_err(|_| "No hay comprobante fiscal para esta venta.".to_string())
    })?;
    crate::fiscal::consultar_comprobante(cbte_tipo, cbte_nro)
}

#[tauri::command]
pub fn run_backup_now(custom_path: Option<String>) -> Result<BackupResult, String> {
    let db_path = get_db_path()?;
    let custom = custom_path.map(PathBuf::from);
    crate::db_manager::DbManager::with_connection(|conn| {
        run_backup_with_cloud(conn, &db_path, custom.clone())
    })
}

fn insert_audit(
    conn: &Connection,
    user_id: i64,
    action: &str,
    entity_type: Option<&str>,
    entity_id: Option<i64>,
    details: Option<&str>,
) -> Result<(), String> {
    conn.execute(
        "INSERT INTO action_log (user_id, action, entity_type, entity_id, details) VALUES (?1,?2,?3,?4,?5)",
        params![user_id, action, entity_type, entity_id, details],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command(async)]
pub fn log_audit_action(
    user_id: i64,
    action: String,
    entity_type: Option<String>,
    entity_id: Option<i64>,
    details: Option<String>,
) -> Result<(), String> {
    let conn = DbManager::open()?;
    insert_audit(
        &conn,
        user_id,
        &action,
        entity_type.as_deref(),
        entity_id,
        details.as_deref(),
    )?;
    Ok(())
}

#[derive(Serialize)]
pub struct BlindCloseResult {
    pub session_id: i64,
    pub expected_cash: f64,
    pub declared_cash: f64,
    pub cash_difference: f64,
    pub backup_path: Option<String>,
    pub cloud_backup_path: Option<String>,
}

/// Cierre de caja con arqueo ciego: el cajero solo ingresa lo que contó.
#[tauri::command]
pub fn close_cash_session_blind(
    session_id: i64,
    declared_cash: f64,
    user_id: i64,
) -> Result<BlindCloseResult, String> {
    let db_path = get_db_path()?;
    let conn = Connection::open(&db_path).map_err(|e| e.to_string())?;

    // Preferí sale_payments (pagos mixtos); si la tabla aún no existe, caé al medio de la venta.
    let sales_cash: f64 = conn
        .query_row(
            "SELECT COALESCE(SUM(sp.amount), 0)
             FROM sale_payments sp
             JOIN sales s ON s.id = sp.sale_id
             WHERE s.cash_session_id = ?1 AND s.voided = 0
               AND lower(sp.payment_method) = 'efectivo'",
            [session_id],
            |r| r.get(0),
        )
        .or_else(|_| {
            conn.query_row(
                "SELECT COALESCE(SUM(total), 0) FROM sales
                 WHERE cash_session_id = ?1 AND voided = 0 AND payment_method = 'efectivo'",
                [session_id],
                |r| r.get(0),
            )
        })
        .map_err(|e| e.to_string())?;

    let movements_net: f64 = conn
        .query_row(
            "SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0)
             FROM cash_movements WHERE cash_session_id = ?1",
            [session_id],
            |r| r.get(0),
        )
        .unwrap_or(0.0);

    // Cobros de fiado/cuenta corriente en efectivo del turno: van al cajón y deben
    // entrar en el esperado (si no, el arqueo da «bien» aunque falte esa plata).
    let opened_at: String = conn
        .query_row(
            "SELECT opened_at FROM cash_sessions WHERE id = ?1",
            [session_id],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    let debt_cash: f64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount), 0) FROM customer_payments
             WHERE lower(payment_method) = 'efectivo'
               AND created_at >= ?1
               AND NOT EXISTS (
                 SELECT 1 FROM customer_balance_movements pv
                 WHERE pv.reason = 'payment_void'
                   AND pv.reference_type = 'customer_payment'
                   AND pv.reference_id = customer_payments.id
                   AND pv.customer_id = customer_payments.customer_id
                   AND ABS(pv.delta - customer_payments.amount) < 0.005
               )",
            [&opened_at],
            |r| r.get(0),
        )
        .unwrap_or(0.0);

    let expected = sales_cash + movements_net + debt_cash;
    let diff = declared_cash - expected;

    let tx = conn
        .unchecked_transaction()
        .map_err(|e| e.to_string())?;
    tx.execute(
        "UPDATE cash_sessions SET status = 'closed', closed_at = datetime('now','localtime'),
         expected_cash = ?2, declared_cash = ?3, cash_difference = ?4 WHERE id = ?1",
        params![session_id, expected, declared_cash, diff],
    )
    .map_err(|e| e.to_string())?;

    insert_audit(
        &tx,
        user_id,
        "cash_session_close_blind",
        Some("cash_session"),
        Some(session_id),
        Some(&format!(
            "declared={declared_cash}, expected_hidden_until_admin=true"
        )),
    )?;
    tx.commit().map_err(|e| e.to_string())?;

    let backup = match run_backup_internal(&conn, &db_path) {
        Ok(b) => Some(b),
        Err(e) => {
            eprintln!("[backup] fallo al cerrar caja (turno ya cerrado): {e}");
            None
        }
    };

    Ok(BlindCloseResult {
        session_id,
        expected_cash: expected,
        declared_cash,
        cash_difference: diff,
        backup_path: backup.as_ref().map(|b| b.local_path.clone()),
        cloud_backup_path: backup.and_then(|b| b.cloud_path),
    })
}

fn run_backup_internal(
    conn: &Connection,
    db_path: &std::path::Path,
) -> Result<BackupResult, String> {
    run_backup_with_cloud(conn, db_path, None)
}

#[tauri::command]
pub fn open_cash_session(user_id: i64) -> Result<i64, String> {
    let conn = Connection::open(get_db_path()?).map_err(|e| e.to_string())?;
    let existing: Option<i64> = conn
        .query_row(
            "SELECT id FROM cash_sessions WHERE status = 'open' ORDER BY id DESC LIMIT 1",
            [],
            |r| r.get(0),
        )
        .ok();
    if let Some(id) = existing {
        return Ok(id);
    }
    conn.execute(
        "INSERT INTO cash_sessions (user_id, status) VALUES (?1, 'open')",
        [user_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

#[tauri::command]
pub fn pick_export_products_path(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = app
        .dialog()
        .file()
        .set_file_name("productos_export.csv")
        .add_filter("CSV", &["csv"])
        .blocking_save_file();
    Ok(path.map(|p| p.to_string()))
}

/// En E2E el diálogo nativo quedaría abierto (Playwright no lo cierra) y trabaría la prueba siguiente.
fn e2e_export_path(file_name: &str) -> Option<String> {
    if std::env::var("GESTION_E2E").ok().as_deref() != Some("1") {
        return None;
    }
    Some(std::env::temp_dir().join(file_name).to_string_lossy().into_owned())
}

#[tauri::command]
pub fn pick_export_sales_path(app: tauri::AppHandle) -> Result<Option<String>, String> {
    if let Some(path) = e2e_export_path("ventas_resumen.csv") {
        return Ok(Some(path));
    }
    let path = app
        .dialog()
        .file()
        .set_file_name("ventas_resumen.csv")
        .add_filter("CSV", &["csv"])
        .blocking_save_file();
    Ok(path.map(|p| p.to_string()))
}

#[tauri::command]
pub fn pick_export_sales_detail_path(app: tauri::AppHandle) -> Result<Option<String>, String> {
    if let Some(path) = e2e_export_path("ventas_detalle.csv") {
        return Ok(Some(path));
    }
    let path = app
        .dialog()
        .file()
        .set_file_name("ventas_detalle.csv")
        .add_filter("CSV", &["csv"])
        .blocking_save_file();
    Ok(path.map(|p| p.to_string()))
}

/// Archivo para un CSV armado en la app (ej. detalle de fiado). Solo el nombre sugerido viene de la UI.
#[tauri::command]
pub fn pick_export_csv_path(
    app: tauri::AppHandle,
    file_name: String,
) -> Result<Option<String>, String> {
    let safe: String = file_name
        .chars()
        .map(|c| if c.is_alphanumeric() || c == '_' || c == '-' || c == '.' { c } else { '_' })
        .collect();
    let safe = if safe.to_lowercase().ends_with(".csv") { safe } else { format!("{safe}.csv") };
    if let Some(path) = e2e_export_path(&safe) {
        return Ok(Some(path));
    }
    let path = app
        .dialog()
        .file()
        .set_file_name(&safe)
        .add_filter("CSV", &["csv"])
        .blocking_save_file();
    Ok(path.map(|p| p.to_string()))
}

/// Escribe el CSV con BOM UTF-8 para que Excel muestre bien los acentos.
#[tauri::command]
pub fn write_csv_export(file_path: String, contents: String) -> Result<(), String> {
    let path = std::path::Path::new(&file_path);
    if path.extension().and_then(|e| e.to_str()).map(|e| e.eq_ignore_ascii_case("csv")) != Some(true) {
        return Err("El archivo tiene que terminar en .csv".into());
    }
    let mut bytes = Vec::with_capacity(contents.len() + 3);
    bytes.extend_from_slice(&[0xEF, 0xBB, 0xBF]);
    bytes.extend_from_slice(contents.as_bytes());
    std::fs::write(path, bytes).map_err(|e| format!("No se pudo guardar el archivo: {e}"))
}

#[tauri::command]
pub fn pick_products_csv_file(app: tauri::AppHandle) -> Result<Option<String>, String> {
    pick_products_import_file(app)
}

#[tauri::command]
pub fn pick_products_import_file(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = app
        .dialog()
        .file()
        .add_filter("Excel o CSV", &["xlsx", "xls", "xlsm", "csv"])
        .blocking_pick_file();
    Ok(path.map(|p| p.to_string()))
}

#[tauri::command]
pub fn read_text_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path).map_err(|e| format!("No se pudo leer el archivo: {e}"))
}

#[tauri::command]
pub fn import_products_from_csv(
    app: tauri::AppHandle,
    file_path: String,
    update_existing: bool,
    margin_percent: Option<f64>,
) -> Result<ImportProductsResult, String> {
    crate::import_products::import_products_file(
        Some(&app),
        &file_path,
        ImportCsvOptions {
            update_existing,
            categories_filter: None,
            catalog_source: Some("import".into()),
            margin_percent,
        },
    )
}

#[tauri::command]
pub fn pick_supermarket_csv_file(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = app
        .dialog()
        .file()
        .add_filter("Catálogo supermercado", &["csv"])
        .blocking_pick_file();
    if let Some(p) = &path {
        save_supermarket_csv_path(&p.to_string())?;
    }
    Ok(path.map(|p| p.to_string()))
}

/// Importa el CSV grande del proyecto (ean, nombre, marca, cat1-cat3).
#[tauri::command]
pub fn import_supermarket_catalog(
    app: tauri::AppHandle,
    update_existing: bool,
    categories: Option<Vec<String>>,
    csv_path: Option<String>,
) -> Result<ImportProductsResult, String> {
    let path = resolve_supermarket_csv_path_with_override(&app, csv_path).ok_or_else(|| {
        "No se encontró el catálogo. Reinstalá con el instalador completo (trae el CSV adentro) \
         o elegí productos_supermercado.csv en Productos."
            .to_string()
    })?;
    let filter = categories.map(|cats| {
        cats.iter()
            .map(|c| c.trim().to_lowercase())
            .filter(|c| !c.is_empty())
            .collect::<std::collections::HashSet<_>>()
    });
    import_products_csv(
        &path,
        ImportCsvOptions {
            update_existing,
            categories_filter: filter,
            catalog_source: Some("supermarket".into()),
            margin_percent: None,
        },
    )
}

#[tauri::command]
pub fn get_catalog_import_status() -> Result<CatalogImportStatus, String> {
    read_catalog_import_status()
}

#[tauri::command]
pub fn get_catalog_wizard_state(app: tauri::AppHandle) -> Result<CatalogWizardState, String> {
    read_catalog_wizard_state(&app)
}

#[tauri::command]
pub fn list_supermarket_categories_cmd(
    app: tauri::AppHandle,
    csv_path: Option<String>,
) -> Result<Vec<SupermarketCategory>, String> {
    list_supermarket_categories(&app, csv_path)
}

#[tauri::command]
pub fn apply_catalog_setup_choice(
    app: tauri::AppHandle,
    mode: String,
    categories: Vec<String>,
) -> Result<(), String> {
    apply_catalog_choice(app, mode, categories)
}

#[tauri::command]
pub fn remove_demo_catalog_cmd() -> Result<u32, String> {
    remove_demo_catalog_products()
}

#[tauri::command]
pub fn remove_supermarket_catalog_cmd(include_legacy: bool) -> Result<u32, String> {
    remove_supermarket_catalog(include_legacy)
}

#[tauri::command]
pub fn count_supermarket_products_cmd() -> Result<u32, String> {
    count_supermarket_products()
}

#[tauri::command]
pub fn check_database_health_cmd() -> Result<DatabaseHealth, String> {
    check_database_health()
}

#[tauri::command]
pub fn repair_database_cmd() -> Result<String, String> {
    repair_database()
}

#[tauri::command]
pub fn restore_database_cmd() -> Result<String, String> {
    restore_database_from_backup()
}

#[tauri::command]
pub fn count_catalog_products_cmd() -> Result<CatalogProductCounts, String> {
    crate::db_maintenance::count_catalog_products()
}

#[tauri::command]
pub fn count_recoverable_products_cmd() -> Result<RecoverableProductCounts, String> {
    count_recoverable_products()
}

#[tauri::command]
pub fn reactivate_import_products_cmd() -> Result<u32, String> {
    reactivate_import_products()
}

#[tauri::command]
pub fn purge_inactive_import_products_cmd() -> Result<u32, String> {
    purge_inactive_import_products()
}

#[tauri::command]
pub fn deactivate_products_cmd(ids: Vec<i64>) -> Result<u32, String> {
    deactivate_products(ids).map_err(map_product_delete_error)
}

#[tauri::command]
pub fn deactivate_all_products_cmd() -> Result<u32, String> {
    deactivate_all_active_products().map_err(map_product_delete_error)
}

#[tauri::command]
pub fn sync_products_fts_cmd(ids: Vec<i64>) -> Result<(), String> {
    if ids.is_empty() {
        return Ok(());
    }
    DbManager::with_connection(|conn| sync_products_fts_ids(conn, &ids))
}

#[tauri::command]
pub fn get_app_storage_info_cmd(app: tauri::AppHandle) -> Result<AppStorageInfo, String> {
    read_app_storage_info(&app)
}

#[tauri::command]
pub fn verify_user_pin(username: String, pin: String) -> Result<serde_json::Value, String> {
    let username = username.trim().to_lowercase();
    let pin = pin.trim().to_string();
    if username.is_empty() || pin.is_empty() {
        return Err("Usuario o PIN incorrecto".to_string());
    }

    let mut last_err = String::new();
    for attempt in 0..3 {
        if attempt > 0 {
            std::thread::sleep(std::time::Duration::from_millis(80 * attempt as u64));
        }
        match DbManager::with_connection(|conn| {
            conn.query_row(
                "SELECT id, username, display_name, role, COALESCE(hide_stock, 0) FROM users
                 WHERE lower(username) = ?1 AND pin = ?2 AND active = 1
                   AND COALESCE(is_cadete, 0) = 0",
                params![username, pin],
                |r| {
                    Ok(serde_json::json!({
                        "id": r.get::<_, i64>(0)?,
                        "username": r.get::<_, String>(1)?,
                        "display_name": r.get::<_, String>(2)?,
                        "role": r.get::<_, String>(3)?,
                        "hide_stock": r.get::<_, i64>(4)? != 0,
                    }))
                },
            )
            .map_err(|e| match e {
                rusqlite::Error::QueryReturnedNoRows => {
                    "Usuario o PIN incorrecto".to_string()
                }
                other => format!("No se pudo verificar el acceso: {other}"),
            })
        }) {
            Ok(v) => return Ok(v),
            Err(e) => {
                let busy = e.contains("busy")
                    || e.contains("locked")
                    || e.contains("database is locked")
                    || e.contains("SQLITE_BUSY");
                last_err = e;
                if !busy {
                    break;
                }
            }
        }
    }
    Err(last_err)
}

fn open_db() -> Result<Connection, String> {
    let path = get_db_path()?;
    let conn = Connection::open(&path).map_err(|e| e.to_string())?;
    let _ = conn.busy_timeout(std::time::Duration::from_secs(30));
    Ok(conn)
}

#[tauri::command]
pub fn get_workshop_sync_status_cmd() -> Result<WorkshopSyncStatus, String> {
    let conn = open_db()?;
    get_workshop_sync_status(&conn)
}

#[tauri::command]
pub fn set_workshop_sync_config(role: String, folder_path: Option<String>) -> Result<(), String> {
    let conn = open_db()?;
    set_sync_config(&conn, &role, folder_path.as_deref())
}

#[tauri::command]
pub fn pick_workshop_sync_folder(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = app.dialog().file().blocking_pick_folder();
    Ok(path.map(|p| p.to_string()))
}

#[tauri::command]
pub fn pick_backup_folder(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = app.dialog().file().blocking_pick_folder();
    Ok(path.map(|p| p.to_string()))
}

/// Devuelve la carpeta raíz de backups (configurada o `C:\WalQo\backup`), creando subdirs.
#[tauri::command]
pub fn get_backup_root_path() -> Result<String, String> {
    crate::db_manager::DbManager::with_connection(|conn| {
        let root = crate::backup::ensure_durable_backup_root(conn)?;
        Ok(root.to_string_lossy().to_string())
    })
}

#[tauri::command]
pub fn queue_workshop_export(entity_type: String, entity_id: i64) -> Result<(), String> {
    let conn = open_db()?;
    queue_export_smart(&conn, &entity_type, entity_id)
}

#[tauri::command]
pub fn run_workshop_sync_now() -> Result<WorkshopSyncStatus, String> {
    let conn = open_db()?;
    run_sync_cycle(&conn)?;
    get_workshop_sync_status(&conn)
}
