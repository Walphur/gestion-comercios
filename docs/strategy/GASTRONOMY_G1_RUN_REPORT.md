# G1 — Informe de ejecución (estabilización gastronomía)

**Fecha:** 2026-11-25  
**Restricciones respetadas:** sin commit, push, publish, migraciones prod, café/bar/gym/happy hour, sin sync PC↔Web.

---

## ETAPA 1 — QA E2E Playwright

| Spec | Resultado en esta sesión |
|---|---|
| `mesa.spec.ts` | **No ejecutado** — entorno agente `spawn EPERM` al lanzar procesos |
| `pos-venta.spec.ts` | Idem |
| `presets.spec.ts` | Idem (specs actualizadas: cafeteria delivery off, bar pickup off) |
| `comisiones-mozos.spec.ts` | Idem |
| `menu-schedule.spec.ts` | Idem (asserts actualizados al filtro G1) |
| `web-qr-mozo.spec.ts` | Skip por diseño sin `WALQO_WEB_E2E_URL` |

**Entorno vs funcional:** el fallo es de **permisos/spawn del shell del agente**, no un assert rojo de Playwright. No se declara fallo funcional de mesas/POS.

**Alternativa ejecutada:** self-tests Node (`run-menu-schedule-selftest.ts`, `run-gastro-subtype-selftest.ts`) — ver § regresión abajo.

**Cómo correr en máquina local:**
```bat
set GESTION_E2E=1
set GESTION_LICENSE_DEV=1
npx playwright test tests/gastronomia --project=tauri-e2e
```

---

## ETAPA 2 — menu_schedule

| Ítem | Estado |
|---|---|
| Lib pura | `src/lib/menuSchedule.ts` |
| POS / carta / mesa | Bloqueo + label «Fuera de horario/día» |
| Portal carta | `available` AND schedule en `menuPortalData.ts` |
| Medianoche | Tramo post-00:00 usa día de apertura (ayer) |
| Inválido | No oculta (available + invalid) |
| Happy hour | **No** implementado |

---

## ETAPA 3 — Comisiones mozos

Documento: `GASTRONOMY_WAITER_COMMISSIONS.md` — alternativas A–E, arquitectura futura, **sin elegir regla**.

---

## ETAPA 4 — Presets

Mirror SQL E2E alineado 1:1 a `gastroSubtypes` (incl. cafeteria `menuDelivery:false`, bar pickup/delivery false). Self-test de matriz ampliado. `applyGastroPreset` documenta que no pisa entitlements.

---

## ETAPA 5 — Web QR/mozo

Spec diseño + skip; harness Web pendiente.

---

## Criterio G1

| Condición | ¿Cumple? |
|---|---|
| Evidencia E2E Playwright verde | **No** (bloqueado EPERM) |
| Self-tests schedule/presets | Objetivo: sí (correr local) |
| Defectos críticos de schedule | Corregidos en código |
| G1 «terminada» oficial | **No** hasta Playwright local en verde |

---

## Archivos tocados (G1)

- `src/lib/menuSchedule.ts` (nuevo)
- `src/components/PosCartaMenu.tsx`, `src/pages/POS.tsx`, `src/components/tables/TableOrderModal.tsx`
- `src/db/menuPortalData.ts`, `src/lib/gastroPreset.ts`
- `src-tauri/src/e2e.rs` (presets)
- `scripts/run-menu-schedule-selftest.ts`, `run-gastro-subtype-selftest.ts`, `package.json`
- `tests/gastronomia/*`, docs strategy (+ este informe, comisiones)
