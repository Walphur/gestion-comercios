# AUDITORÍA DE LICENCIAS — WalQo

**Fecha:** 2026-12-02 · **Versión app:** 1.3.57 · **Solo documentación — cero cambios de código.**

---

## 1. Arquitectura de licencias

### Componentes

```
license-api (Cloudflare Worker + D1)
  ├── /v1/license/status   → verifica licencia por machine_id/account
  ├── /v1/trial/start      → registra inicio de trial
  ├── /v1/trial/bi-token   → token temporal para BI en trial
  ├── /admin/*             → panel admin (ADMIN_SECRET)
  └── D1: licenses, trial_events, activations, sellers

src/lib/license.ts (cliente Desktop)
  └── llama license-api; cachea en SQLite local

workers/walqo-web/src/license.ts (cliente Web DO)
  └── mismo API; DO valida por account JWT
```

### Tablas D1 relevantes (inferidas del código)

| Tabla | Propósito | Evidencia |
|---|---|---|
| `licenses` | Licencias activas (key, plan, billing, modality, etc.) | `handleAdminCreate`, `handleAdminList` |
| `trial_events` | Registros de inicio de trial | `handleTrialStart`, `trial_events` SQL |
| `activations` | Activaciones de máquina por licencia | `trials_converted` JOIN activations |
| `sellers` | Vendedores/revendedores | `handleAdminSellers` |

---

## 2. Modalidades (Desktop / Web)

| Aspecto | Implementación | Archivo |
|---|---|---|
| Tipos de modalidad | `"desktop"` \| `"web"` | `src/config/modality.ts` |
| Rubros Web-only | `gastronomia`, `gimnasio` | `WEB_ONLY_RUBROS` en modality.ts |
| Elección al registro | TrialOffer → guarda en settings `signup_modality` | `src/pages/TrialOffer.tsx` |
| Fijado en licencia | Al verificar email → `modality_source=signup` | license-api `handleAdminUpdate` |
| Admin puede cambiar modalidad | Sí, con `modality_source=admin` | `/admin/update` |
| Desktop bloquea rubros Web-only | ✅ Con mensaje claro | `webOnlyRubroMessage()` |
| Sin sync Desktop ↔ Web | ✅ Por diseño | `modality.ts` comentarios |

---

## 3. Planes y entitlements

### Planes disponibles

| Plan | Billing | Precio | PCs | Descripción |
|---|---|---|---|---|
| `free` | free | $0 | 1 | 25 productos / 50 ventas mes |
| `basic` perpetual | perpetual | $12,000 único | 1 | Hasta 1,000 productos; sin updates ni features Completo |
| `basic` monthly | monthly | $35,000/mes | 2 | WalQo Completo — features completas excepto Pro |
| `pro` monthly | monthly | $60,000/mes | 3 | WalQo Pro+ — taller, turnos, remitos, clínica, etc. |
| `trial` | trial | $0 | 1 | Pro+ completo por días de trial |

### Entitlements por plan (archivo: `src/config/planEntitlements.ts`)

| Feature | Gratis | Permanente | Estándar | Pro+ | Trial |
|---|---|---|---|---|---|
| autoUpdates | ✅ | ❌ | ✅ | ✅ | ✅ |
| mercadoPago | ❌ | ❌ | ✅ | ✅ | ✅ |
| tiendaNube | ❌ | ❌ | ✅ | ✅ | ✅ |
| invoicingArca | ❌ | ❌ | ✅ | ✅ | ✅ |
| proModules | ❌ | ❌ | ❌ | ✅ | ✅ |
| tables (mesas gastro) | ❌ (2 de prueba) | ❌ (2) | ✅ | ✅ | ✅ |
| waiterPhones | ❌ (1) | ❌ (1) | ✅ | ✅ | ✅ |
| gymMembers | ❌ (15 activos) | ❌ (15) | ✅ | ✅ | ✅ |
| phoneStore | ❌ (5 equipos) | ❌ (5) | ✅ | ✅ | ✅ |
| reportsFull | ❌ | ❌ | ✅ | ✅ | ✅ |
| suppliers | ❌ | ❌ | ✅ | ✅ | ✅ |
| treasury | ❌ | ❌ | ✅ | ✅ | ✅ |
| webStore | ❌ | ❌ | ✅ | ✅ | ✅ |
| virtualAssist (WA soporte) | ✅ | ❌ | ✅ | ✅ | ✅ |
| unlimitedStaff | ❌ (1+1) | ❌ (máx 2) | ✅ | ✅ | ✅ |

**Consistencia código/producto:** ✅ — entitlements en `planEntitlements.ts` coinciden con la descripción en `docs/precios/`.

---

## 4. Trial — arquitectura completa

### Flujo técnico

