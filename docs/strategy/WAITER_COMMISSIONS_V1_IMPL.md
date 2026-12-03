# Implementación V1 — Comisiones de mozos (B+P0)

**Fecha:** 2026-11-25  
**Aprobación:** conceptual B+P0 (`WAITER_COMMISSIONS_PROPOSAL.md`).  
**Restricciones:** sin commit/push/publish; sin P1/pool/parciales; sin tocar estética.

---

## Qué se entregó

| Pieza | Detalle |
|---|---|
| Migración local | `0080_waiter_commissions.sql` + registro en `lib.rs` + web `migrations.ts` |
| Math | `src/lib/waiterCommissionMath.ts` |
| Persistencia | `src/db/waiterCommissions.ts` |
| Enganche | `closeTableOrder` → upsert; `voidSaleWithinTransaction` → reverse |
| Entitlement | `waiterCommissions` en Completo/Pro/trial |
| UI | `/comisiones-mozos` + ítem menú (gastro + mesas) |
| Config | Switch + % 0–100 (admin) |
| Tests | `run-waiter-commission-selftest.ts` + `comisiones-mozos-v1.spec.ts` |

## Reglas V1 en código

- Base = líneas no-propina × (1 − discount_pct/100).  
- Propina = línea «Propina» informativa.  
- Off por default (`waiter_commissions_enabled=0`).  
- Unique lógica por sale+mozo; void pending→reversed; void paid→reversed audit + ajuste pending negativo.  
- Liquidar: `void_sale` o `manage_admin`; no auto-liquidar propias sin admin.

## Pruebas

| Suite | Resultado esta sesión |
|---|---|
| Self-test math | **No ejecutado** (shell EPERM) |
| Playwright gastro | **No ejecutado** (EPERM) |
| E2E escenarios 1–12 | Parcialmente cubiertos por código + self-test + smoke UI; **no validados en corrida** |

Local:
```bat
npx tsx scripts/run-waiter-commission-selftest.ts
set GESTION_E2E=1
npx playwright test tests/gastronomia/comisiones-mozos-v1.spec.ts --project=tauri-e2e
```

## Pendientes

- Correr self-test + Playwright en máquina con Tauri QA.  
- E2E profundo: cobro con mozo + anulación pre/post liquidación + doble cierre.  
- P1 / pool / multi-mozo / parciales: fuera de V1.  
- Regenerar registry con `node scripts/web/gen-web-registry.mjs` si se edita a mano (ya parcheado).

## No declarar V1 “validada en producción”

Hasta haber corrida local verde y revisión de Juan.
