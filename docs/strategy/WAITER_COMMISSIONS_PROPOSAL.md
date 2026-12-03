# Propuesta comercial y técnica — Comisiones de mozos (WalQo)

**Fecha:** 2026-11-25  
**Naturaleza:** Solo propuesta. **No implementa** reglas, migraciones ni UI.  
**No es decisión automática:** Juan debe confirmar (o rechazar) antes de cualquier código.  
**Antecedentes:** `GASTRONOMY_WAITER_COMMISSIONS.md`, código de `commissions.ts` (profesionales), POS propinas, `getSalesByWaiter`, `closeTableOrder`.

---

## 0. Hechos del producto hoy (ancla)

| Tema | Realidad en WalQo |
|---|---|
| Comisión de mozo | **No existe** |
| Ventas por mozo | Sí: `getSalesByWaiter` sobre mesas **cerradas** (`sale_id` + mozo de la orden) |
| Un mozo por mesa | Modelo actual: un `waiter_user_id` / `waiter_label` por `table_orders` |
| Cobro | Una venta POS al cobrar la mesa (cobro parcial / split: **no existen**) |
| Propina | Línea «Propina» en la venta (`product_id` null); audit `sale_tip`; en **estética** las comisiones **excluyen** propinas |
| Comisión profesionales | % sobre líneas cobradas con descuento de venta; sin propinas; sin anuladas (`voided = 0`) |
| Anulación | Venta `voided` sale de comisiones de salón |

Cualquier diseño de mozos debe **separarse** de `workshop_resources` / pantalla «Comisiones» de estética.

---

## 1. Análisis por eje (las 10 preguntas)

### 1.1 Comisión porcentual sobre ventas “atendidas”

| | |
|---|---|
| **Funcionamiento** | % sobre tickets donde el mozo figura en la mesa, aunque el cobro lo haga otro (cajero). |
| **Ventajas** | Refleja el trabajo de salón; el cajero no “roba” la comisión. |
| **Desventajas** | Si se usa “atendida” sin cobro (mesa abierta / liberada sin venta), hay comisión fantasma. |
| **Complejidad** | Baja si se amarra a **venta cerrada**; alta si se amarra a rondas/comandas. |
| **Riesgo contable** | Alto si se paga sobre no cobrado. |
| **UX dueño** | Clara si el copy dice “sobre ventas cobradas de sus mesas”. |

**Recomendación de diseño:** “atendida” = mesa con venta registrada, no comanda suelta.

### 1.2 Comisión sobre ventas efectivamente cobradas

| | |
|---|---|
| **Funcionamiento** | Solo ventas no anuladas vinculadas a `table_orders.sale_id`. |
| **Ventajas** | Alineado a caja y a comisiones de profesionales; auditable. |
| **Desventajas** | Mesa liberada sin cobro = $0 (correcto comercialmente, puede molestar al mozo). |
| **Complejidad** | Baja (reusa cierre actual). |
| **Riesgo contable** | Bajo. |
| **UX dueño** | Alta confianza: “lo que entró, se comisiona”. |

**Propuesta base:** sí — cobrado y no anulado.

### 1.3 Comisión sobre importe neto de descuentos

| | |
|---|---|
| **Funcionamiento** | Base = mercadería después de descuentos de línea y/o globales (mismo espíritu que `listCommissions`). |
| **Ventajas** | El local no paga comisión sobre plata que no cobró; coherente con estética. |
| **Desventajas** | Descuentos “de dueño” bajan la comisión del mozo (puede generar discusión laboral). |
| **Complejidad** | Media (hay que definir si el tip entra o no; ver §1.4). |
| **Riesgo contable** | Bajo si la fórmula es una y está en reportes. |
| **UX dueño** | Preferible; mostrar “base comisionable” en el detalle. |

**Propuesta base:** neto de descuentos, **sin** propina en la base del %.

### 1.4 Tratamiento de propinas