```
1. App → POST /v1/trial/start (machine_id, app_version, ip)
   ├── Anti-abuso: 20 trials/IP/día → 429 si excede
   ├── Idempotente: machine_id ya existente → {ok:true, recorded:false}
   └── Registra en D1: trial_events(id, machine_id, started_at, app_version)

2. App → GET /v1/license/status (machine_id)
   └── Retorna: is_trial=true, billing="trial", plan="trial"
       + expires_at calculado con trialExpiresAtSec()

3. App evalúa entitlements: resolvePlanEntitlements() → TRIAL = Pro+ completo

4. Al vencer: active=false (o is_expired=true) → banner en Inicio
   └── CTA: WhatsApp ventas para contratar
```

### Duración del trial

| Condición | Duración | Archivo |
|---|---|---|
| Sin promo activa | **7 días** (TRIAL_BASE_DAYS) | `src/config/trialPromo.ts` |
| Promo "Cyber" (02/11–08/11/2026) | **30 días** | TRIAL_PROMOS[0] |
| Promo "Fin de Año" (09/11/2026–01/01/2027) | **30 días** + 50% primer mes | TRIAL_PROMOS[1] |

**⚠️ Riesgo:** Al terminar la promo "Fin de Año" (01/01/2027), el trial vuelve a 7 días. Para un trial base de 30 días permanente, se necesita cambiar `TRIAL_BASE_DAYS` en 3 archivos:
- `src/config/trialPromo.ts`
- `workers/license-api/src/trialPromo.ts`
- `src-tauri/src/license.rs` (Rust)

### Admin de trials

| Endpoint | Método | Qué hace |
|---|---|---|
| `/admin/trials` | GET | Lista de trials con machine_id, started_at, expires_at, converted |
| `/admin/stats` | GET | trials_total, trials_last_7d, trials_converted, conversion_pct |

**Tracking de conversión:** un trial se cuenta como "convertido" si el `machine_id` aparece en `activations`. Esto detecta activación de licencia pero NO un pago confirmado.

---

## 5. Validación de licencia (Desktop vs Web)

### Desktop (Tauri)
- `src/lib/license.ts` → llama license-api con machine_id
- Cachea en SQLite local (`settings` table)
- Verifica cada 24h (o al iniciar)
- Rust `src-tauri/src/license.rs` → `permanent_max_products()`, duración trial

### Web (Durable Object)
- `workers/walqo-web/src/license.ts` → `licenseApi.ts` → llama license-api
- Valida por account token (JWT)
- El DO verifica en cada request sensible

---

## 6. Conversión trial → pago

### Estado actual

| Paso | Implementado | Notas |
|---|---|---|
| Aviso 7 días antes en Inicio | ✅ | Solo dueño; cajero no ve |
| Aviso al día del vencimiento | ✅ | — |
| Aviso post-vencimiento | ✅ | — |
| CTA WhatsApp desde aviso | ✅ | Número correcto |
| Oferta trimestral/anual en aviso | ✅ | Texto en banner |
| Oferta 50% primer mes (promo) | ✅ Parcial | Solo cuando hay promo activa |
| Email recordatorio | ❌ No implementado | — |
| Push notification | ❌ No implementado | — |
| Página de expiración dedicada | ❌ No encontrado | Bloqueo en-app; sin landing |
| Dashboard admin de seguimiento | ✅ Parcial | `/admin/stats` JSON; sin UI chart |

---

## 7. Riesgos detectados

| Riesgo | Severidad | Descripción | Archivo |
|---|---|---|---|
| Trial de 7 días post-promo | **Alto** | Sin promo, 7 días es muy corto para activarse; conversión caerá en enero | `trialPromo.ts` |
| machine_id manipulable | **Medio** | Anti-abuso por IP (20/día) pero un usuario técnico puede evadir con VPN; sin blacklist permanente | `license-api/index.ts:816` |
| Conversión "trial→pago" = activación, no cobro | **Medio** | La métrica de conversión no distingue entre activar licencia (juan da gratis) y cobrar | `/admin/stats` |
| Sin email de recuperación post-trial | **Alto** | Si el comercio no contrata al vencer, no hay forma de re-contactarlo desde la plataforma | — |
| TRIAL_BASE_DAYS hardcodeado en Rust | **Medio** | Cambiar requiere rebuild y release de la app Desktop | `src-tauri/src/license.rs` |
| Sin diferenciación modalidad en trial_events | **Bajo** | trial_events no guarda modalidad (desktop/web); no se sabe si el trial fue Desktop o Web | D1 schema |

---

## 8. Cambios necesarios (propuestos, no implementados)

| Cambio | Prioridad | Complejidad | Descripción |
|---|---|---|---|
| Trial base 30 días permanente | Alta | Media | Cambiar `TRIAL_BASE_DAYS=30` en 3 archivos + rebuild Rust |
| Guardar modalidad en trial_events | Media | Baja | Agregar columna `modality` a trial_events D1 |
| Guardar rubro en trial_events | Media | Baja | Agregar columna `rubro` a trial_events D1 |
| Email post-vencimiento | Alta | Alta | Requiere servicio de emails (Resend, etc.) |
| Dashboard visual de licencias | Media | Media | UI para /admin/stats; hoy es JSON crudo |
| Métricas conversión real (pago confirmado) | Media | Media | Webhook/evento al cobrar por WhatsApp |
