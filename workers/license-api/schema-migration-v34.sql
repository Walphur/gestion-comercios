-- Logo blanco opcional para la barra de comercios en walqo.pro (PNG con fondo transparente).
--   npx wrangler d1 execute gestion-licenses --remote --file=./schema-migration-v34.sql

ALTER TABLE client_reviews ADD COLUMN logo_white_r2_key TEXT;