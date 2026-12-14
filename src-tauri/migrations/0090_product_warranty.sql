-- Garantía de repuestos / productos (meses). Se copia a la línea al vender o armar la OT.
ALTER TABLE products ADD COLUMN warranty_months INTEGER;
ALTER TABLE service_order_items ADD COLUMN warranty_months INTEGER;
ALTER TABLE sale_items ADD COLUMN warranty_months INTEGER;
