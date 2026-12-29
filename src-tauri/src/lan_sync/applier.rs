use crate::product_search::sync_products_fts_ids;
use crate::settings_util::write_setting;
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::Value;

use super::conflict::{payload_updated_at, ConflictPolicy, LamportDeviceWins};
use super::conflicts::park_conflict;
use super::errors::{LanResult, LanSyncError};
use super::outbox::{
    advance_catchup_cursor, bump_lamport_at_least, has_column, upsert_pending_apply,
};
use super::protocol::SyncEvent;

/// Opciones de apply (Phase 0.5a: strict = identidad solo por sync_id).
#[derive(Debug, Clone, Copy, Default)]
pub struct ApplyOptions {
    pub strict_identity: bool,
}

/// Resultado de un lote de apply bootstrap.
#[derive(Debug, Default)]
pub struct ApplyBatchResult {
    pub applied_event_ids: Vec<String>,
    pub already_applied_event_ids: Vec<String>,
    pub deferred_event_ids: Vec<String>,
    pub conflict_event_ids: Vec<String>,
}

/// Resultado de intentar aplicar un evento.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ApplyStatus {
    /// Aplicado (o no-op LWW / ya existía movimiento).
    Applied,
    /// Ya estaba en lan_sync_applied.
    AlreadyApplied,
    /// Dependencia faltante — reintentar más tarde (no ACK, no cursor).
    Deferred,
    /// En cola de conflictos — NO applied, NO ACK, cursor no avanza.
    ConflictParked,
}

/// Solo Applied / AlreadyApplied pueden ACKearse o avanzar el cursor de catch-up.
pub fn status_is_ackable(status: ApplyStatus) -> bool {
    matches!(
        status,
        ApplyStatus::Applied | ApplyStatus::AlreadyApplied
    )
}

/// Aplica un evento de forma **atómica** (única transacción SQLite).
///
/// - product: **no** sobrescribe `stock`.
/// - customer: **no** escribe `balance` desde payload.
/// - customer_balance_movement / stock_movement: append-only + recalcular.
pub fn apply_event(conn: &Connection, event: &SyncEvent) -> LanResult<ApplyStatus> {
    apply_event_with_options(conn, event, ApplyOptions::default())
}

pub fn apply_event_with_options(
    conn: &Connection,
    event: &SyncEvent,
    opts: ApplyOptions,
) -> LanResult<ApplyStatus> {
    let already: Option<String> = conn
        .query_row(
            "SELECT event_id FROM lan_sync_applied WHERE event_id = ?1",
            [&event.event_id],
            |r| r.get(0),
        )
        .optional()
        .map_err(LanSyncError::db)?;
    if already.is_some() {
        // Reloj + cursor: ya estaba aplicado de forma durable.
        bump_lamport_at_least(conn, event.lamport)?;
        advance_catchup_cursor(conn, event)?;
        return Ok(ApplyStatus::AlreadyApplied);
    }

    let tx = conn.unchecked_transaction().map_err(LanSyncError::db)?;
    write_setting(&tx, "lan_sync_applying", "1").map_err(LanSyncError::db)?;

    let inner = apply_event_inner(&tx, event, opts);
    match inner {
        Ok(()) => {
            tx.execute(
                "INSERT OR IGNORE INTO lan_sync_applied (event_id, entity_type) VALUES (?1, ?2)",
                params![event.event_id, event.entity_type],
            )
            .map_err(LanSyncError::db)?;
            bump_lamport_at_least(&tx, event.lamport)?;
            advance_catchup_cursor(&tx, event)?;
            write_setting(&tx, "lan_sync_applying", "0").map_err(LanSyncError::db)?;
            tx.commit().map_err(LanSyncError::db)?;
            Ok(ApplyStatus::Applied)
        }
        Err(LanSyncError::Dependency(msg)) => {
            let _ = write_setting(&tx, "lan_sync_applying", "0");
            drop(tx); // ROLLBACK — sin applied, sin avance de catch-up
            let _ = msg;
            // Reloj sí: causalidad para eventos salientes.
            bump_lamport_at_least(conn, event.lamport)?;
            upsert_pending_apply(conn, event, "deferred")?;
            Ok(ApplyStatus::Deferred)
        }
        Err(LanSyncError::Conflict(reason)) => {
            let _ = write_setting(&tx, "lan_sync_applying", "0");
            drop(tx); // ROLLBACK — sin applied
            park_conflict(conn, event, &reason)?;
            bump_lamport_at_least(conn, event.lamport)?;
            upsert_pending_apply(conn, event, "conflict")?;
            // NO marcar applied: permanece pendiente hasta resolve/discard manual.
            Ok(ApplyStatus::ConflictParked)
        }
        Err(e) => {
            let _ = write_setting(&tx, "lan_sync_applying", "0");
            drop(tx); // ROLLBACK
            Err(e)
        }
    }
}

/// Reintenta un evento desde la cola de conflictos (sin marcar applied previo).
pub fn apply_event_force(conn: &Connection, event: &SyncEvent) -> LanResult<ApplyStatus> {
    conn.execute(
        "DELETE FROM lan_sync_applied WHERE event_id = ?1",
        [&event.event_id],
    )
    .map_err(LanSyncError::db)?;
    apply_event(conn, event)
}

pub fn apply_events_batched(
    conn: &Connection,
    events: &[SyncEvent],
    opts: ApplyOptions,
    batch_size: usize,
) -> LanResult<ApplyBatchResult> {
    let mut result = ApplyBatchResult::default();
    let chunk = batch_size.clamp(1, 100);
    for event in events {
        match apply_event_with_options(conn, event, opts) {
            Ok(ApplyStatus::Applied) => result.applied_event_ids.push(event.event_id.clone()),
            Ok(ApplyStatus::AlreadyApplied) => {
                result.already_applied_event_ids.push(event.event_id.clone())
            }
            Ok(ApplyStatus::Deferred) => result.deferred_event_ids.push(event.event_id.clone()),
            Ok(ApplyStatus::ConflictParked) => {
                result.conflict_event_ids.push(event.event_id.clone())
            }
            Err(e) => return Err(e),
        }
        let _ = chunk;
    }
    Ok(result)
}

/// Reintenta eventos Deferred guardados en `lan_sync_pending_apply`.
pub fn flush_pending_apply(conn: &Connection) -> LanResult<u64> {
    let events = super::outbox::list_pending_apply_events(conn)?;
    let mut applied = 0u64;
    for event in events {
        match apply_event(conn, &event) {
            Ok(ApplyStatus::Applied) | Ok(ApplyStatus::AlreadyApplied) => applied += 1,
            Ok(_) | Err(_) => {}
        }
    }
    Ok(applied)
}

