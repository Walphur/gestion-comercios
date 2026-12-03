# Comisiones de mozos — auditoría y alternativas (G1)

**Fecha:** 2026-11-25  
**Estado:** B+P0 aprobado. **Fase 1 implementada** (código local; sin publish).  
**Propuesta:** [`WAITER_COMMISSIONS_PROPOSAL.md`](./WAITER_COMMISSIONS_PROPOSAL.md) · **Impl:** [`WAITER_COMMISSIONS_V1_IMPL.md`](./WAITER_COMMISSIONS_V1_IMPL.md).

---

## 1. Qué existe hoy (código)

| Pieza | Rol real |
|---|---|
| `table_orders.waiter_user_id` / `waiter_label` | Asignación operativa del mozo a la mesa |
| `getSalesByWaiter` (`src/db/reports.ts`) | **Ventas cerradas** agrupadas por mozo (importe total de la venta). No calcula % |
| Propina en POS (`posTip`) | Línea «Propina» en la venta; audit; **excluida de comisiones de profesionales** |
| `src/db/commissions.ts` + `Commissions.tsx` | Comisiones de **profesionales** (`workshop_resources`: estética/peluquería), % servicio + % producto |
| Cobro parcial / split de mesa | **No implementado** |

Conclusión: **no hay comisión de mozo** como producto. Hay métrica de ventas por mozo.

---

## 2. Preguntas abiertas (requieren decisión comercial)

1. ¿Comisión **fija por cubierto/mesa** o **porcentaje**?
2. ¿Base: subtotal mercadería, total con descuentos, total con propina, o solo ítems enviados a cocina?
3. ¿La propina es del mozo (100 %), pool, o del local?
4. Con cobros parciales futuros: ¿comisión al cobro parcial o al cierre de mesa?
5. ¿Liquidación semanal/mensual? ¿Quién marca “pagado”?
6. ¿Un usuario puede ser mozo y cajero a la vez (doble rol)?

---

## 3. Alternativas (sin elegir)

### A — Solo reporte de ventas por mozo (status quo + UX)
- **Pros:** Cero riesgo contable; ya hay SQL.  
- **Contras:** No liquidación automática.  
- **Uso:** Locales que pagan a mano.

### B — % sobre mercadería de mesas cerradas (sin propina)
- Base: `sale.total` menos líneas tip / o subtotal ítems mesa.  
- Un registro por `sale_id` + `waiter_key` → idempotencia.  
- **Pros:** Simple; alineado a estética.  
- **Contras:** No modela pool de propinas; conflictivo con descuentos agresivos.

### C — % + propina asignada al mozo de la mesa
- Propina de la venta → mozo asignado al cierre.  
- **Pros:** Cercano a bar/restó.  
- **Contras:** Varios mozos en la misma mesa; propina compartida sin regla.

### D — Pool de propinas + % opcional
- Propinas del turno a un pozo; reparto por horas o mesas.  
- **Pros:** Realista en equipos.  
- **Contras:** Complejidad alta; turnos/caja.

### E — Fijo por mesa cerrada / por cubierto
- **Pros:** Predecible.  
- **Contras:** No escala con ticket alto.

---

## 4. Arquitectura propuesta (sin activar)

Preparar el terreno **sin romper** comisiones de profesionales:

1. **No reutilizar** `workshop_resources.commission_*` para mozos (dominios distintos).  
2. Nueva capability opcional futura: `waiterCommissions` (entitlement + setting), default off.  
3. Tablas tentativas (solo diseño; **no migrar ahora**):
   - `waiter_commission_rules` (tipo A–E, %, base)
   - `waiter_commission_entries` (`sale_id`, `waiter_user_id`, `base_amount`, `commission`, `tip_share`, `unique(sale_id, waiter_user_id)`)
4. Idempotencia: unique por venta+mozo al `closeTableOrder` / `recordSale` con mesa.  
5. Propinas: campo explícito `tip_amount` en entry (0 si regla no las incluye).  
6. Parciales: cuando existan, generar entry por cobro parcial **o** diferir al cierre (decisión).  
7. UI: pantalla separada «Comisiones de mozos» ≠ «Comisiones» de salón.

---

## 5. Relación con G1 / G2

| Ítem | Fase |
|---|---|
| Documentar alternativas (este archivo) | G1 ✓ |
| Elegir regla A–E | Decisión Juan |
| Migraciones + cálculo | Post-decisión (no G1) |
| E2E cálculo / no duplicar | Tras implementación |
| Cobros parciales | G1 producto bar (roadmap), bloqueante para C/D finos |

---

## 6. Recomendación de producto (no es decisión final)

Mantener **A** en producción hasta que haya regla clara; no prometer “comisiones de mozos” en marketing. Si se avanza, **B** es el menor riesgo técnico y reutiliza el patrón mental de Completo/Pro.
