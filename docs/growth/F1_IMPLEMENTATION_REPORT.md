# F1 — Fundamentos de medición, atribución y trial 30 días

**Fecha de implementación:** 2026-12-02  
**Versión app:** 1.3.58 (publicada)  
**Estado:** ✅ Deployado en producción — 2026-12-03

### Deploy record

| Paso | Estado | Detalle |
|---|---|---|
| Migración D1 v32 (gestion-licenses) | ✅ Ya aplicada | Verificado con PRAGMA — todas las columnas presentes |
| license-api worker | ✅ Deployed | v4ae28cbf · https://gestion-comercios-license.walphur.workers.dev |
| walqo-web pages | ✅ Published | docs/web actualizado · commit 1e20b5b9 · Cloudflare Pages auto-build |
| walqo-web DO worker | ⏭️ No requerido | F1 no tocó src/db/ — sin cambios en RPC registry |
| Desktop release v1.3.58 | 🔄 En curso | Tag v1.3.58 en GitHub · Actions "Release Windows" in_progress |
| GA4 Measurement ID | ⚠️ PENDIENTE | Stub vacío en site.js — Juan debe proveer G-XXXXXXXXXX |

---

## Diagnóstico F1.0

### Estado al inicio de F1

| Componente | Estado | Evidencia |
|---|---|---|
| Google Ads conversion tracking | ✅ Activo | AW-773768520, `site.js` |
| GA4 (Analytics) | ❌ Ausente | Solo Ads; sin datos de comportamiento |
| UTM persistence | ⚠️ Parcial | `campaign()` lee UTM de URL pero no persiste |
| `trial_started` evento | ✅ `/v1/trial/start` | Registra machine_id + app_version solo |
| `first_sale_completed` | ❌ Sin tracking | No existe |
| `registration_completed` | ❌ Sin tracking | No existe |
| Atribución UTM → licencia | ❌ Sin flujo | UTM no llega a license-api |
| `trial_events` columnas | ⚠️ Básicas | Solo: id, machine_id, started_at, app_version |
| `app_events` tabla | ❌ No existe | — |
| `/admin/stats` segmentación | ❌ Solo totales | Sin rubro, modalidad, fuente |
| Dashboard admin | ⚠️ Sin datos F1 | Requiere extensión |
| TRIAL_BASE_DAYS | ⚠️ 7 días | Promo active hasta 31/12 da 30d, pero post-promo cae a 7 |

### Componentes reutilizados (sin cambios destructivos)
- `handleTrialStart` → extendido (backward-compatible)
- `handleAuthRegister` → extendido (campo attribution opcional)
- `handleAdminStats` → extendido (campo `growth` adicional)
- `AccountRegister.tsx` → mínimo cambio (pasa attribution)
- `POS.tsx` → hook non-blocking `maybeTrackFirstSale`

### Cambios a no hacer en F1
- ❌ No tocar sistema de licencias (precios, planes, entitlements, billing)
- ❌ No publicar GitHub Pages, no wrangler deploy, no release
- ❌ No implementar sync Desktop↔Web
- ❌ No nuevo sistema de tracking paralelo

---

## F1.1 — GA4 (sitio público)

### Estado: ✅ Preparado — **ID pendiente**

**Qué se implementó:**
- Bloque GA4 en `docs/assets/site.js` con variable `GA4_MEASUREMENT_ID` configurable
- Si el ID está vacío → el bloque no carga (sin impacto en Ads actuales)
- Eventos nuevos disparados:
  - `desktop_download_click` — clic en botón de descarga del instalador
  - `web_open_click` — clic en abrir WalQo Web (nuevo atributo `data-web-open`)
  - `pricing_view` — sección de precios vista
  - `whatsapp_click` — clic en WhatsApp comercial
  - `landing_rubro_view` — rubro seleccionado en la landing
- Google Ads no se duplica: `gtag config` de Ads y GA4 son independientes
- Función `ga4Event()` que enriquece cada evento con `page_path` y UTM params actuales