fn apply_event_inner(conn: &Connection, event: &SyncEvent, opts: ApplyOptions) -> LanResult<()> {
    if event.op == "delete" {
        return apply_delete(conn, event);
    }
    match event.entity_type.as_str() {
        "category" => apply_category(conn, event, opts),
        "supplier" => apply_supplier(conn, event, opts),
        "customer" => apply_customer(conn, event),
        "product" => apply_product(conn, event),
        "sale" => apply_sale(conn, event),
        "stock_movement" => apply_stock_movement(conn, event),
        "customer_balance_movement" => apply_customer_balance_movement(conn, event),
        // Workshop entities — orden de dependencia: brand/resource → vehicle → appointment → quote → service_order/delivery_note/inspection
        "brand" => super::workshop::apply_brand(conn, event),
        "workshop_resource" => super::workshop::apply_workshop_resource(conn, event),
        "vehicle" => super::workshop::apply_vehicle(conn, event),
        "appointment" => super::workshop::apply_appointment(conn, event),
        "quote" => super::workshop::apply_quote(conn, event),
        "service_order" => super::workshop::apply_service_order(conn, event),
        "delivery_note" => super::workshop::apply_delivery_note(conn, event),
        "vehicle_inspection" => super::workshop::apply_vehicle_inspection(conn, event),
        "user" => super::users::apply_user(conn, event),
        other => Err(LanSyncError::Protocol(format!(
            "entity_type no soportado: {other}"
        ))),
    }
}

fn apply_delete(conn: &Connection, event: &SyncEvent) -> LanResult<()> {
    match event.entity_type.as_str() {
        "category" => {
            conn.execute(
                "DELETE FROM categories WHERE sync_id = ?1",
                [&event.entity_sync_id],
            )
            .map_err(LanSyncError::db)?;
        }
        "supplier" => {
            conn.execute(
                "DELETE FROM suppliers WHERE sync_id = ?1",
                [&event.entity_sync_id],
            )
            .map_err(LanSyncError::db)?;
        }
        "customer" => {
            conn.execute(
                "UPDATE customers SET active = 0, updated_at = datetime('now','localtime') WHERE sync_id = ?1",
                [&event.entity_sync_id],
            )
            .map_err(LanSyncError::db)?;
        }
        "product" => {
            let id: Option<i64> = conn
                .query_row(
                    "SELECT id FROM products WHERE sync_id = ?1",
                    [&event.entity_sync_id],
                    |r| r.get(0),
                )
                .optional()
                .map_err(LanSyncError::db)?;
            conn.execute(
                "UPDATE products SET active = 0, updated_at = datetime('now','localtime') WHERE sync_id = ?1",
                [&event.entity_sync_id],
            )
            .map_err(LanSyncError::db)?;
            if let Some(pid) = id {
                let _ = sync_products_fts_ids(conn, &[pid]);
            }
        }
        "sale" => {
            // Turno borrado en la caja de origen. Acá solo hay copia (sin turno propio); el stock ya
            // volvió con los stock_movement de la anulación. Lo facturado nunca se borra.
            let id: Option<i64> = conn
                .query_row(
                    "SELECT id FROM sales
                     WHERE sync_id = ?1 AND cash_session_id IS NULL
                       AND NOT EXISTS (SELECT 1 FROM fiscal_documents fd WHERE fd.sale_id = sales.id)",
                    [&event.entity_sync_id],
                    |r| r.get(0),
                )
                .optional()
                .map_err(LanSyncError::db)?;
            if let Some(sid) = id {
                for sql in [
                    "UPDATE quotes SET sale_id = NULL WHERE sale_id = ?1",
                    "UPDATE service_orders SET sale_id = NULL WHERE sale_id = ?1",
                    "DELETE FROM sale_payments WHERE sale_id = ?1",
                    "DELETE FROM sale_items WHERE sale_id = ?1",
                    "DELETE FROM sales WHERE id = ?1",
                ] {
                    conn.execute(sql, [sid]).map_err(LanSyncError::db)?;
                }
            }
        }
        _ => {}
    }
    Ok(())
}

fn str_field<'a>(payload: &'a Value, key: &str) -> Option<&'a str> {
    payload.get(key).and_then(|v| v.as_str())
}

fn f64_field(payload: &Value, key: &str, default: f64) -> f64 {
    payload
        .get(key)
        .and_then(|v| v.as_f64())
        .unwrap_or(default)
}

fn i64_field(payload: &Value, key: &str, default: i64) -> i64 {
    payload
        .get(key)
        .and_then(|v| v.as_i64().or_else(|| v.as_f64().map(|f| f as i64)))
        .unwrap_or(default)
}

fn resolve_id_by_sync(conn: &Connection, table: &str, sync_id: Option<&str>) -> LanResult<Option<i64>> {
    let Some(sid) = sync_id.filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    let id = conn
        .query_row(
            &format!("SELECT id FROM {table} WHERE sync_id = ?1"),
            [sid],
            |r| r.get(0),
        )
        .optional()
        .map_err(LanSyncError::db)?;
    Ok(id)
}

fn accept_remote(
    event: &SyncEvent,
    local_lamport: i64,
    local_origin: Option<&str>,
    local_ua: Option<&str>,
    remote_ua: Option<&str>,
) -> bool {
    LamportDeviceWins.should_accept_remote(
        event.lamport,
        &event.origin_device,
        remote_ua,
        local_lamport,
        local_origin,
        local_ua,
    )
}

