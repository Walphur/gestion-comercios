-- El peritaje técnico (aceites, amortiguadores, croquis, etc.) vive en checklist_json.
-- Sin este campo en LAN/trigger, las otras PCs y el portal QR solo veían la orden.
DROP TRIGGER IF EXISTS trg_lan_vehicle_inspections_au;
CREATE TRIGGER IF NOT EXISTS trg_lan_vehicle_inspections_au
AFTER UPDATE OF odometer_km, fuel_level, exterior_condition, interior_condition, belongings,
  customer_reported, notes, received_by, service_order_id, vehicle_id, customer_id, checklist_json
  ON vehicle_inspections
WHEN COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_enabled'), '0') = '1'
  AND COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_applying'), '0') != '1'
BEGIN
  INSERT INTO lan_sync_outbox (event_id, entity_type, entity_sync_id, entity_local_id, op, origin_device, lamport)
  VALUES (
    lower(hex(randomblob(16))), 'vehicle_inspection',
    COALESCE(NEW.sync_id, 'pending-vi-' || NEW.id), NEW.id, 'upsert',
    COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_device_id'), 'local'),
    CAST(COALESCE((SELECT value FROM settings WHERE key = 'lan_sync_lamport'), '0') AS INTEGER) + 1
  );
  UPDATE settings SET value = CAST(CAST(COALESCE(value, '0') AS INTEGER) + 1 AS TEXT)
  WHERE key = 'lan_sync_lamport';
END;
