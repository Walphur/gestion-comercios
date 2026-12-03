-- F1.5: Columnas de rubro, modalidad y atribución en trial_events + tabla app_events + atribución en accounts.
-- Procedimiento: aplicar SOLO con autorización de Juan ANTES del deploy del worker v32.
-- Ver docs/growth/D1_SCHEMA_CHANGES.md para el runbook completo.
--
-- Instrucción de aplicación (producción):
--   npx wrangler d1 execute gestion-licenses --remote --file=./schema-migration-v32.sql
--
-- SEGURO si ya existe: cada ALTER falla silenciosamente en SQLite si la columna ya existe (usar "try ADD" approach).
-- Los INSERT/CREATE no afectan filas existentes; solo suman estructura.

-- 1. Ampliar trial_events con datos de rubro, modalidad y adquisición
ALTER TABLE trial_events ADD COLUMN modality TEXT;
ALTER TABLE trial_events ADD COLUMN rubro TEXT;
ALTER TABLE trial_events ADD COLUMN acquisition_source TEXT;
ALTER TABLE trial_events ADD COLUMN acquisition_medium TEXT;
ALTER TABLE trial_events ADD COLUMN acquisition_campaign TEXT;
ALTER TABLE trial_events ADD COLUMN acquisition_content TEXT;
ALTER TABLE trial_events ADD COLUMN acquisition_term TEXT;
ALTER TABLE trial_events ADD COLUMN landing_page TEXT;
ALTER TABLE trial_events ADD COLUMN referrer TEXT;
ALTER TABLE trial_events ADD COLUMN first_touch_at TEXT;
ALTER TABLE trial_events ADD COLUMN account_id TEXT;

-- Índices para segmentación en /admin/stats
CREATE INDEX IF NOT EXISTS idx_trial_events_rubro ON trial_events(rubro);
CREATE INDEX IF NOT EXISTS idx_trial_events_modality ON trial_events(modality);
CREATE INDEX IF NOT EXISTS idx_trial_events_acq_source ON trial_events(acquisition_source);

-- 2. Atribución de adquisición en accounts (primer contacto UTM del registro)
ALTER TABLE accounts ADD COLUMN attribution_json TEXT; -- JSON: {first_touch:{utm_*,landing_page,...}, last_touch:{...}}

-- 3. Tabla de eventos del ciclo de vida de la app (idempotente por machine_id + event_name + dedup_key)
CREATE TABLE IF NOT EXISTS app_events (
  id TEXT PRIMARY KEY NOT NULL,
  machine_id TEXT,
  account_id TEXT,
  event_name TEXT NOT NULL,
  -- dedup_key: clave para idempotencia (ej: sale_id para first_sale_completed, "once" para registration_completed)
  dedup_key TEXT,
  modality TEXT,
  rubro TEXT,
  app_version TEXT,
  -- JSON: datos adicionales sin PII (plan, days_left, source, etc.)
  properties TEXT,
  created_at TEXT NOT NULL
);

-- Índice único para idempotencia: mismo equipo + mismo evento + misma clave de dedup → un solo registro
CREATE UNIQUE INDEX IF NOT EXISTS idx_app_events_dedup ON app_events(machine_id, event_name, dedup_key)
  WHERE machine_id IS NOT NULL AND dedup_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_app_events_event_name ON app_events(event_name, created_at);
CREATE INDEX IF NOT EXISTS idx_app_events_machine ON app_events(machine_id, created_at);
CREATE INDEX IF NOT EXISTS idx_app_events_account ON app_events(account_id, created_at);
