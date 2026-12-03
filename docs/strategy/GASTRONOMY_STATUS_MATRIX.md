# Matriz de estado — Gastronomía (auditoría cerrada)

**Fecha de cierre:** 2026-11-25 · **G1 estabilización:** en curso (código listo; Playwright local pendiente)  
**Método:** código + migraciones + Playwright + self-tests.  
**Informe G1:** [`GASTRONOMY_G1_RUN_REPORT.md`](./GASTRONOMY_G1_RUN_REPORT.md) · Comisiones: [`GASTRONOMY_WAITER_COMMISSIONS.md`](./GASTRONOMY_WAITER_COMMISSIONS.md)  
**Restricción:** gastronomía es **Web-only** en producto; los E2E Desktop siembran el rubro vía SQL QA (`e2e_seed_gastronomia`) sin cambiar la regla comercial de `setRubro`.

### Leyenda de estado

| Código | Significado |
|---|---|
| **IP** | Implementada y probada (código + prueba automatizada o corrida verificada) |
| **IS** | Implementada pero sin pruebas suficientes |
| **PP** | Implementada parcialmente |
| **NI** | No implementada |
| **NA** | No aplica / fuera de alcance actual |
| **PD** | Requiere definición de negocio antes de implementar/probar |

---

## 1. Matriz general

| Funcionalidad | Estado real | Archivos principales | Persistencia / API | Pruebas existentes | Problemas detectados | Acción pendiente | Prioridad |
|---|---|---|---|---|---|---|---|
| Mesas y sectores (`zone`, plano) | **IS** → specs Flujo A | `Tables.tsx`, `TablesFloorPlan`, `db/tables.ts`, mig `0066`/`0076` | `dining_tables` (+ `pos_x`/`pos_y`) | `tests/gastronomia/mesa.spec.ts` (nuevo) | Sectores = filtro `zone`; no KPIs de sector | Endurecer E2E plano; reportes sector | Media |
| Comandas y estados de ítems | **IS** | `TableOrderModal`, `sendTableOrderToKitchen`, `kitchen.ts` | `table_order_items.status` (`new`/`sent`/…), `kitchen_tickets` | mesa.spec (comanda) | Sin E2E de todos los estados KDS | Ampliar asserts KDS | Media |
| Mozos y asignación | **IS** | `openTableOrder`, `updateTableOrder`, mozo portal | `waiter_user_id` / `waiter_label`; `waiter_commands` | mesa.spec (select mozo) | Portal `walqo.pro/mozo` no cubierto en Tauri E2E | E2E Web portal mozo | Alta |
| Cobro mesa → POS | **IS** | `TableOrderModal.charge` → `/pos` + `closeTableOrder` | `table_orders.sale_id`, venta normal | mesa.spec | Depende de UI POS | Mantener | Alta |
| Cobros parciales | **NI** | — | — | — | Gap vs Fudo | Definir + implementar | Alta |
| División de cuentas | **NI** | — | — | — | Gap vs Fudo | Definir + implementar | Alta |
| Propinas | **IS** | `POS.tsx` `posTip`, línea «Propina» | ítem venta / audit tip | Parcial vía POS genérico; gastro no dedicado | OK en rubro con `posTip` | Spec gastro tip opcional | Baja |
| Comisiones de mozos | **IS** (V1 código B+P0) | `waiterCommissions.ts`, `/comisiones-mozos`, mig `0080` | entries + settings | self-test + smoke E2E | Playwright no corrido (EPERM) | QA local | Alta |
| Comisiones parciales mozo | **NI** | — | — | — | Depende de cobro parcial | Tras parciales | Media |
| Productos gastronómicos | **IS** | `GastroProductForm`, `ProductForm`, kinds | `products.product_kind`, modifiers | pos-venta + seed | — | Mantener | Media |
| Recetas / insumos | **IS** | `recipes.ts`, `recipeMath.ts`, `stock.ts` | `product_recipes`, `recipe_items` | pos-venta (descuento grano) | — | E2E producción batch | Media |
| Descuento stock al vender | **IS** | `deductStockForSale` + expand on_demand | movimientos stock | pos-venta, mesa | — | Mantener | Alta |
| Costos / rentabilidad | **PP** | `recipeUnitCost`, reportes ganancia genéricos | cost en products + BOM | Sin E2E gastro costo | No P&L por plato en UI reportes | Reporte costo plato | Media |
| Delivery y retiro | **IS** | `posFulfillment`, `order_type`, portal | settings + `sales.order_type` | presets (flags); sin E2E canal | Integraciones Rappi/PY: NI | Spec canales POS | Media |
| QR de mesa | **PP** | `tableQrUrl`, menu-portal worker | D1 portal + HMAC | Sin E2E Tauri (portal cloud) | Requiere Web/worker | E2E Web | Alta |
| Impresión comandas/tickets | **IS** | `printKitchenTicketsByStation`, pre-cuenta | print bridge | mesa (envía cocina; print puede no-op) | Headless no valida papel | Smoke print opcional | Baja |
| Config cocina (estaciones) | **IS** | `KitchenStationsModal`, `kitchen.ts` | `kitchen_stations` | seed crea Cocina/Barra | — | Spec UI estaciones | Baja |
| Config mesas | **IS** | `TablesConfigModal`, `saveDiningTables` | `dining_tables` | seed 3 mesas | — | Spec alta mesas UI | Baja |
| `gastroSubtypes` + `applyGastroPreset` | **IP** (lógica) | `gastroSubtypes.ts`, `gastroPreset.ts` | settings `gastro_*` | `presets.spec.ts` | Mirror SQL en E2E alineado a TS | Mantener sync flags | Alta |
| Capas rubro → settings → entitlements | **IS** | `AppConfig`, `planEntitlements`, `modality` | settings + license | presets + billing monthly | WEB_ONLY bloquea UI Desktop | Doc comercial clara | Alta |
| `menu_schedule` | **IS** (código G1) | `menuSchedule.ts` + POS/carta/mesa/portal | `products.menu_schedule` | self-test + `menu-schedule.spec.ts` | Playwright no corrido en agente (EPERM) | Correr QA local | Alta |
| Reportes gastronómicos | **PP** | `getSalesByTable`, `ByWaiter`, `ByOrderType` | SQL reports | Sin assert numérico E2E | Sectores/SLA cocina deferred | Spec reportes | Media |
| KDS /cocina | **IS** | `Kitchen.tsx`, mig `0074`/`0075` | `kitchen_tickets*` | Sin spec dedicada | Demoras/SLA: NI | Spec estados ticket | Media |
| Happy hour / listas horario | **NI** | solo `menu_schedule` menú día | — | — | — | Tras definir schedule | Media |
| Modalidad Web-only | **IS** | `modality.ts`, onboarding | — | Indirecto (seed bypass) | E2E no prueba bloqueo UI Desktop | Spec bloqueo setRubro | Baja |