| Modalidad | Funcionamiento | Ventajas | Desventajas | Complejidad | Riesgo | UX dueño |
|---|---|---|---|---|---|---|
| **P0 — Propina fuera de comisión %** | El % no incluye tip; tip es dato aparte | Simple; igual que estética | No liquida propinas | Baja | Bajo | “La propina la manejan ustedes” |
| **P1 — Propina 100 % al mozo de la mesa** | Tip de esa venta → mozo asignado | Realista en restó chico | Injusto si hubo varios; cajero puede cargar tip a otro | Media | Medio (disputas) | Clara si hay un solo mozo |
| **P2 — Pool de propinas del turno** | Tips del turno → pozo; reparto luego | Equipos grandes | Complejo (turnos, horas) | Alta | Alto | Más “premium”, más soporte |
| **P3 — Tip al local** | Tip no va al mozo en sistema | Máxima simplicidad legal/caja | No refleja práctica del mercado | Baja | Bajo contable / alto laboral | Solo si el comercio ya lo hace así |

**Propuesta:** default **P0** + reporte de propinas por mesa/mozo (informativo). Opción configurable **P1** cuando el local active “asignar propina al mozo de la mesa”. **P2** post-MVP.

### 1.5 Cobros parciales y división de cuentas

Hoy: **no existen**. La propuesta debe anticiparlos sin implementarlos.

| Enfoque | Funcionamiento | Ventajas | Desventajas | Complejidad | Riesgo | UX |
|---|---|---|---|---|---|---|
| **Cierre total** | Comisión solo al `closeTableOrder` con venta única | Simple hoy | Incompatible con parciales futuros | Baja | Bajo hoy | OK mientras no haya split |
| **Por cobro** | Cada venta parcial genera entry proporcional | Escala a bar tipo Fudo | Idempotencia y splits más difíciles | Alta | Medio | Justo con parciales |
| **Diferido al liberar mesa** | Acumula cobros; liquida al liberar | Una liquidación por mesa | Mesa “zombie” abierta | Media | Medio | Confuso si olvidan liberar |

**Propuesta:** contrato de datos listo para **por cobro** (`sale_id` + `table_order_id`), pero comportamiento MVP = **una venta = un cierre**. Cuando existan parciales, cada `sale_id` genera su entry sin recalcular la anterior.

### 1.6 Ventas compartidas entre varios mozos

Hoy: **un mozo por orden**.

| Enfoque | Funcionamiento | Ventajas | Desventajas | Complejidad | Riesgo | UX |
|---|---|---|---|---|---|---|
| **M1 — Un mozo (status quo)** | Todo al asignado al cierre | Simple | No modela relevos | Baja | Bajo | Suficiente para bar chico |
| **M2 — % fijo entre N mozos** | Reparto igual o editable al cobro | Flexible | UI de reparto en cobro | Media | Medio (olvidos) | Dueño decide en el momento |
| **M3 — Por ítems / rondas** | Comisión por quien cargó la ronda | Muy justo | Modelo de datos nuevo | Alta | Alto | Overkill MVP |

**Propuesta:** MVP **M1**. Config futura **M2** (“reparto al cobrar”). No M3 en v1.

### 1.7 Anulaciones, devoluciones y cancelaciones

| Caso | Tratamiento propuesto |
|---|---|
| Venta anulada (`voided`) | Entry pasa a `reversed` o se excluye; comisión pendiente se anula |
| Liberar mesa sin cobro | Sin entry |
| Cancelar ítems antes de cobrar | Sin impacto (no hubo venta) |
| Devolución parcial futura | Ajuste negativo ligado a `sale_id` original (no inventar sin feature de devoluciones) |

Alineado a profesionales: **anulada = no comisiona**.

### 1.8 Liquidación y consulta de pendientes

| Pieza | Propuesta |
|---|---|
| Consulta | Pantalla «Comisiones de mozos» por rango de fechas (como estética) |
| Estados | `pending` → `paid` (liquidación) |
| Quién liquida | Rol con permiso de caja/admin |
| Período | Libre (desde–hasta); sugerir “esta semana” / “este mes” |
| Comprobante | Export CSV / impresión simple (fase 2) |

