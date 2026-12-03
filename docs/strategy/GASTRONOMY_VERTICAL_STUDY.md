# Estudio vertical Gastronomía (cafeterías, bares, restó)

**Fecha:** 2026-11-25  
**Estado:** Estudio + **cierre de auditoría** (matriz + specs E2E). Sin features de café/bar nuevas ni vertical gym.  
**Matriz de estado comprobado:** [`GASTRONOMY_STATUS_MATRIX.md`](./GASTRONOMY_STATUS_MATRIX.md)  
**Referencia principal:** [Fudo — funcionalidades](https://fu.do/es-ar/funcionalidades/) y [precios AR](https://fu.do/es-ar/precios/) (relevado 2026-11-25).  
**Fuentes internas:** `src/config/rubros.ts`, `src/config/planEntitlements.ts`, `src/config/modules.ts`, `src/db/tables.ts`, `src/db/recipes.ts`, `src/db/modifiers.ts`, `src/db/kitchen.ts`, migraciones `0066`, `0074`, `0075`, `0076`, decisiones en `.walplan/state.json`.

> **Nota sobre docs pedidos:** no existen en el repo `UNIVERSAL_COMMERCE_ARCHITECTURE.md`, `FEATURE_CONFIGURATION_DESIGN.md` ni `VITRINA_MASTER_ROADMAP.md`. La auditoría se basó en código + `architecture.md` + walplan.  
> **Complemento de auditoría:** exploración de código [explore](aec61a54-3ef8-47a7-9f6f-f8ecb9d037eb) (presets gastro, capas rubro/módulos/entitlements, gaps LAN/E2E).

---

## 1. Diagnóstico actual

### 1.1 Cómo está modelado el rubro

| Pieza | Estado |
|---|---|
| Rubro `gastronomia` | Activo en `RUBROS` (`posCarta`, `posFulfillment`, `posTip`, `posKitchenTicket`) |
| Subtipos / presets | `src/config/gastroSubtypes.ts` + `src/lib/gastroPreset.ts` (`applyGastroPreset`): restaurante/bar con mesas+mozos; cafetería/rotisería/delivery con cocina y fulfillment, mesas off por defecto |
| Modalidad | **Solo WalQo Web** (`WEB_ONLY_RUBROS`); Escritorio bloquea altas/uso |
| Capas de configuración | Rubro → `feature_overrides` → módulos Pro (`modules.ts`, gastro sin módulos Pro por defecto) → settings (`tables_enabled`, `kitchen_enabled`, …) → `planEntitlements` |
| Capabilities comerciales | `tables`, `waiterPhones` en `planEntitlements` (tope de prueba en Gratis/Permanente); KDS **sin** entitlement aparte |
| Settings | `tables_enabled`, cocina/KDS vía `kitchenEnabled` en `AppConfig` |
| Menú UX | Sidebar: POS + Mesas + Cocina cuando corresponden |
| E2E gastro | **Specs añadidas** en `tests/gastronomia/` (A–E); corrida QA pendiente en entorno Tauri; portal QR/mozo Web aún sin E2E |

### 1.2 Núcleo reutilizable (comercio)

Ya existe y se reutiliza en gastronomía:

- POS, caja/arqueo, múltiples medios de pago, propina al cobrar.
- Productos, categorías, stock, combos/kits, fotos.
- Clientes, fiado/cuenta corriente.
- Proveedores, compras, gastos, tesorería, reportes (según plan).
- Tienda/carta en `walqo.pro/NombreDelLocal`, pedidos web, Mercado Pago.
- Facturación ARCA (PC; en Web sigue limitada según modality).
- Licencias Completo/Pro/Gratis/Permanente + modalidad desktop|web.

### 1.3 Específico gastronómico — inventario honesto

| Capacidad | Clasificación | Evidencia |
|---|---|---|
| Carta / catálogo por categoría | Implementada y en uso | `posCarta`, demo catalogs, tienda web |
| Tipos Mostrador / Para llevar / Delivery (manual) | Parcial | `posFulfillment`; delivery propio, **sin** PedidosYa/Rappi/Uber |
| Mesas + cuenta abierta + rondas | Implementada | `dining_tables`, `table_orders`, `table_order_items` |
| Enviar a cocina / comanda impresa | Implementada | flujo mesas + ticket cocina |
| Pre-cuenta | Implementada | mesas / mozo |
| Cambio / traslado de mesa | Implementada | `moveTableOrder` |
| QR por mesa (pedir, mozo, cuenta) | Implementada | portal + tokens HMAC |
| Mozos celular (`/mozo`) | Implementada | entitlements `waiterPhones` |
| Modificadores / guarniciones / adicionales | Implementada | `src/db/modifiers.ts`, `GastroProductForm` |
| Recetas + insumos + descuento al vender/producir | Implementada | `recipes`, `recipeMath`, `ProduceProductModal` |
| Combos / menú del día | Implementada / parcial | kits + tipos de producto gastro |
| Propina | Implementada | `posTip` |
| KDS `/cocina` (estaciones, estados, aviso listo) | Implementada FASE 1–2 | mig `0074`/`0075`; demoras finas y heat map: **no** |
| Plano / salas | Parcial | mig `0076_table_floor_plan` — verificar madurez UX |
| Varias cuentas en una mesa (por comensal) | No existe | decisión 2026-11-17: no |
| Dividir / unir cuentas | No existe | idem |
| Cobros parciales sobre mesa abierta | No existe | idem |
| Happy hour / promo por horario | No existe (G1 no lo implementa) | `menu_schedule` ahora **filtra** disponibilidad (no es descuento); happy hour sigue NI |
| Listas de precios múltiples | No existe | — |
| Mermas / desperdicios dedicados | Parcial / investigación | stock/ajustes genéricos; no flujo “merma” como Fudo |
| Comisiones de mozo / pool de propinas | Parcial | Reportes `getSalesByWaiter`; comisiones de producto son de **profesionales** (estética), no pool de propinas de mozo |
| Integración apps delivery | No existe | — |
| Múltiples cajas concurrentes (Web) | Parcial | varias cajas en diseño Web; LAN PC no sincroniza mesas/caja |
| Reportes gastro (mozo, franja, canal) | Parcial | Reports gastro flag; falta paridad Fudo |
| Offline Desktop para gastronomía | No aplica (bloqueado) | política: gastronomía = Web |

### 1.4 Conclusión del diagnóstico

WalQo **ya no parte de cero** en gastronomía: tiene un vertical usable en Web con mesas, QR, mozos, cocina, recetas y modificadores.  
**No está a la par de Fudo** en cierre de mesa avanzado (dividir/parcial), delivery apps, KDS “con demoras”, listas de precio, mermas y reportes operativos profundos.

---

## 2. Matriz Fudo ↔ WalQo

Leyenda: **OK** implementada y usable · **PAR** parcial / necesita mejoras · **NO** no existe · **INV** requiere investigación / madurez UX

| Funcionalidad | Fudo | WalQo actual | Trabajo necesario |
|---|---|---|---|
| Ventas mostrador / take away | OK | OK | Pulir UX cafetería |
| Carta QR (solo ver) | OK | OK | — |
| Pedido desde mesa por QR | OK (desde Avanzado) | OK | Confirmación staff / stock en tiempo real |
| App camareros | OK | OK (`/mozo`) | Roles PIN mozo más finos |
| Mesas + mapa salas | OK | PAR | Completar plano 0076 + salas |
| Traslado consumos | OK | OK | — |
| Ventas múltiples / por comensal | OK | NO | Modelo cuenta+comensal |
| Cierre parcial de venta | OK | NO | Cobro parcial mesa |
| Dividir / unir cuentas | (flujo típico) | NO | Diseño + TX |
| Impresión comandas / precuenta | OK | OK | Multi-impresora por estación (parcial) |
| KDS + tiempos/demoras | OK | PAR | Alertas demora, sonido, “muy demorado” |
| Aviso mozo orden lista | OK | OK | — |
| Modificadores / adicionales | OK | OK | Tamaños/leches como presets cafetería |
| Combos | OK | OK | — |
| Recetas / costo / stock insumos | OK | OK | Sub-ingredientes / fichas técnicas |
| Mermas y desperdicios | OK | PAR | Pantalla + motivo merma |
| Inventario valorizado / conteo | OK (Pro) | PAR | Conteos cíclicos gastro |
| Propinas | OK | OK | Reporte propinas por mozo/período |
| Clientes + Cta. Cte. | OK | OK | — |
| Proveedores + Cta. Cte. | OK | OK | — |
| Gastos | OK | OK | — |
| Reportes ventas/stock/compras | OK | PAR | Por mozo, franja, canal, estación |
| Delivery apps (PY/Rappi/Uber) | Módulo pago | NO | Integraciones costosas |
| Tienda online / delivery propio | OK | PAR | Pedidos web + riders manuales |
| Facturación electrónica | Módulo | PAR | ARCA fuerte en Desktop; Web limitada |
| Múltiples listas de precios | OK (Pro) | NO | Happy hour / canal |
| API general | OK (Pro) | NO | Post-MVP |
| Arqueo ciego | OK (Pro) | NO | Opcional |
| Mapa de calor mesas | OK | NO | Analytics |

---

## 3. Cafeterías vs bares — foco de producto

### 3.1 Cafeterías (prioridad de UX)

Diferenciadores de producto (no de motor):

- Tamaños (corto/alto/venti) y leches alternativas → **modificadores tipados** o plantillas.
- Combos desayuno / promo mañana → combos + (futuro) promo horaria.
- Mostrador rápido + take away > mesa; KDS de barra.
- Pedidos programados → **NO** hoy; etapa 2.

### 3.2 Bares / cervecerías

- Mesas + cuentas abiertas (ya).
- División de cuenta y cobro parcial (**gap crítico vs Fudo**).
- Barriles / porción / medida → unidades + recetas; control barril = INV.
- Happy hour → listas de precio / reglas horarias (**gap**).
- Reportes por mozo y franja (**parcial**).

---

## 4. Arquitectura propuesta (sin implementar)

### 4.1 Principios

1. **No duplicar** mesas/KDS/recetas: extender lo existente.
2. Respetar **modalidad Web** para gastronomía (sin sync PC↔DO).
3. Nuevas capabilities solo si cambian plan o tope: p.ej. `tableSplitPay`, `priceLists`, `deliveryApps` (futuro).
4. **Reusar presets existentes** (`gastroSubtypes` / `applyGastroPreset`) antes de inventar nuevos rubros; extender plantillas de modificadores (tamaños/leches) sobre ese esquema.

### 4.2 Extensiones de entidades (propuesta)

| Entidad / cambio | Para qué |
|---|---|
| `table_order_splits` / líneas asignadas a “parte” | Dividir cuenta |
| `table_order_payments` parciales | Cobro parcial sin cerrar |
| `price_lists` + `product_prices` + reglas horarias | Happy hour / canal |
| `waste_events` (product_id, qty, reason, user) | Mermas |
| `kitchen_tickets.sla_*` | Demoras KDS |
| Integraciones delivery (cola + mapping) | PedidosYa/Rappi — fase tardía |

### 4.3 Diferenciación vs Fudo (oportunidad)

- **Precio:** Completo ~$35.000 vs Fudo Inicial+Mesas+Factura ≈ $45.900+ (precios Fudo finales publicados; pueden cambiar).
- **Suite multi-rubro:** mismo dueño con kiosco/taller/peluquería en la familia WalQo.
- **Offline no es ventaja aquí** (gastro = Web); la ventaja es **nube compartida entre cajas/mozos** en el DO.
- **No competir** en delivery apps ni recepcionista IA en el corto plazo.

---

## 5. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Paridad incompleta vs Fudo en salón | Comercial | Priorizar split/parcial antes de marketing “como Fudo” |
| Complejidad TX al dividir cuentas | Técnico | Diseño append-only + pruebas E2E fuertes |
| Integraciones delivery | Costo/ops | Dejar fuera del MVP competitivo |
| Expectativa Desktop offline en restó | Producto | Copy claro: gastronomía = Web |
| ARCA en Web | Compliance | Roadmap facturación Web o “factura en PC” explícito |

---

## 6. Estimaciones de orden de magnitud (solo planificación)

| Paquete | Complejidad | Tiempo orientativo* |
|---|---|---|
| Split + cobro parcial + unir | Alta | 3–5 semanas |
| KDS demoras + sonido + métricas | Media | 1–2 semanas |
| Happy hour / listas precio | Media-Alta | 2–4 semanas |
| Mermas + reportes mozo/franja | Media | 2–3 semanas |
| Delivery apps | Muy alta | 2–4+ meses / partner |
| Presets café/bar + UX | Baja-Media | 1–2 semanas |

\*Equipo pequeño (1–2 devs), sin contar release marketing. No es compromiso de entrega.

---

## 7. Respuesta directa (gastronomía)

**¿Qué tan preparado está WalQo para competir con una propuesta tipo Fudo?**  
Base operativa **media-alta** en Web (mesas, QR, mozos, KDS, recetas). Competitivo para cafetería/bar chico–mediano si se cierran gaps de **cobro de mesa** y reportes. **No** listo para desplazar a Fudo en cadenas con delivery apps y Pro analytics.

**¿Qué falta para cafeterías y bares?**  
Cafetería: plantillas de modificadores + mostrador ultra-rápido + barra KDS.  
Bar: dividir/parcial, happy hour, reportes por mozo/franja, mermas.

---

## 8. Autorización

Ninguna de estas extensiones debe implementarse hasta OK explícito de Juan.
