-- DNI de la factura cuando el comprador no queda cargado como cliente.
ALTER TABLE sales ADD COLUMN fiscal_doc TEXT;

-- Cheques recibidos en una venta. La venta queda cobrada; el papel se sigue hasta depositarlo.
CREATE TABLE IF NOT EXISTS received_checks (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id      INTEGER REFERENCES sales(id) ON DELETE SET NULL,
    customer_id  INTEGER,
    amount       REAL NOT NULL,
    number       TEXT NOT NULL,
    bank         TEXT NOT NULL,
    issue_date   TEXT,
    due_date     TEXT NOT NULL,
    issuer_name  TEXT NOT NULL DEFAULT '',
    issuer_cuit  TEXT NOT NULL DEFAULT '',
    status       TEXT NOT NULL DEFAULT 'en_cartera',
    notes        TEXT NOT NULL DEFAULT '',
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_received_checks_due ON received_checks (status, due_date);
CREATE INDEX IF NOT EXISTS idx_received_checks_sale ON received_checks (sale_id);

DROP TRIGGER IF EXISTS trg_lan_received_checks_ai;
CREATE TRIGGER IF NOT EXISTS trg_lan_received_checks_ai
AFTER INSERT ON received_checks
WHEN COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_enabled'), '0') = '1'
  AND COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_applying'), '0') != '1'
  AND NEW.sale_id IS NOT NULL
BEGIN
  INSERT INTO lan_sync_outbox (event_id, entity_type, entity_sync_id, entity_local_id, op, origin_device, lamport)
  VALUES (
    lower(hex(randomblob(16))), 'sale',
    COALESCE((SELECT sync_id FROM sales WHERE id = NEW.sale_id), 'pending-sale-' || NEW.sale_id),
    NEW.sale_id, 'upsert',
    COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_device_id'), 'local'),
    COALESCE((SELECT MAX(lamport) FROM lan_sync_outbox), 0) + 1
  );
END;

DROP TRIGGER IF EXISTS trg_lan_received_checks_au;
CREATE TRIGGER IF NOT EXISTS trg_lan_received_checks_au
AFTER UPDATE ON received_checks
WHEN COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_enabled'), '0') = '1'
  AND COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_applying'), '0') != '1'
  AND NEW.sale_id IS NOT NULL
BEGIN
  INSERT INTO lan_sync_outbox (event_id, entity_type, entity_sync_id, entity_local_id, op, origin_device, lamport)
  VALUES (
    lower(hex(randomblob(16))), 'sale',
    COALESCE((SELECT sync_id FROM sales WHERE id = NEW.sale_id), 'pending-sale-' || NEW.sale_id),
    NEW.sale_id, 'upsert',
    COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_device_id'), 'local'),
    COALESCE((SELECT MAX(lamport) FROM lan_sync_outbox), 0) + 1
  );
END;
