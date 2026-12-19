-- Reseñas de clientes WalQo (logos, testimonios y medios para walqo.pro).
-- Aplicar SOLO con autorización de Juan ANTES del deploy del worker que usa client_reviews.
--
--   npx wrangler d1 execute gestion-licenses --remote --file=./schema-migration-v33.sql

CREATE TABLE IF NOT EXISTS client_reviews (
  id TEXT PRIMARY KEY NOT NULL,
  business_name TEXT NOT NULL,
  rubro_id TEXT,
  rubro_label TEXT,
  city TEXT,
  contact_name TEXT,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  body TEXT NOT NULL,
  website_url TEXT,
  instagram_url TEXT,
  logo_r2_key TEXT,
  media_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_client_reviews_status_sort ON client_reviews(status, sort_order, created_at);