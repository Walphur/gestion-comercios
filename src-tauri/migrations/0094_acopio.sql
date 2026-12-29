-- Acopio: mercadería vendida que todavía no salió del local.
-- pending_qty: cantidad de la venta que falta despachar.
-- hold_stock_qty: stock que todavía no se descontó porque sigue en el local.
ALTER TABLE sale_items ADD COLUMN pending_qty REAL NOT NULL DEFAULT 0;
ALTER TABLE sale_items ADD COLUMN hold_stock_qty REAL NOT NULL DEFAULT 0;
ALTER TABLE sales ADD COLUMN acopio INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS sale_dispatches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL,
  sale_item_id INTEGER NOT NULL,
  qty REAL NOT NULL,
  stock_qty REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  user_id INTEGER,
  sync_id TEXT
);

CREATE INDEX IF NOT EXISTS idx_sale_dispatches_sale ON sale_dispatches(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_dispatches_item ON sale_dispatches(sale_item_id);
CREATE INDEX IF NOT EXISTS idx_sale_dispatches_created ON sale_dispatches(created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sale_dispatches_sync ON sale_dispatches(sync_id);

-- Lo ya vendido se considera despachado el día de la venta, para que el reporte no quede vacío.
INSERT INTO sale_dispatches (sale_id, sale_item_id, qty, stock_qty, created_at, sync_id)
SELECT si.sale_id, si.id, si.qty, COALESCE(si.stock_qty, si.qty), s.created_at, lower(hex(randomblob(16)))
FROM sale_items si
JOIN sales s ON s.id = si.sale_id
WHERE COALESCE(s.voided, 0) = 0
  AND NOT EXISTS (
    SELECT 1 FROM sale_dispatches d WHERE d.sale_item_id = si.id
  );
