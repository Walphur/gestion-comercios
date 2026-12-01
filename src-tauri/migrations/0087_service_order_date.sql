-- Fecha del trabajo (día en que se hace / se registra la orden). Editable; si no se carga, al guardar queda hoy.
ALTER TABLE service_orders ADD COLUMN service_date TEXT;

UPDATE service_orders
SET service_date = date(created_at)
WHERE service_date IS NULL OR TRIM(service_date) = '';

CREATE INDEX IF NOT EXISTS idx_service_orders_service_date ON service_orders(service_date);

-- LAN: incluir service_date en el trigger de UPDATE
DROP TRIGGER IF EXISTS trg_lan_service_orders_au;
CREATE TRIGGER IF NOT EXISTS trg_lan_service_orders_au
AFTER UPDATE OF title, subject_notes, status, subtotal, discount_pct, total, notes,
  stock_applied, customer_id, vehicle_id, appointment_id, quote_id, odometer_km, service_date
  ON service_orders
WHEN COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_enabled'), '0') = '1'
  AND COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_applying'), '0') != '1'
BEGIN
  INSERT INTO lan_sync_outbox (event_id, entity_type, entity_sync_id, entity_local_id, op, origin_device, lamport)
  VALUES (
    lower(hex(randomblob(16))), 'service_order',
    COALESCE(NEW.sync_id, 'pending-so-' || NEW.id), NEW.id, 'upsert',
    COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_device_id'), 'local'),
    CAST(COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_lamport'), '0') AS INTEGER) + 1
  );
  UPDATE settings SET value = CAST(CAST(COALESCE(value, '0') AS INTEGER) + 1 AS TEXT)
  WHERE key = 'lan_sync_lamport';
END;