fn apply_category(conn: &Connection, event: &SyncEvent, opts: ApplyOptions) -> LanResult<()> {
    let p = &event.payload;
    let name = str_field(p, "name").unwrap_or("Sin nombre");
    let updated_at = payload_updated_at(p);
    let created_at = str_field(p, "created_at");

    let existing: Option<(i64, Option<String>, i64, Option<String>)> = conn
        .query_row(
            "SELECT id, updated_at, sync_lamport, sync_origin FROM categories WHERE sync_id = ?1",
            [&event.entity_sync_id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .optional()
        .map_err(LanSyncError::db)?;

    if let Some((id, local_ua, local_lp, local_origin)) = existing {
        if !accept_remote(
            event,
            local_lp,
            local_origin.as_deref(),
            local_ua.as_deref(),
            updated_at,
        ) {
            return Ok(());
        }
        conn.execute(
            "UPDATE categories SET name = ?1, updated_at = COALESCE(?2, datetime('now','localtime')),
             sync_lamport = ?3, sync_origin = ?4 WHERE id = ?5",
            params![name, updated_at, event.lamport, event.origin_device, id],
        )
        .map_err(LanSyncError::db)?;
    } else if opts.strict_identity {
        let name_clash: Option<String> = conn
            .query_row(
                "SELECT sync_id FROM categories WHERE name = ?1 AND sync_id != ?2 LIMIT 1",
                params![name, event.entity_sync_id],
                |r| r.get(0),
            )
            .optional()
            .map_err(LanSyncError::db)?;
        if name_clash.is_some() {
            return Err(LanSyncError::Conflict(format!(
                "nombre de categoría duplicado '{name}' (otro sync_id)"
            )));
        }
        conn.execute(
            "INSERT INTO categories (name, sync_id, created_at, updated_at, sync_lamport, sync_origin)
             VALUES (?1, ?2, COALESCE(?3, datetime('now','localtime')), COALESCE(?4, datetime('now','localtime')), ?5, ?6)",
            params![
                name,
                event.entity_sync_id,
                created_at,
                updated_at,
                event.lamport,
                event.origin_device
            ],
        )
        .map_err(LanSyncError::db)?;
    } else {
        let by_name: Option<i64> = conn
            .query_row(
                "SELECT id FROM categories WHERE name = ?1",
                [name],
                |r| r.get(0),
            )
            .optional()
            .map_err(LanSyncError::db)?;
        if let Some(id) = by_name {
            conn.execute(
                "UPDATE categories SET sync_id = ?1, updated_at = COALESCE(?2, datetime('now','localtime')),
                 sync_lamport = ?3, sync_origin = ?4 WHERE id = ?5",
                params![event.entity_sync_id, updated_at, event.lamport, event.origin_device, id],
            )
            .map_err(LanSyncError::db)?;
        } else {
            conn.execute(
                "INSERT INTO categories (name, sync_id, created_at, updated_at, sync_lamport, sync_origin)
                 VALUES (?1, ?2, COALESCE(?3, datetime('now','localtime')), COALESCE(?4, datetime('now','localtime')), ?5, ?6)",
                params![
                    name,
                    event.entity_sync_id,
                    created_at,
                    updated_at,
                    event.lamport,
                    event.origin_device
                ],
            )
            .map_err(LanSyncError::db)?;
        }
    }
    Ok(())
}

fn apply_supplier(conn: &Connection, event: &SyncEvent, opts: ApplyOptions) -> LanResult<()> {
    let p = &event.payload;
    let name = str_field(p, "name").unwrap_or("Sin nombre");
    let phone = str_field(p, "phone");
    let notes = str_field(p, "notes");
    let updated_at = payload_updated_at(p);
    let created_at = str_field(p, "created_at");

    let existing: Option<(i64, Option<String>, i64, Option<String>)> = conn
        .query_row(
            "SELECT id, updated_at, sync_lamport, sync_origin FROM suppliers WHERE sync_id = ?1",
            [&event.entity_sync_id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .optional()
        .map_err(LanSyncError::db)?;

    if let Some((id, local_ua, local_lp, local_origin)) = existing {
        if !accept_remote(
            event,
            local_lp,
            local_origin.as_deref(),
            local_ua.as_deref(),
            updated_at,
        ) {
            return Ok(());
        }
        conn.execute(
            "UPDATE suppliers SET name = ?1, phone = ?2, notes = ?3,
             updated_at = COALESCE(?4, datetime('now','localtime')),
             sync_lamport = ?5, sync_origin = ?6 WHERE id = ?7",
            params![
                name,
                phone,
                notes,
                updated_at,
                event.lamport,
                event.origin_device,
                id
            ],
        )
        .map_err(LanSyncError::db)?;
    } else if opts.strict_identity {
        let name_clash: Option<String> = conn
            .query_row(
                "SELECT sync_id FROM suppliers WHERE name = ?1 AND sync_id != ?2 LIMIT 1",
                params![name, event.entity_sync_id],
                |r| r.get(0),
            )
            .optional()
            .map_err(LanSyncError::db)?;
        if name_clash.is_some() {
            return Err(LanSyncError::Conflict(format!(
                "nombre de proveedor duplicado '{name}' (otro sync_id)"
            )));
        }
        conn.execute(
            "INSERT INTO suppliers (name, phone, notes, sync_id, created_at, updated_at, sync_lamport, sync_origin)
             VALUES (?1, ?2, ?3, ?4, COALESCE(?5, datetime('now','localtime')), COALESCE(?6, datetime('now','localtime')), ?7, ?8)",
            params![
                name,
                phone,
                notes,
                event.entity_sync_id,
                created_at,
                updated_at,
                event.lamport,
                event.origin_device
            ],
        )
        .map_err(LanSyncError::db)?;
    } else {
        let by_name: Option<i64> = conn
            .query_row("SELECT id FROM suppliers WHERE name = ?1", [name], |r| r.get(0))
            .optional()
            .map_err(LanSyncError::db)?;
        if let Some(id) = by_name {
            conn.execute(
                "UPDATE suppliers SET sync_id = ?1, phone = ?2, notes = ?3,
                 updated_at = COALESCE(?4, datetime('now','localtime')),
                 sync_lamport = ?5, sync_origin = ?6 WHERE id = ?7",
                params![
                    event.entity_sync_id,
                    phone,
                    notes,
                    updated_at,
                    event.lamport,
                    event.origin_device,
                    id
                ],
            )
            .map_err(LanSyncError::db)?;
        } else {
            conn.execute(
                "INSERT INTO suppliers (name, phone, notes, sync_id, created_at, updated_at, sync_lamport, sync_origin)
                 VALUES (?1, ?2, ?3, ?4, COALESCE(?5, datetime('now','localtime')), COALESCE(?6, datetime('now','localtime')), ?7, ?8)",
                params![
                    name,
                    phone,
                    notes,
                    event.entity_sync_id,
                    created_at,
                    updated_at,
                    event.lamport,
                    event.origin_device
                ],
            )
            .map_err(LanSyncError::db)?;
        }
    }
    Ok(())
}

fn apply_customer(conn: &Connection, event: &SyncEvent) -> LanResult<()> {
    let p = &event.payload;
    let name = str_field(p, "name").unwrap_or("Sin nombre");
    let phone = str_field(p, "phone");
    let document = str_field(p, "document");
    let email = str_field(p, "email");
    let credit_limit = f64_field(p, "credit_limit", 0.0);
    let notes = str_field(p, "notes");
    let active = i64_field(p, "active", 1);
    let updated_at = payload_updated_at(p);
    let created_at = str_field(p, "created_at");

    let existing: Option<(i64, Option<String>, i64, Option<String>)> = conn
        .query_row(
            "SELECT id, updated_at, sync_lamport, sync_origin FROM customers WHERE sync_id = ?1",
            [&event.entity_sync_id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .optional()
        .map_err(LanSyncError::db)?;

    if let Some((id, local_ua, local_lp, local_origin)) = existing {
        if !accept_remote(
            event,
            local_lp,
            local_origin.as_deref(),
            local_ua.as_deref(),
            updated_at,
        ) {
            return Ok(());
        }
        // NUNCA tocar balance aquí — solo ficha.
        conn.execute(
            "UPDATE customers SET name = ?1, phone = ?2, document = ?3, email = ?4,
             credit_limit = ?5, notes = ?6, active = ?7,
             updated_at = COALESCE(?8, datetime('now','localtime')),
             sync_lamport = ?9, sync_origin = ?10 WHERE id = ?11",
            params![
                name,
                phone,
                document,
                email,
                credit_limit,
                notes,
                active,
                updated_at,
                event.lamport,
                event.origin_device,
                id
            ],
        )
        .map_err(LanSyncError::db)?;
        apply_customer_optional_fields(conn, id, p)?;
        recalc_customer_balance(conn, id)?;
    } else {
        conn.execute(
            "INSERT INTO customers (name, phone, document, email, credit_limit, balance, notes, active, sync_id, created_at, updated_at, sync_lamport, sync_origin)
             VALUES (?1,?2,?3,?4,?5,0,?6,?7,?8, COALESCE(?9, datetime('now','localtime')), COALESCE(?10, datetime('now','localtime')), ?11, ?12)",
            params![
                name,
                phone,
                document,
                email,
                credit_limit,
                notes,
                active,
                event.entity_sync_id,
                created_at,
                updated_at,
                event.lamport,
                event.origin_device
            ],
        )
        .map_err(LanSyncError::db)?;
        apply_customer_optional_fields(conn, conn.last_insert_rowid(), p)?;
    }
    Ok(())
}

/// Domicilio y organismo: una caja vieja no los manda, así que solo se pisan si vienen en el payload.
fn apply_customer_optional_fields(conn: &Connection, id: i64, p: &Value) -> LanResult<()> {
    for column in ["address", "organization"] {
        if p.get(column).is_none() {
            continue;
        }
        conn.execute(
            &format!("UPDATE customers SET {column} = ?1 WHERE id = ?2"),
            params![str_field(p, column), id],
        )
        .map_err(LanSyncError::db)?;
    }
    if p.get("iva_condition").is_some() {
        let iva = p
            .get("iva_condition")
            .and_then(|v| v.as_i64())
            .or_else(|| {
                p.get("iva_condition")
                    .and_then(|v| v.as_str())
                    .and_then(|s| s.parse().ok())
            });
        conn.execute(
            "UPDATE customers SET iva_condition = ?1 WHERE id = ?2",
            params![iva, id],
        )
        .map_err(LanSyncError::db)?;
    }
    Ok(())
}

fn recalc_customer_balance(conn: &Connection, customer_id: i64) -> LanResult<()> {
    conn.execute(
        "UPDATE customers SET balance = (
            SELECT COALESCE(SUM(delta), 0) FROM customer_balance_movements WHERE customer_id = ?1
         ) WHERE id = ?1",
        [customer_id],
    )
    .map_err(LanSyncError::db)?;
    Ok(())
}

fn apply_customer_balance_movement(conn: &Connection, event: &SyncEvent) -> LanResult<()> {
    let p = &event.payload;
    let exists: Option<i64> = conn
        .query_row(
            "SELECT id FROM customer_balance_movements WHERE sync_id = ?1",
            [&event.entity_sync_id],
            |r| r.get(0),
        )
        .optional()
        .map_err(LanSyncError::db)?;
    if exists.is_some() {
        return Ok(());
    }

    let customer_sync = str_field(p, "customer_sync_id").ok_or_else(|| {
        LanSyncError::Protocol("customer_balance_movement sin customer_sync_id".into())
    })?;
    let customer_id: i64 = conn
        .query_row(
            "SELECT id FROM customers WHERE sync_id = ?1",
            [customer_sync],
            |r| r.get(0),
        )
        .optional()
        .map_err(LanSyncError::db)?
        .ok_or_else(|| {
            LanSyncError::Dependency(format!(
                "cliente {customer_sync} aún no existe para balance_movement"
            ))
        })?;

    let delta = f64_field(p, "delta", 0.0);
    let device_id = str_field(p, "device_id").unwrap_or(event.origin_device.as_str());
    let reason = str_field(p, "reason");
    let reference_type = str_field(p, "reference_type");
    let reference_id = p.get("reference_id").and_then(|v| v.as_i64());
    let created_at = str_field(p, "created_at");
    let payment_method = str_field(p, "payment_method");
    let user_name = str_field(p, "user_name");
    let notes = str_field(p, "notes");

    // Los movimientos no se pueden modificar después: el detalle del cobro entra en el mismo INSERT.
    if payment_method.is_some() || user_name.is_some() || notes.is_some() {
        conn.execute(
            "INSERT INTO customer_balance_movements
             (sync_id, customer_id, device_id, delta, reason, reference_type, reference_id, created_at,
              payment_method, user_name, notes)
             VALUES (?1,?2,?3,?4,?5,?6,?7, COALESCE(?8, datetime('now','localtime')), ?9, ?10, ?11)",
            params![
                event.entity_sync_id,
                customer_id,
                device_id,
                delta,
                reason,
                reference_type,
                reference_id,
                created_at,
                payment_method,
                user_name,
                notes
            ],
        )
        .map_err(LanSyncError::db)?;
    } else {
        conn.execute(
            "INSERT INTO customer_balance_movements
             (sync_id, customer_id, device_id, delta, reason, reference_type, reference_id, created_at)
             VALUES (?1,?2,?3,?4,?5,?6,?7, COALESCE(?8, datetime('now','localtime')))",
            params![
                event.entity_sync_id,
                customer_id,
                device_id,
                delta,
                reason,
                reference_type,
                reference_id,
                created_at
            ],
        )
        .map_err(LanSyncError::db)?;
    }

    recalc_customer_balance(conn, customer_id)?;
    Ok(())
}

fn apply_product(conn: &Connection, event: &SyncEvent) -> LanResult<()> {
    let p = &event.payload;
    let name = str_field(p, "name").unwrap_or("Sin nombre");
    let sku = str_field(p, "sku");
    let barcode = str_field(p, "barcode");
    let description = str_field(p, "description");
    let cost = f64_field(p, "cost", 0.0);
    let price = f64_field(p, "price", 0.0);
    let min_stock = f64_field(p, "min_stock", 0.0);
    let unit = str_field(p, "unit").unwrap_or("unidad");
    let tax_rate = f64_field(p, "tax_rate", 21.0);
    let active = i64_field(p, "active", 1);
    let updated_at = payload_updated_at(p);
    let created_at = str_field(p, "created_at");
    let category_id = resolve_id_by_sync(conn, "categories", str_field(p, "category_sync_id"))?;
    let supplier_id = resolve_id_by_sync(conn, "suppliers", str_field(p, "supplier_sync_id"))?;
    let brand_id = resolve_id_by_sync(conn, "brands", str_field(p, "brand_sync_id"))?;

    let existing: Option<(i64, Option<String>, i64, Option<String>)> = conn
        .query_row(
            "SELECT id, updated_at, sync_lamport, sync_origin FROM products WHERE sync_id = ?1",
            [&event.entity_sync_id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .optional()
        .map_err(LanSyncError::db)?;

    // Si no hay fila con este sync_id, pero sí hay producto con el mismo barcode
    // (catálogo importado con identidad divergente), adoptar el sync_id remoto.
    let existing = if existing.is_some() {
        existing
    } else if let Some(bc) = barcode.filter(|b| !b.is_empty()) {
        let by_bc: Option<(i64, Option<String>, i64, Option<String>)> = conn
            .query_row(
                "SELECT id, updated_at, sync_lamport, sync_origin FROM products
                 WHERE barcode = ?1 AND (sync_id IS NULL OR sync_id != ?2)
                 LIMIT 1",
                params![bc, event.entity_sync_id],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
            )
            .optional()
            .map_err(LanSyncError::db)?;
        if let Some((id, ua, lp, origin)) = by_bc {
            conn.execute(
                "UPDATE products SET sync_id = ?1 WHERE id = ?2",
                params![event.entity_sync_id, id],
            )
            .map_err(LanSyncError::db)?;
            let _ = super::outbox::append_log(
                conn,
                "in",
                Some(&event.origin_device),
                &format!(
                    "heal sync_id producto id={id} barcode={bc} → {}",
                    event.entity_sync_id
                ),
                Some(&event.event_id),
            );
            Some((id, ua, lp, origin))
        } else {
            None
        }
    } else {
        None
    };

    if let Some((id, local_ua, local_lp, local_origin)) = existing {
        if !accept_remote(
            event,
            local_lp,
            local_origin.as_deref(),
            local_ua.as_deref(),
            updated_at,
        ) {
            return Ok(());
        }
        conn.execute(
            "UPDATE products SET sku = ?1, barcode = ?2, name = ?3, description = ?4,
             category_id = ?5, supplier_id = ?6, brand_id = ?7, cost = ?8, price = ?9,
             min_stock = ?10, unit = ?11, tax_rate = ?12, active = ?13,
             updated_at = COALESCE(?14, datetime('now','localtime')),
             sync_lamport = ?15, sync_origin = ?16
             WHERE id = ?17",
            params![
                sku,
                barcode,
                name,
                description,
                category_id,
                supplier_id,
                brand_id,
                cost,
                price,
                min_stock,
                unit,
                tax_rate,
                active,
                updated_at,
                event.lamport,
                event.origin_device,
                id
            ],
        )
        .map_err(LanSyncError::db)?;
        let _ = sync_products_fts_ids(conn, &[id]);
    } else {
        conn.execute(
            &format!(
                "INSERT INTO products (sku, barcode, name, description, category_id, supplier_id, brand_id,
                 cost, price, stock, min_stock, unit, tax_rate, active, sync_id, created_at, updated_at,
                 sync_lamport, sync_origin, show_on_menu)
                 VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,0,?10,?11,?12,?13,?14,
                         COALESCE(?15, datetime('now','localtime')),
                         COALESCE(?16, datetime('now','localtime')), ?17, ?18, {})",
                crate::import_products::WEB_STORE_DEFAULT_SQL
            ),
            params![
                sku,
                barcode,
                name,
                description,
                category_id,
                supplier_id,
                brand_id,
                cost,
                price,
                min_stock,
                unit,
                tax_rate,
                active,
                event.entity_sync_id,
                created_at,
                updated_at,
                event.lamport,
                event.origin_device
            ],
        )
        .map_err(LanSyncError::db)?;
        let new_id = conn.last_insert_rowid();
        if new_id > 0 {
            let _ = sync_products_fts_ids(conn, &[new_id]);
        }
    }
    Ok(())
}

fn apply_sale(conn: &Connection, event: &SyncEvent) -> LanResult<()> {
    let p = &event.payload;
    let subtotal = f64_field(p, "subtotal", 0.0);
    let discount_pct = f64_field(p, "discount_pct", 0.0);
    let total = f64_field(p, "total", 0.0);
    let payment_method = str_field(p, "payment_method").unwrap_or("efectivo");
    let paid = p.get("paid").and_then(|v| v.as_f64());
    let change_due = p.get("change_due").and_then(|v| v.as_f64());
    let voided = i64_field(p, "voided", 0);
    let created_at = str_field(p, "created_at");
    let updated_at = payload_updated_at(p);
    let doc_number = str_field(p, "doc_number").map(|s| s.to_string());
    let device_code: Option<String> = str_field(p, "device_code")
        .map(|s| s.to_string())
        .or_else(|| {
            doc_number.as_ref().and_then(|dn| {
                dn.find("-V-").map(|idx| dn[..idx].to_string())
            })
        });
    let device_name: Option<String> = str_field(p, "device_name").map(|s| s.to_string());
    let customer_id = resolve_id_by_sync(conn, "customers", str_field(p, "customer_sync_id"))?;

    let existing: Option<i64> = conn
        .query_row(
            "SELECT id FROM sales WHERE sync_id = ?1",
            [&event.entity_sync_id],
            |r| r.get(0),
        )
        .optional()
        .map_err(LanSyncError::db)?;

    let sale_id = if let Some(id) = existing {
        conn.execute(
            "UPDATE sales SET subtotal = ?1, discount_pct = ?2, total = ?3, payment_method = ?4,
             paid = ?5, change_due = ?6, voided = ?7, customer_id = ?8,
             updated_at = COALESCE(?9, datetime('now','localtime')),
             doc_number = COALESCE(?10, doc_number),
             device_code = COALESCE(?11, device_code),
             device_name = COALESCE(?12, device_name)
             WHERE id = ?13",
            params![
                subtotal,
                discount_pct,
                total,
                payment_method,
                paid,
                change_due,
                voided,
                customer_id,
                updated_at,
                doc_number,
                device_code,
                device_name,
                id
            ],
        )
        .map_err(LanSyncError::db)?;
        id
    } else {
        conn.execute(
            "INSERT INTO sales (subtotal, discount_pct, total, payment_method, paid, change_due,
             voided, customer_id, sync_id, created_at, updated_at, doc_number, device_code, device_name)
             VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,
                     COALESCE(?10, datetime('now','localtime')),
                     COALESCE(?11, datetime('now','localtime')), ?12, ?13, ?14)",
            params![
                subtotal,
                discount_pct,
                total,
                payment_method,
                paid,
                change_due,
                voided,
                customer_id,
                event.entity_sync_id,
                created_at,
                updated_at,
                doc_number,
                device_code,
                device_name
            ],
        )
        .map_err(LanSyncError::db)?;
        conn.last_insert_rowid()
    };

    if let Some(resource_sync) = str_field(p, "resource_sync_id") {
        if has_column(conn, "sales", "resource_id") {
            if let Some(resource_id) =
                resolve_id_by_sync(conn, "workshop_resources", Some(resource_sync))?
            {
                conn.execute(
                    "UPDATE sales SET resource_id = ?1 WHERE id = ?2",
                    params![resource_id, sale_id],
                )
                .map_err(LanSyncError::db)?;
            }
        }
    }

    if has_column(conn, "sales", "installments") {
        if let Some(n) = p.get("installments").and_then(|v| v.as_i64()) {
            conn.execute(
                "UPDATE sales SET installments = ?1 WHERE id = ?2",
                params![n, sale_id],
            )
            .map_err(LanSyncError::db)?;
        } else if payment_method != "crédito" {
            conn.execute(
                "UPDATE sales SET installments = NULL WHERE id = ?1",
                [sale_id],
            )
            .map_err(LanSyncError::db)?;
        }
    }

    if has_column(conn, "sales", "note") {
        if let Some(v) = p.get("note") {
            let note = v
                .as_str()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(|s| s.to_string());
            conn.execute(
                "UPDATE sales SET note = ?1 WHERE id = ?2",
                params![note, sale_id],
            )
            .map_err(LanSyncError::db)?;
        }
    }

    if let Some(items) = p.get("items").and_then(|v| v.as_array()) {
        for item in items {
            let item_sync = str_field(item, "sync_id").unwrap_or("");
            if item_sync.is_empty() {
                continue;
            }
            let item_name = str_field(item, "name").unwrap_or("");
            let qty = f64_field(item, "qty", 0.0);
            let unit_price = f64_field(item, "unit_price", 0.0);
            let disc = f64_field(item, "discount_pct", 0.0);
            let line_total = f64_field(item, "line_total", 0.0);
            let stock_qty = item.get("stock_qty").and_then(|v| v.as_f64());
            let product_id =
                resolve_id_by_sync(conn, "products", str_field(item, "product_sync_id"))?;

            let exists: Option<i64> = conn
                .query_row(
                    "SELECT id FROM sale_items WHERE sync_id = ?1",
                    [item_sync],
                    |r| r.get(0),
                )
                .optional()
                .map_err(LanSyncError::db)?;

            let pending_qty = item.get("pending_qty").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let hold_stock_qty = item.get("hold_stock_qty").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let item_id = if let Some(iid) = exists {
                conn.execute(
                    "UPDATE sale_items SET sale_id = ?1, product_id = ?2, name = ?3, qty = ?4,
                     unit_price = ?5, discount_pct = ?6, line_total = ?7, stock_qty = ?8
                     WHERE id = ?9",
                    params![
                        sale_id,
                        product_id,
                        item_name,
                        qty,
                        unit_price,
                        disc,
                        line_total,
                        stock_qty,
                        iid
                    ],
                )
                .map_err(LanSyncError::db)?;
                iid
            } else {
                conn.execute(
                    "INSERT INTO sale_items (sale_id, product_id, name, qty, unit_price, discount_pct, line_total, stock_qty, sync_id)
                     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)",
                    params![
                        sale_id,
                        product_id,
                        item_name,
                        qty,
                        unit_price,
                        disc,
                        line_total,
                        stock_qty,
                        item_sync
                    ],
                )
                .map_err(LanSyncError::db)?;
                conn.last_insert_rowid()
            };
            if has_column(conn, "sale_items", "pending_qty") {
                conn.execute(
                    "UPDATE sale_items SET pending_qty = ?1, hold_stock_qty = ?2 WHERE id = ?3",
                    params![pending_qty, hold_stock_qty, item_id],
                )
                .map_err(LanSyncError::db)?;
            }
        }
    }

    if has_column(conn, "sales", "acopio") {
        if let Some(acopio) = p.get("acopio").and_then(|v| v.as_i64()) {
            conn.execute(
                "UPDATE sales SET acopio = ?1 WHERE id = ?2",
                params![acopio, sale_id],
            )
            .map_err(LanSyncError::db)?;
        }
    }

    if let Some(dispatches) = p.get("dispatches").and_then(|v| v.as_array()) {
        if conn.prepare("SELECT 1 FROM sale_dispatches LIMIT 0").is_ok() {
            conn.execute("DELETE FROM sale_dispatches WHERE sale_id = ?1", [sale_id])
                .map_err(LanSyncError::db)?;
            for dispatch in dispatches {
                let item_sync = str_field(dispatch, "item_sync_id").unwrap_or("");
                if item_sync.is_empty() {
                    continue;
                }
                let item_id: Option<i64> = conn
                    .query_row(
                        "SELECT id FROM sale_items WHERE sync_id = ?1",
                        [item_sync],
                        |r| r.get(0),
                    )
                    .optional()
                    .map_err(LanSyncError::db)?;
                let Some(item_id) = item_id else { continue };
                let sync_id = str_field(dispatch, "sync_id").filter(|s| !s.is_empty());
                let qty = f64_field(dispatch, "qty", 0.0);
                let stock_qty = f64_field(dispatch, "stock_qty", 0.0);
                let created_at = str_field(dispatch, "created_at").unwrap_or("");
                let user_id = dispatch.get("user_id").and_then(|v| v.as_i64());
                conn.execute(
                    "INSERT INTO sale_dispatches (sale_id, sale_item_id, qty, stock_qty, created_at, user_id, sync_id)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                    params![sale_id, item_id, qty, stock_qty, created_at, user_id, sync_id],
                )
                .map_err(LanSyncError::db)?;
            }
        }
    }

    if p.get("fiscal_doc").is_some() {
        if conn
            .prepare("SELECT fiscal_doc FROM sales LIMIT 0")
            .is_ok()
        {
            let fiscal_doc = p.get("fiscal_doc").and_then(|v| v.as_str());
            conn.execute(
                "UPDATE sales SET fiscal_doc = ?1 WHERE id = ?2",
                params![fiscal_doc, sale_id],
            )
            .map_err(LanSyncError::db)?;
        }
    }

    if let Some(checks) = p.get("checks").and_then(|v| v.as_array()) {
        if conn.prepare("SELECT 1 FROM received_checks LIMIT 0").is_ok() {
            conn.execute("DELETE FROM received_checks WHERE sale_id = ?1", [sale_id])
                .map_err(LanSyncError::db)?;
            let customer_id: Option<i64> = conn
                .query_row("SELECT customer_id FROM sales WHERE id = ?1", [sale_id], |r| r.get(0))
                .optional()
                .map_err(LanSyncError::db)?
                .flatten();
            for chk in checks {
                let amount = f64_field(chk, "amount", 0.0);
                let number = str_field(chk, "number").unwrap_or("");
                let bank = str_field(chk, "bank").unwrap_or("");
                let due = str_field(chk, "due_date").unwrap_or("");
                if amount <= 0.0 || number.is_empty() || bank.is_empty() || due.is_empty() {
                    continue;
                }
                conn.execute(
                    "INSERT INTO received_checks
                       (sale_id, customer_id, amount, number, bank, issue_date, due_date, issuer_name, issuer_cuit, status, notes, created_at, updated_at)
                     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11, datetime('now','localtime'), datetime('now','localtime'))",
                    params![
                        sale_id,
                        customer_id,
                        amount,
                        number,
                        bank,
                        str_field(chk, "issue_date"),
                        due,
                        str_field(chk, "issuer_name").unwrap_or(""),
                        str_field(chk, "issuer_cuit").unwrap_or(""),
                        str_field(chk, "status").unwrap_or("en_cartera"),
                        str_field(chk, "notes").unwrap_or(""),
                    ],
                )
                .map_err(LanSyncError::db)?;
            }
        }
    }

    if let Some(payments) = p.get("payments").and_then(|v| v.as_array()) {
        if conn.prepare("SELECT 1 FROM sale_payments LIMIT 0").is_ok() {
            conn.execute("DELETE FROM sale_payments WHERE sale_id = ?1", [sale_id])
                .map_err(LanSyncError::db)?;
            for (idx, pay) in payments.iter().enumerate() {
                let method = str_field(pay, "payment_method").unwrap_or("efectivo");
                let amount = f64_field(pay, "amount", 0.0);
                if amount <= 0.0 {
                    continue;
                }
                let installments = pay.get("installments").and_then(|v| v.as_i64());
                let sort_order = pay
                    .get("sort_order")
                    .and_then(|v| v.as_i64())
                    .unwrap_or(idx as i64);
                conn.execute(
                    "INSERT INTO sale_payments (sale_id, payment_method, amount, installments, sort_order)
                     VALUES (?1,?2,?3,?4,?5)",
                    params![sale_id, method, amount, installments, sort_order],
                )
                .map_err(LanSyncError::db)?;
                if let Some(name) = str_field(pay, "treasury_account") {
                    let row_id = conn.last_insert_rowid();
                    if has_column(conn, "sale_payments", "treasury_account_id") {
                        conn.execute(
                            "UPDATE sale_payments SET treasury_account_id = (
                               SELECT id FROM treasury_accounts
                               WHERE name = ?1 COLLATE NOCASE AND active = 1 AND kind <> 'cajon'
                               ORDER BY id LIMIT 1)
                             WHERE id = ?2",
                            params![name, row_id],
                        )
                        .map_err(LanSyncError::db)?;
                    }
                }
            }
        }
    }
    Ok(())
}

