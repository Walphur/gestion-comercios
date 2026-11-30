-- Varios medios por venta (ej. mitad efectivo + mitad tarjeta) y pago parcial a cuenta.
CREATE TABLE IF NOT EXISTS sale_payments (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id         INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    payment_method  TEXT NOT NULL,
    amount          REAL NOT NULL,
    installments    INTEGER,
    sort_order      INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_sale_payments_sale ON sale_payments(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_payments_method ON sale_payments(payment_method);

-- Ventas viejas: una sola línea con el medio y el total de la venta.
INSERT INTO sale_payments (sale_id, payment_method, amount, installments, sort_order)
SELECT s.id,
       s.payment_method,
       s.total,
       s.installments,
       0
  FROM sales s
 WHERE NOT EXISTS (SELECT 1 FROM sale_payments sp WHERE sp.sale_id = s.id);
