-- Cuenta de Tesorería a la que entró una transferencia. NULL = la cuenta asignada al medio.
ALTER TABLE sale_payments ADD COLUMN treasury_account_id INTEGER;
ALTER TABLE customer_payments ADD COLUMN treasury_account_id INTEGER;