**Pendiente — acción de Juan:**
1. Crear propiedad GA4 en [analytics.google.com](https://analytics.google.com)
2. Copiar el Measurement ID (`G-XXXXXXXXXX`)
3. Reemplazar `var GA4_MEASUREMENT_ID = "";` en `docs/assets/site.js` con el ID real
4. Commit + push → Cloudflare Pages buildea solo

**Riesgo:** Bajo — el stub no afecta nada hasta que se complete el ID.

---

## F1.2 — Atribución UTM persistente

### Estado: ✅ Implementado

**Implementación:**

**En `docs/assets/site.js`:**
- First-touch: `walqo_attribution_first` → solo se escribe en el primer hit con UTM
- Last-touch: `walqo_attribution_last` → se actualiza en cada hit con UTM
- Campos: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `landing_page`, `referrer`, `touch_at`
- Solo se guarda si hay `utm_source` válido (≤100 chars) → rechaza datos inválidos
- Manejo de error: silencioso si localStorage no disponible (modo privado)

**En `src/lib/accountAuth.ts`:**
- Nueva función `readAttribution()` que lee `walqo_attribution_first` y `walqo_attribution_last`
- `registerAccount()` acepta `attribution` opcional → lo pasa a `/v1/auth/register`

**En `src/components/AccountRegister.tsx`:**
- Llama `readAttribution()` al registrar y pasa la atribución

**En `workers/license-api/src/auth.ts`:**
- `handleAuthRegister` acepta `attribution` → guarda en `accounts.attribution_json` (schema v32)
- Validación: JSON sanitizado, máx 2000 chars, nunca afecta planes ni precios

**Arquitectura de transferencia sitio → app:**

| Modalidad | Mecanismo | Estado |
|---|---|---|
| Web (walqo.pro/web) | localStorage mismo origen (walqo.pro) | ✅ Funciona directamente |
| Desktop (Tauri) | ❌ Origen diferente → no tiene acceso a walqo.pro localStorage | Limitación documentada |

**Decisión para Desktop:** No es posible sin deep link / instalador custom. Se documenta como limitación conocida. El campo `heard_from` existente captura la fuente manualmente.

**Seguridad:**
- Atribución solo analítica: nunca modifica planes, precios ni licencias
- Datos sanitizados (máx 200 chars por campo, máx 2000 total)
- Server valida; no confía en params manipulables para beneficios

---

## F1.3 — Eventos app → license-api

### Estado: ✅ Implementado

**Nuevo endpoint:** `POST /v1/events/track`
- Idempotente: `(machine_id, event_name, dedup_key)` → solo un registro (UNIQUE index)
- Si ya existe → devuelve `{ok:true, recorded:false}` silenciosamente
- Fallo de red → silencioso en app (try/catch, never throws)
- Whitelist de eventos: solo los autorizados (no acepta events arbitrarios)

**Eventos permitidos:**
- `registration_completed` — dedup `"once"` → solo la primera vez
- `trial_started` — ya existía vía `/v1/trial/start`; extendido con rubro/modality/atribución
- `rubro_selected` — disponible para uso futuro
- `business_configured` — disponible para uso futuro
- `products_created` — disponible para uso futuro
- `first_sale_completed` — dedup `"once"` → solo la primera venta real
- `whatsapp_clicked` — dedup por contexto → no implica venta
- `trial_expired` — disponible para uso futuro
- `subscription_activated` — disponible para uso futuro (≠ payment_confirmed)
- `payment_confirmed` — solo desde admin/flujo comercial real (≠ activación)

**Implementación en app:**
- `src/lib/appEvents.ts` — utility no-blocking `trackAppEvent()`
- `maybeTrackFirstSale()` — comprueba flag local SQLite `first_sale_tracked` antes de enviar → garantiza "solo una vez" incluso sin conexión a license-api
- `trackRegistrationCompleted()` — llamado en AccountRegister.tsx post-verify
- `trackWhatsappClicked()` — disponible para usar en Help.tsx / banner de vencimiento

**Hooks implementados:**
- `POS.tsx` → `maybeTrackFirstSale(rubroDef?.id)` después de `recordWithUnits` exitoso
- `AccountRegister.tsx` → `trackRegistrationCompleted(resolvedRubro)` en `handleVerify`

**Garantías:**
- `first_sale` solo venta confirmada (saleId disponible) → no desde borrador
- Fallo de red NO bloquea POS (try/catch, void)
- `whatsapp_clicked ≠ venta; subscription_activated ≠ pago; payment_confirmed` solo admin
- Sin PII: sin emails, nombres, DNIs, importes de ventas

---

## F1.4 — Trial permanente 30 días

### Estado: ✅ Implementado — Requiere rebuild Rust + release para Desktop

**Cambios realizados:**

| Archivo | Cambio | Estado |
|---|---|---|
| `src/config/trialPromo.ts` | `TRIAL_BASE_DAYS = 7 → 30` | ✅ |
| `workers/license-api/src/trialPromo.ts` | `TRIAL_BASE_DAYS = 7 → 30` | ✅ |
| `src-tauri/src/license.rs` | `TRIAL_DAYS = 7 → 30` | ✅ (requiere rebuild) |

**Análisis de impacto:**

| Escenario | Comportamiento |
|---|---|
| Trials durante Promo Fin de Año (hasta 31/12/2026) | 30 días (Math.max(30, 30) = 30 — sin cambio) |
| Trials post-promo (desde 01/01/2027) | 30 días (nuevo base, antes era 7) |
| Trials anteriores a noviembre | Expirados, sin impacto |
| Trials activos actuales (con promo) | Siguen con su `started_at` original → 30 días como antes |

**Sin reinicio de trials existentes:** `trialLengthDays(startedAtMs)` usa la fecha original → no cambia el vencimiento de trials en curso.

**NO toca:**
- ❌ Licencias pagas
- ❌ Plan Permanente
- ❌ Entitlements
- ❌ Precios

**Para Desktop:** el cambio en `license.rs` requiere rebuild de Tauri + nuevo release. La lógica es: si la app instalada no se actualiza, Rust sigue usando 7 días localmente (pero el backend ya responde 30). El campo `trial_days` en la respuesta de `/v1/trial/start` siempre retorna el valor correcto del backend.

**Promo Fin de Año:** sigue activa hasta 31/12/2026 con 50% primer mes. El base de 30d no la duplica ni la extiende. `Math.max(30, 30) = 30`.

---

## F1.5 — D1 schema

### Estado: ✅ Archivo de migración creado — **NO aplicar en producción sin autorización**

**Archivo:** `workers/license-api/schema-migration-v32.sql`

**Columnas agregadas a `trial_events`:**
- `modality` — desktop/web
- `rubro` — rubro del comercio
- `acquisition_source/medium/campaign/content/term` — UTM
- `landing_page` — URL de entrada
- `referrer` — referrer del navegador
- `first_touch_at` — timestamp del primer contacto
- `account_id` — link al account del registro

**Nueva tabla `accounts.attribution_json`:**
- JSON con first_touch + last_touch UTM

**Nueva tabla `app_events`:**
- Eventos de ciclo de vida con idempotencia por `(machine_id, event_name, dedup_key)`
- Índice UNIQUE garantiza un solo registro por evento/máquina/clave

**Procedimiento de aplicación:**
```bash
# SOLO con autorización de Juan y antes del deploy del worker
npx wrangler d1 execute gestion-licenses --remote --file=./workers/license-api/schema-migration-v32.sql
```

**Seguridad:** ALTER TABLE en SQLite es backward-safe. Las columnas nuevas devuelven NULL en rows existentes. Los INSERT no afectan filas existentes.

---

## F1.6 — /admin/stats extendido

### Estado: ✅ Implementado (en worker, requiere migración v32 para activar)

**Nuevo campo `growth` en la respuesta de `/admin/stats`:**

```json
{
  "stats": {
    "growth": {
      "trials_active": 42,
      "trials_expired": 18,
      "trials_expiring_soon": 5,
      "by_rubro": { "kiosco": 15, "peluqueria": 8, ... },
      "by_modality": { "desktop": 35, "web": 7 },
      "by_acquisition_source": { "google": 12, "instagram": 6, ... },
      "events_range": { "first_sale_completed": 8, "registration_completed": 25, ... },
      "first_sale_total": 31,
      "trials_not_converted_by_modality": { "desktop": 10, "web": 2 },
      "note": "trials_converted ≠ payment_confirmed..."
    }
  }
}
```

**Degradación graceful:** si la migración v32 no fue aplicada, `growth.note` = `"Migración v32 pendiente..."` y el dashboard lo oculta.

**Distinción activación vs pago:**
- `trials_converted` = machine_id en activations (≠ pago)
- `events_range.payment_confirmed` = solo registrado explícitamente por admin/flujo real
- Ambos están presentes y claramente etiquetados

---

## F1.7 — Dashboard admin

### Estado: ✅ Implementado en `docs/tools/licencias-admin.html`

**Panel nuevo "Crecimiento":**
- KPIs: trials activos, por vencer (<7d), primera venta completada
- Bars: por rubro, por modalidad, por fuente de adquisición
- Bars: eventos de ciclo de vida en el período
- Se oculta automáticamente si la migración v32 no fue aplicada
- Nota de distinción activación ≠ pago visible para evitar confusión

---

## Checklist de criterios de aceptación

| Criterio | Estado | Notas |
|---|---|---|
| GA4 listo (o stub + var pendiente) | ✅ Stub preparado | Falta ID de Juan |
| UTM→registro funciona (Web) | ✅ Implementado | Desktop: limitación arquitectural documentada |
| Atribución Desktop/Web verificable | ✅ Web: sí. Desktop: limitación | — |
| Eventos a license-api (idempotentes) | ✅ | /v1/events/track + tabla app_events |
| first_sale una sola vez (venta confirmada) | ✅ | Flag SQLite local + dedup_key servidor |
| trial base 30d | ✅ | Cambio en 3 archivos; Rust requiere release |
| Backend authoritative para fechas trial | ✅ | Siempre calculado server-side |
| stats activación ≠ pago | ✅ | Distinción clara en stats y dashboard |
| Admin datos reales | ✅ | Desde backend; oculto si v32 no aplicada |
| Sin regresiones Desktop/Web | ✅ | Cambios backward-compatible, non-blocking |
| Docs honestas | ✅ | Documentadas limitaciones y pendientes |

---

## Riesgos y pendientes

| Ítem | Prioridad | Acción requerida |
|---|---|---|
| GA4 Measurement ID | Alta | Juan crea propiedad GA4 y actualiza site.js |
| Migración v32 en producción | Media | Aplicar antes del próximo deploy del worker |
| Rebuild Rust para trial 30d Desktop | Alta | Incluir en próximo release (tauri build) |
| Atribución Desktop | Baja | Limitación arquitectural; documentada |
| `whatsapp_clicked` en Help.tsx | Media | Fácil de agregar con `trackWhatsappClicked()` |
| `trial_expired` / `subscription_activated` | Media | Agregar en listener de LicenseContext |

---

## NO deployado

Según la regla del proyecto:
- ✅ Código en main (commit + push realizado)
- ❌ Sin `wrangler deploy` en workers/
- ❌ Sin publish de GitHub Pages
- ❌ Sin `scripts/release.ps1`
- ❌ Sin aplicar migración v32 remota

**Próximo paso:** Juan revisa este informe → aprueba deploy → aplicar migración → wrangler deploy → incluir trial 30d en release.