fn apply_stock_movement(conn: &Connection, event: &SyncEvent) -> LanResult<()> {
    let p = &event.payload;
    let exists: Option<i64> = conn
        .query_row(
            "SELECT id FROM stock_movements WHERE sync_id = ?1",
            [&event.entity_sync_id],
            |r| r.get(0),
        )
        .optional()
        .map_err(LanSyncError::db)?;
    if exists.is_some() {
        return Ok(());
    }

    let product_sync = str_field(p, "product_sync_id")
        .ok_or_else(|| LanSyncError::Protocol("stock_movement sin product_sync_id".into()))?;
    let product_id: Option<i64> = conn
        .query_row(
            "SELECT id FROM products WHERE sync_id = ?1",
            [product_sync],
            |r| r.get(0),
        )
        .optional()
        .map_err(LanSyncError::db)?;
    let Some(product_id) = product_id else {
        return Err(LanSyncError::Dependency(format!(
            "producto {product_sync} no existe para stock_movement"
        )));
    };

    let qty = f64_field(p, "qty", 0.0);
    let movement_type = str_field(p, "movement_type").unwrap_or("adjustment");
    let reference_type = str_field(p, "reference_type");
    let reference_id = p.get("reference_id").and_then(|v| v.as_i64());
    let device_id = str_field(p, "device_id");
    let created_at = str_field(p, "created_at");

    conn.execute(
        "INSERT INTO stock_movements (product_id, movement_type, qty, reference_type, reference_id, sync_id, device_id, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, COALESCE(?8, datetime('now','localtime')))",
        params![
            product_id,
            movement_type,
            qty,
            reference_type,
            reference_id,
            event.entity_sync_id,
            device_id,
            created_at
        ],
    )
    .map_err(LanSyncError::db)?;

    conn.execute(
        "UPDATE products SET stock = stock + ?1 WHERE id = ?2",
        params![qty, product_id],
    )
    .map_err(LanSyncError::db)?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn mem_conn() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(
            "
            CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
            INSERT INTO settings VALUES ('lan_sync_applying','0'), ('lan_sync_lamport','0'),
              ('lan_sync_catchup_lamport','0'), ('lan_sync_catchup_event_id','');
            CREATE TABLE products (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT NOT NULL, stock REAL NOT NULL DEFAULT 0,
              cost REAL DEFAULT 0, price REAL DEFAULT 0, min_stock REAL DEFAULT 0,
              unit TEXT DEFAULT 'unidad', tax_rate REAL DEFAULT 21, active INTEGER DEFAULT 1,
              sync_id TEXT, created_at TEXT, updated_at TEXT,
              sku TEXT, barcode TEXT, description TEXT, category_id INTEGER, supplier_id INTEGER,
              brand_id INTEGER,
              sync_lamport INTEGER DEFAULT 0, sync_origin TEXT, show_on_menu INTEGER NOT NULL DEFAULT 1
            );
            CREATE TABLE brands (
              id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE,
              sync_id TEXT UNIQUE, created_at TEXT
            );
            CREATE TABLE stock_movements (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              product_id INTEGER NOT NULL,
              movement_type TEXT NOT NULL,
              qty REAL NOT NULL,
              reference_type TEXT,
              reference_id INTEGER,
              sync_id TEXT,
              device_id TEXT,
              created_at TEXT
            );
            CREATE TABLE customers (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT, phone TEXT, document TEXT, email TEXT,
              credit_limit REAL DEFAULT 0, balance REAL DEFAULT 0,
              notes TEXT, active INTEGER DEFAULT 1,
              sync_id TEXT, created_at TEXT, updated_at TEXT,
              sync_lamport INTEGER DEFAULT 0, sync_origin TEXT
            );
            CREATE TABLE customer_balance_movements (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              sync_id TEXT NOT NULL UNIQUE,
              customer_id INTEGER NOT NULL,
              device_id TEXT NOT NULL,
              delta REAL NOT NULL,
              reason TEXT, reference_type TEXT, reference_id INTEGER,
              created_at TEXT
            );
            CREATE TABLE sales (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              subtotal REAL, discount_pct REAL, total REAL,
              payment_method TEXT, paid REAL, change_due REAL,
              voided INTEGER DEFAULT 0, customer_id INTEGER,
              sync_id TEXT UNIQUE, created_at TEXT, updated_at TEXT, doc_number TEXT
            );
            CREATE TABLE sale_items (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              sale_id INTEGER, product_id INTEGER, name TEXT,
              qty REAL, unit_price REAL, discount_pct REAL, line_total REAL,
              stock_qty REAL, sync_id TEXT UNIQUE
            );
            CREATE TABLE lan_sync_applied (
              event_id TEXT PRIMARY KEY,
              entity_type TEXT NOT NULL,
              applied_at TEXT DEFAULT (datetime('now'))
            );
            CREATE TABLE lan_sync_conflicts (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              event_id TEXT NOT NULL UNIQUE,
              entity_type TEXT NOT NULL,
              entity_sync_id TEXT NOT NULL,
              op TEXT NOT NULL,
              payload TEXT,
              lamport INTEGER NOT NULL,
              origin_device TEXT NOT NULL,
              created_at TEXT NOT NULL,
              reason TEXT NOT NULL,
              status TEXT NOT NULL DEFAULT 'open',
              resolved_at TEXT,
              resolution TEXT
            );
            CREATE TABLE lan_sync_pending_apply (
              event_id TEXT PRIMARY KEY,
              entity_type TEXT NOT NULL,
              entity_sync_id TEXT NOT NULL,
              op TEXT NOT NULL,
              payload TEXT,
              lamport INTEGER NOT NULL,
              origin_device TEXT NOT NULL,
              created_at TEXT NOT NULL,
              reason TEXT NOT NULL DEFAULT 'deferred',
              updated_at TEXT
            );
            ",
        )
        .unwrap();
        conn
    }

    #[test]
    fn stock_movement_adds_signed_qty() {
        let conn = mem_conn();
        conn.execute(
            "INSERT INTO products (name, stock, sync_id) VALUES ('Agua', 10, 'prod1')",
            [],
        )
        .unwrap();

        let ev = SyncEvent {
            event_id: "e1".into(),
            entity_type: "stock_movement".into(),
            entity_sync_id: "mov1".into(),
            op: "upsert".into(),
            payload: json!({
                "product_sync_id": "prod1",
                "qty": -3.0,
                "movement_type": "sale"
            }),
            lamport: 1,
            origin_device: "d1".into(),
            created_at: "2026-07-14 12:00:00".into(),
        };
        assert_eq!(apply_event(&conn, &ev).unwrap(), ApplyStatus::Applied);
        let stock: f64 = conn
            .query_row("SELECT stock FROM products WHERE sync_id='prod1'", [], |r| r.get(0))
            .unwrap();
        assert!((stock - 7.0).abs() < f64::EPSILON);
        assert_eq!(apply_event(&conn, &ev).unwrap(), ApplyStatus::AlreadyApplied);
    }

    #[test]
    fn movement_before_product_is_deferred() {
        let conn = mem_conn();
        let ev = SyncEvent {
            event_id: "e-dep".into(),
            entity_type: "stock_movement".into(),
            entity_sync_id: "mov-x".into(),
            op: "upsert".into(),
            payload: json!({"product_sync_id":"missing","qty":-1.0,"movement_type":"sale"}),
            lamport: 1,
            origin_device: "d1".into(),
            created_at: "2026-07-14 12:00:00".into(),
        };
        assert_eq!(apply_event(&conn, &ev).unwrap(), ApplyStatus::Deferred);
        let n: i64 = conn
            .query_row("SELECT COUNT(*) FROM lan_sync_applied", [], |r| r.get(0))
            .unwrap();
        assert_eq!(n, 0);
    }

    #[test]
    fn balance_movements_sum_not_lww() {
        let conn = mem_conn();
        conn.execute(
            "INSERT INTO customers (name, balance, sync_id) VALUES ('Juan', 0, 'cust1')",
            [],
        )
        .unwrap();
        for (eid, sid, delta, lp) in [
            ("e1", "m1", 1000.0, 1),
            ("e2", "m2", 500.0, 2),
        ] {
            let ev = SyncEvent {
                event_id: eid.into(),
                entity_type: "customer_balance_movement".into(),
                entity_sync_id: sid.into(),
                op: "upsert".into(),
                payload: json!({
                    "customer_sync_id": "cust1",
                    "delta": delta,
                    "device_id": "caja",
                    "reason": "fiado"
                }),
                lamport: lp,
                origin_device: "caja".into(),
                created_at: "2026-07-14 12:00:00".into(),
            };
            assert_eq!(apply_event(&conn, &ev).unwrap(), ApplyStatus::Applied);
        }
        let bal: f64 = conn
            .query_row("SELECT balance FROM customers WHERE sync_id='cust1'", [], |r| r.get(0))
            .unwrap();
        assert!((bal - 1500.0).abs() < f64::EPSILON);
    }

    #[test]
    fn product_upsert_does_not_overwrite_stock() {
        let conn = mem_conn();
        conn.execute(
            "INSERT INTO products (name, stock, price, sync_id, updated_at, sync_lamport, sync_origin)
             VALUES ('Agua', 5, 100, 'prod1', '2026-07-14 10:00:00', 1, 'd0')",
            [],
        )
        .unwrap();
        let ev = SyncEvent {
            event_id: "e2".into(),
            entity_type: "product".into(),
            entity_sync_id: "prod1".into(),
            op: "upsert".into(),
            payload: json!({
                "name": "Agua mineral",
                "price": 120.0,
                "stock": 999.0,
                "updated_at": "2026-07-14 12:00:00",
                "unit": "unidad",
                "tax_rate": 21,
                "active": 1,
                "cost": 0,
                "min_stock": 0
            }),
            lamport: 2,
            origin_device: "d1".into(),
            created_at: "2026-07-14 12:00:00".into(),
        };
        apply_event(&conn, &ev).unwrap();
        let (name, stock, price): (String, f64, f64) = conn
            .query_row(
                "SELECT name, stock, price FROM products WHERE sync_id='prod1'",
                [],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )
            .unwrap();
        assert_eq!(name, "Agua mineral");
        assert!((price - 120.0).abs() < f64::EPSILON);
        assert!((stock - 5.0).abs() < f64::EPSILON);
    }

    #[test]
    fn product_barcode_heal_adopts_remote_sync_id() {
        let conn = mem_conn();
        conn.execute(
            "INSERT INTO products (name, stock, price, barcode, sync_id, updated_at, sync_lamport, sync_origin)
             VALUES ('Coca', 3, 100, '7790001', 'caja-uuid-old', '2026-07-14 10:00:00', 1, 'caja')",
            [],
        )
        .unwrap();
        let ev = SyncEvent {
            event_id: "heal1".into(),
            entity_type: "product".into(),
            entity_sync_id: "imported-prod-42".into(),
            op: "upsert".into(),
            payload: json!({
                "name": "Coca 2L",
                "price": 150.0,
                "barcode": "7790001",
                "stock": 999.0,
                "updated_at": "2026-07-14 12:00:00",
                "unit": "unidad",
                "tax_rate": 21,
                "active": 1,
                "cost": 0,
                "min_stock": 0
            }),
            lamport: 5,
            origin_device: "hub".into(),
            created_at: "2026-07-14 12:00:00".into(),
        };
        assert_eq!(apply_event(&conn, &ev).unwrap(), ApplyStatus::Applied);
        let (sid, price, stock): (String, f64, f64) = conn
            .query_row(
                "SELECT sync_id, price, stock FROM products WHERE barcode='7790001'",
                [],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )
            .unwrap();
        assert_eq!(sid, "imported-prod-42");
        assert!((price - 150.0).abs() < f64::EPSILON);
        assert!((stock - 3.0).abs() < f64::EPSILON, "stock no debe LWW");
        let n: i64 = conn
            .query_row("SELECT COUNT(*) FROM products WHERE barcode='7790001'", [], |r| {
                r.get(0)
            })
            .unwrap();
        assert_eq!(n, 1, "no debe duplicar el producto");
    }

    #[test]
    fn sale_apply_inserts_header_and_items() {
        let conn = mem_conn();
        conn.execute(
            "INSERT INTO products (name, stock, sync_id) VALUES ('Agua', 10, 'prod1')",
            [],
        )
        .unwrap();
        let ev = SyncEvent {
            event_id: "sale-ev1".into(),
            entity_type: "sale".into(),
            entity_sync_id: "sale-1".into(),
            op: "upsert".into(),
            payload: json!({
                "sync_id": "sale-1",
                "subtotal": 100.0,
                "discount_pct": 0.0,
                "total": 100.0,
                "payment_method": "efectivo",
                "paid": 100.0,
                "change_due": 0.0,
                "voided": 0,
                "doc_number": "SRV-V-00000001",
                "items": [{
                    "sync_id": "si-1",
                    "name": "Agua",
                    "qty": 1.0,
                    "unit_price": 100.0,
                    "discount_pct": 0.0,
                    "line_total": 100.0,
                    "stock_qty": 1.0,
                    "product_sync_id": "prod1"
                }]
            }),
            lamport: 3,
            origin_device: "hub".into(),
            created_at: "2026-08-26 12:00:00".into(),
        };
        assert_eq!(apply_event(&conn, &ev).unwrap(), ApplyStatus::Applied);
        let total: f64 = conn
            .query_row("SELECT total FROM sales WHERE sync_id='sale-1'", [], |r| r.get(0))
            .unwrap();
        assert!((total - 100.0).abs() < f64::EPSILON);
        let items: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM sale_items WHERE sync_id='si-1'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(items, 1);
    }

    #[test]
    fn catalog_stock_movement_applies_with_imported_prod_sync_id() {
        let conn = mem_conn();
        conn.execute(
            "INSERT INTO products (name, stock, sync_id) VALUES ('Catálogo', 5, 'imported-prod-1')",
            [],
        )
        .unwrap();
        let ev = SyncEvent {
            event_id: "mov-ev1".into(),
            entity_type: "stock_movement".into(),
            entity_sync_id: "mov1".into(),
            op: "upsert".into(),
            payload: json!({
                "product_sync_id": "imported-prod-1",
                "qty": 3.0,
                "movement_type": "adjustment",
                "reference_type": "manual"
            }),
            lamport: 4,
            origin_device: "hub".into(),
            created_at: "2026-08-26 12:00:00".into(),
        };
        assert_eq!(apply_event(&conn, &ev).unwrap(), ApplyStatus::Applied);
        let stock: f64 = conn
            .query_row(
                "SELECT stock FROM products WHERE sync_id='imported-prod-1'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert!((stock - 8.0).abs() < f64::EPSILON);
    }
}