Sin liquidación automática bancaria: solo marca interna “pagado el DD/MM”.

### 1.9 Prevención de duplicados e idempotencia

| Regla | Detalle |
|---|---|
| Clave única | `(sale_id, waiter_user_id)` o `(sale_id, waiter_key)` |
| Momento de alta | Al confirmar venta que cierra (o parcial) mesa |
| Reintento / doble click | Upsert / ignore conflict |
| Recálculo | Si se edita la venta (raro): recalcular entry o bloquear edición de mesas comisionadas |
| Mozo null | Entry “Sin mozo” con comisión 0 (solo para reportes de huecos) |

### 1.10 Reportes por mozo y período

| Reporte | Contenido |
|---|---|
| Resumen | Mesas/ventas, base comisionable, comisión %, propinas (informativas o asignadas), liquidado vs pendiente |
| Detalle | Una fila por venta (fecha, mesa, total, base, comisión, tip, estado) |
| Cruce | Reusar/ amplificar `getSalesByWaiter` + entries |

Separar siempre: **ventas** vs **comisión calculada** vs **propinas**.

---

## 2. Alternativas de modalidad (paquete completo)

### Alternativa A — Solo reportes (sin comisión calculada)

- **Funcionamiento:** Mejorar UX de ventas por mozo; el dueño calcula afuera.  
- **Ventajas:** Cero riesgo; ya hay base.  
- **Desventajas:** No vende como “gestión de comisiones”.  
- **Complejidad:** Baja. **Riesgo:** Bajo. **UX:** Suficiente para muchos kioscos gastro chicos.

### Alternativa B — % sobre neto cobrado (sin propina en el %) — *recomendada como default de producto*

- **Funcionamiento:** Al cerrar mesa con venta: `base = mercadería neta (sin tip)`; `commission = base * pct`; tip reportado aparte (P0) u opcionalmente P1.  
- **Ventajas:** Coherente con estética; auditable; poca sorpresa contable.  
- **Desventajas:** No cubre pool; un solo mozo.  
- **Complejidad:** Media. **Riesgo:** Bajo–medio. **UX:** Familiar (“como las comisiones del salón”).

### Alternativa C — % + propina 100 % al mozo (P1)

- **Funcionamiento:** B + tip de esa venta al mozo.  
- **Ventajas:** Cercano a restó argentino chico.  
- **Desventajas:** Conflictos con varios mozos / tip mal cargado.  
- **Complejidad:** Media. **Riesgo:** Medio laboral. **UX:** Hay que explicar bien en UI.

### Alternativa D — Pool de propinas + % opcional

- **Funcionamiento:** Tips del turno a pozo; % aparte o no.  
- **Ventajas:** Equipos. **Desventajas:** Turnos, horas, reglas.  
- **Complejidad:** Alta. **Riesgo:** Alto. **UX:** Premium; post-MVP.

### Alternativa E — Fijo por mesa / cubierto

- **Funcionamiento:** $X por mesa cerrada o por comensal.  
- **Ventajas:** Predecible. **Desventajas:** No escala con ticket.  
- **Complejidad:** Baja. **Riesgo:** Bajo. **UX:** Útil como opción, no como default.

---

## 3. Recomendación (para que Juan confirme)

### 3.1 Modalidad predeterminada sugerida

**Alternativa B + P0**, con estos defaults:

| Parámetro | Default sugerido |
|---|---|
| Activación | Off (setting + entitlement futuro); el local la prende |
| Base | Mercadería neta de descuentos, **sin** propina |
| Momento | Solo ventas cobradas no anuladas vinculadas a mesa |
| Mozo | El de `table_orders` al cierre (M1) |
| Propina | Informativa en reportes; no suma al % (P0) |
| Liquidación | Manual por período (`pending` / `paid`) |
| Pantalla | Separada de comisiones de profesionales |
| Marketing | No prometer hasta implementado y E2E |