---

## 2. Cafeterías — qué ya resuelve Gastronomía vs qué falta

| Necesidad cafetería | ¿Lo cubre gastro actual? | Estado | Acción |
|---|---|---|---|
| POS rápido mostrador | Sí (`posCarta`, fulfillment) | IS | E2E Flujo B |
| Bebidas + pastelería catálogo | Sí (productos + categorías preset) | IS | Plantillas marketing |
| Tamaños / leches / adicionales | Parcial (modifiers genéricos) | PP | Plantillas, no motor nuevo |
| Combos | Sí (kits / recipes) | IS | — |
| Take away / delivery canal | Sí (fulfillment + order_type) | IS | Spec canal |
| Pedidos mesa / QR | Opcional (preset cafetería: mesas **off**) | IS/NA | Encender mesas si quieren |
| KDS barra | Sí (estaciones) | IS | — |
| Recetas / costo vaso | Sí BOM; reporte fino PP | PP | — |
| Happy hour café | No | NI | — |
| Pedidos programados | No | NI | — |
| Carta QR cliente | Portal (cloud) | PP | E2E Web |

**Conclusión cafetería:** el rubro + preset `cafeteria` alcanza un MVP de mostrador+cocina **sin** nuevas entidades. Faltan plantillas de modificadores y filtro `menu_schedule`, no un subrubro aparte.

---

## 3. Bares — qué ya resuelve vs qué falta

