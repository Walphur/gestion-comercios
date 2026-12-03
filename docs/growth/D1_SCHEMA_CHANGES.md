# Cambios de schema D1 — WalQo

**Archivo de migración:** `workers/license-api/schema-migration-v32.sql`  
**Estado:** ✅ Archivo creado — **NO aplicado en producción**

---

## Runbook de aplicación

### Pre-requisitos

1. Revisión de Juan → aprobación explícita
2. Backup de la base (snapshot D1 desde Cloudflare Dashboard)
3. Worker pausado o en versión actual (no hace falta, ALTER es no-destructivo)

### Comando de aplicación

```bash
# Desde el directorio del proyecto
npx wrangler d1 execute gestion-licenses --remote \
  --file=./workers/license-api/schema-migration-v32.sql
```

### Validación post-aplicación

```sql
-- Verificar columnas en trial_events
PRAGMA table_info(trial_events);
-- Deben aparecer: modality, rubro, acquisition_source, acquisition_medium,
--                 acquisition_campaign, acquisition_content, acquisition_term,
--                 landing_page, referrer, first_touch_at, account_id

-- Verificar tabla app_events
SELECT name FROM sqlite_master WHERE type='table' AND name='app_events';

-- Verificar columna en accounts
PRAGMA table_info(accounts);
-- Debe aparecer: attribution_json
```

### Rollback

Los ALTER TABLE en SQLite no son reversibles con un comando simple. Si hay problemas:
- Los datos existentes NO se pierden (ALTER solo agrega columnas vacías/NULL)
- Para "revertir" habría que recrear las tablas sin esas columnas (destructivo)
- En la práctica, la migración es backward-compatible y no debería necesitar rollback

---

## Cambios detallados

### `trial_events` — columnas nuevas

| Columna | Tipo | Propósito |
|---|---|---|
| `modality` | TEXT | "desktop" o "web" |
| `rubro` | TEXT | Rubro del comercio al iniciar el trial |
| `acquisition_source` | TEXT | utm_source |
| `acquisition_medium` | TEXT | utm_medium |
| `acquisition_campaign` | TEXT | utm_campaign |
| `acquisition_content` | TEXT | utm_content |
| `acquisition_term` | TEXT | utm_term |
| `landing_page` | TEXT | URL de la página de entrada |
| `referrer` | TEXT | referrer del navegador |
| `first_touch_at` | TEXT | ISO timestamp del primer contacto UTM |
| `account_id` | TEXT | ID del account vinculado |

**Índices nuevos:**
- `idx_trial_events_rubro` — para filtrar por rubro en stats
- `idx_trial_events_modality` — para filtrar por modalidad
- `idx_trial_events_acq_source` — para filtrar por fuente de adquisición

### `accounts` — columna nueva

| Columna | Tipo | Propósito |
|---|---|---|
| `attribution_json` | TEXT | JSON con first_touch + last_touch UTM del registro |

### Nueva tabla `app_events`

| Columna | Tipo | Propósito |
|---|---|---|
| `id` | TEXT PK | UUID único del evento |
| `machine_id` | TEXT | Identificador de la máquina |
| `account_id` | TEXT | Identificador del account |
| `event_name` | TEXT NOT NULL | Nombre del evento (whitelist) |
| `dedup_key` | TEXT | Clave de idempotencia |
| `modality` | TEXT | "desktop" o "web" |
| `rubro` | TEXT | Rubro del comercio |
| `app_version` | TEXT | Versión de la app |
| `properties` | TEXT | JSON de propiedades adicionales (máx 2000) |
| `created_at` | TEXT NOT NULL | ISO timestamp |

**Índice UNIQUE:**
```sql
(machine_id, event_name, dedup_key) WHERE machine_id IS NOT NULL AND dedup_key IS NOT NULL
```
Garantiza idempotencia: mismo equipo + mismo evento + misma clave → un solo registro.

---

## Historial de migraciones

| Versión | Descripción |
|---|---|
| v2–v11 | Schema inicial y primeras migraciones |
| v12 | license_payments |
| v13 | Encuesta de registro (heard_from, goal, etc.) |
| v14–v22 | Múltiples mejoras incrementales |
| v23 | max_products en licenses |
| v24–v28 | Pagos parciales, billing_anchor_day |
| v29 | billing_anchor_day en licenses |
| v30 | modality en licenses |
| v31 | preferred_modality en accounts |
| **v32** | **F1: atribución en trial_events + app_events** |