### 3.2 Opciones configurables (mismos locales, sin segundo producto)

| Opción | Valores | Notas |
|---|---|---|
| `% comisión` | 0–100 (por mozo o global del local) | Global primero; por mozo después |
| Incluir propina en liquidación | No (default) / Sí → 100 % al mozo (P1) | No pool en v1 |
| Base | Neto (default) / Bruto sin descuentos | Neto recomendado |
| Mínimo por mesa | Off / $ fijo (E opcional) | Combinable con % |
| Reparto multi-mozo | Off (default) / Al cobrar (M2) | Tras MVP |
| Comisión por cobro parcial | Off hasta existir parciales; luego “por sale_id” | Anticipar esquema |

### 3.3 Qué no recomendar como default

- Pool de propinas (D) en v1.  
- Comisión sobre comandas no cobradas.  
- Reutilizar `workshop_resources` / misma pantalla de estética.  
- Happy hour metido en comisiones.

### 3.4 Fases de implementación (solo si se aprueba)

1. **Fase 0:** Seguir con reportes `getSalesByWaiter` (A).  
2. **Fase 1:** Entries B+P0, UI liquidación, idempotencia, void.  
3. **Fase 2:** Opción P1 propina al mozo.  
4. **Fase 3:** Parciales/split → entry por `sale_id`.  
5. **Fase 4:** M2 reparto / P2 pool (si hay demanda).

---

## 4. Esquema de datos tentativo (diseño, sin migrar)

```
waiter_commission_settings
  - enabled, percent_global, tip_mode ('ignore'|'to_waiter'), base_mode ('net'|'gross')

waiter_commission_entries
  - id, sale_id, table_order_id, waiter_user_id, waiter_label
  - merchandise_base, tip_amount, commission_amount
  - status ('pending'|'paid'|'reversed')
  - paid_at, paid_by, created_at
  - UNIQUE(sale_id, waiter_user_id)

waiter_commission_payouts (opcional fase 2)
  - período, mozo, total, note
```

Idempotencia: unique + upsert en el mismo camino que `closeTableOrder` / `recordSale` de mesa.

---

## 5. Experiencia del dueño (copy sugerido)

- «Comisión del mozo: X % sobre lo cobrado en sus mesas (sin propina).»  
- «Las propinas se listan aparte; no entran en el porcentaje.»  
- «Si anulás la venta, esa comisión se cancela.»  
- «Liquidás cuando quieras: marcás el período como pagado.»

---

## 6. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Doble comisión por reintento de cobro | Unique `(sale_id, waiter)` |
| Confundir con comisiones de estética | UI y tablas separadas |
| Prometer Fudo-level tip pool | No en v1; documentar |
| Parciales futuros rompen el modelo | Diseñar entry por venta desde el día 1 |
| Mozo sin usuario (solo label) | Permitir label; liquidación preferente con `user_id` |

---

## 7. Checklist de decisión para Juan

- [ ] ¿Aceptás **B + P0** como default de producto?  
- [ ] ¿Querés **P1** (propina al mozo) como opción desde el día 1 o fase 2?  
- [ ] ¿% global del local o % por mozo en MVP?  
- [ ] ¿Mostrar comisiones en Completo o solo Pro / add-on? (precios: no tocar ahora)  
- [ ] ¿Bloquear marketing hasta Fase 1 + E2E?

---

## 8. Conclusión

Para WalQo gastronomía (Web), la modalidad más sana es:

**porcentaje sobre lo cobrado neto de descuentos, sin propina en el %, un mozo por mesa, liquidación manual, idempotente por venta**, con propinas visibles aparte y opción futura de asignar propina al mozo.

Eso maximiza coherencia con el núcleo actual, minimiza errores de caja y deja puerta abierta a parciales y pool sin rehacer el modelo.

**Estado:** B+P0 **aprobado e implementado en Fase 1** (ver `WAITER_COMMISSIONS_V1_IMPL.md`). Pendiente validación QA local.