| Necesidad bar | ¿Lo cubre gastro actual? | Estado | Acción |
|---|---|---|---|
| Mesas + cuentas abiertas | Sí (preset `bar`) | IS | Flujo A |
| Rondas / comanda barra | Sí | IS | — |
| Mozos celular | Sí (entitlement) | IS | E2E Web |
| Traslado de mesa | Sí `moveTableOrder` | IS | Spec move |
| División / cobro parcial | No | NI | **Bloqueante vs Fudo bar** |
| Happy hour | No | NI | — |
| Propinas | Sí en POS | IS | — |
| Comisión / pool mozo | No (solo ventas por mozo) | NI | Definición |
| Barriles / por medida | Parcial (unidad/peso genérico) | PP | Evaluar |
| Recetas tragos | Sí recipes | IS | — |
| Cierre turno / caja | Sí core | IS | — |

**Conclusión bar:** operativo básico sí; **no listo para comercializar como “tipo Fudo”** hasta parciales/split (y opcionalmente happy hour + comisión mozo).

---

## 4. Cobertura E2E añadida

| Spec | Flujo | Qué valida | Qué no valida |
|---|---|---|---|
| `tests/gastronomia/mesa.spec.ts` | A | Abrir mesa, mozo, ítem, cocina, cobrar, stock, venta | QR cloud, KDS UI, print físico |
| `tests/gastronomia/pos-venta.spec.ts` | B | Venta POS + descuento + stock receta | Tip %, fulfillment channel UI |
| `tests/gastronomia/presets.spec.ts` | C | restaurante / rotisería / pizzería / no overwrite / force | UI onboarding Web-only |
| `tests/gastronomia/comisiones-mozos.spec.ts` | D | Documenta NI; sin copy falso de comisión mozo | Cálculo % (no existe) |
| `tests/gastronomia/menu-schedule.spec.ts` | E | Persistencia + bloqueo POS según horario | Correr en local |
| `tests/gastronomia/web-qr-mozo.spec.ts` | Web | Diseño; skip sin harness | `WALQO_WEB_E2E_URL` |

**Infra QA nueva (solo E2E):** `e2e_seed_gastronomia`, `e2e_apply_gastro_preset`, `e2e_get_setting`, `e2e_set_setting`, `e2e_product_stock_by_barcode`, `e2e_product_field_by_barcode`.

---

## 5. Resumen ejecutivo (post-auditoría)

### Verificadas en código (con o sin E2E nuevo)
Mesas/cuentas/comandas/KDS, cobro vía POS, propinas POS, recipes+stock on_demand, fulfillment flags, presets subtipo, reportes mesa/mozo/canal, Web-only.

### Incompletas / parciales
QR/mozo portal sin E2E Web; costos por plato; sectores ops; tip E2E gastro; Playwright G1 sin corrida verificada.

### No implementadas
Split/parciales, happy hour, comisión % mozo (solo doc), SLA cocina, sync LAN mesas (by design), apps delivery.

### Bugs corregidos (G1)
`menu_schedule` sin efecto en POS/carta/portal → ahora filtra con mensaje claro. Mirror E2E cafeteria/bar pickup-delivery desalineado → corregido.

### Pruebas pendientes
Playwright gastro + self-tests en máquina local. Harness Web QR/mozo.

### Riesgos técnicos
1. E2E Desktop ≠ surface comercial Web.  
2. Mirror SQL vs `gastroSubtypes` (mitigado con self-test matriz).  
3. Bar sin split.  
4. G1 incompleto sin evidencia de ejecución.

### ¿Lista para comercializar gastronomía?
- **Mostrador / cafetería / rotisería (Web Completo):** casi — falta **evidencia Playwright local en verde** post-G1 schedule.  
- **Bar / restó tipo Fudo:** **no** hasta split/parcial (sigue NI) + E2E Web.  
- Presets comerciales café/bar: **esperar** verde E2E + decisión comisiones si se prometen.

### ¿Avanzar a Cafeterías y Bares (desarrollo de producto)?
**Aún no** como features nuevas. Tras QA local verde: plantillas/copy de cafetería OK; bar avanzado sigue bloqueado por parciales.

---

## 6. Ejecución de pruebas (G1)

| Corrida | Resultado |
|---|---|
| Playwright `tests/gastronomia` | **Entorno:** `spawn EPERM` en agente — no es fallo funcional |
| `run-menu-schedule-selftest.ts` | Pendiente confirmar en local (código listo) |
| `run-gastro-subtype-selftest.ts` | Matriz pickup/delivery ampliada |
| Web QR/mozo | Skip hasta `WALQO_WEB_E2E_URL` |

**G1 no se declara terminada** sin Playwright satisfactorio en la máquina de desarrollo.
