# MATRIZ RUBROS × FEATURES × ESTADO — WalQo

**Fecha:** 2026-12-02 · **Versión:** 1.3.57 · **Fuente:** `src/config/rubros.ts`, `src/config/planEntitlements.ts`, `docs/strategy/GASTRONOMY_STATUS_MATRIX.md`

## Leyenda

| Símbolo | Significado |
|---|---|
| ✅ | Implementado y verificado |
| ⚠️ | Parcial / implementado sin QA completo |
| ❌ | No implementado |
| 🔒 | Requiere plan pago |
| 🌐 | Solo Web |
| 🖥️ | Solo Desktop |

---

## 1. Rubros — resumen

| Rubro | ID | Grupo | Plan sugerido | Desktop | Web | Variantes | Tienda web |
|---|---|---|---|---|---|---|---|
| General | `general` | comercio | basico | ✅ | ✅ | ❌ | ✅ |
| Kiosco/Almacén | `kiosco` | comercio | basico | ✅ | ✅ | ❌ | ✅ |
| Supermercado | `supermercado` | comercio | **pro** | ✅ | ✅ | ❌ | ✅ |
| Farmacia | `farmacia` | comercio | basico | ✅ | ✅ | ❌ | ✅ |
| Ropa/Indumentaria | `ropa` | comercio | basico | ✅ | ✅ | ✅ Talle/Color | ✅ |
| Ferretería | `ferreteria` | comercio | basico | ✅ | ✅ | ❌ | ✅ |
| Petshop | `petshop` | comercio | basico | ✅ | ✅ | ❌ | ✅ |
| Panadería | `panaderia` | comercio | basico | ✅ | ✅ | ❌ | ✅ |
| Gastronomía | `gastronomia` | comercio | basico | ❌ 🌐 | ✅ 🌐 | ❌ | Carta ✅ |
| Verdulería | `verduleria` | comercio | basico | ✅ | ✅ | ❌ | ✅ |
| Librería | `libreria` | comercio | basico | ✅ | ✅ | ❌ | ✅ |
| Electrónica | `electronica` | comercio | basico | ✅ | ✅ | ✅ Color/Cap | ✅ |
| Taller | `taller` | servicios | **pro** | ✅ | ✅ | ❌ | ❌ |
| Estética/Peluquería | `estetica` | servicios | pro | ✅ | ✅ | ❌ | ❌ |
| Clínica | `clinica` | servicios | **pro** | ✅ | ✅ | ❌ | ❌ |
| Gimnasio | `gimnasio` | servicios | basico | ❌ 🌐 | ✅ 🌐 | ❌ | Opcional |

---

## 2. Features por rubro (detalle)

### 2.1 Comercio general / Kiosco / Supermercado

| Feature | General | Kiosco | Super | Evidencia |
|---|---|---|---|---|
| POS con código de barras | ✅ | ✅ | ✅ | `rubros.ts` fields.barcode |
| Venta por peso/kg | ✅ | ✅ | ✅ | `posBulkWeight=true` |
| PLU/balanza | ❌ | ✅ | ✅ | `fields.scalePlu` |
| Vencimientos | ✅ | ✅ | ✅ | `fields.expiry` |
| Lotes | ❌ | ❌ | ❌ | Solo farmacia |
| Tienda web | ✅ | ✅ | ✅ | `rubroHasWebStore()` |
| Variantes | ❌ | ❌ | ❌ | — |
| Categorías | ✅ | ✅ | ✅ | — |
| Multi-PC | — | — | 3 PCs (Pro) | — |

### 2.2 Farmacia

| Feature | Estado | Evidencia |
|---|---|---|
| POS + código de barras | ✅ | rubros.ts |
| Lotes y trazabilidad | ✅ | `fields.batches=true` |
| Vencimientos por lote | ✅ | `fields.expiry=true` |
| ANMAT / trazabilidad oficial | ❌ | No encontrado |
| Recetas médicas | ❌ | No encontrado |
| Tienda web | ✅ | rubroHasWebStore |

**Pendiente:** Farmacia es uno de los rubros con más regulación en Argentina. ANMAT y recetas son gaps importantes si se quiere apuntar a ese segmento en serio.

### 2.3 Ropa / Indumentaria

| Feature | Estado | Evidencia |
|---|---|---|
| Variantes Talle × Color | ✅ | `variantAttributes: ["Talle", "Color"]` |
| Stock por variante | ✅ | `fields.variants=true` |
| Tienda web con variantes | ✅ | webStore con multiPhotos 🔒 |
| 4 fotos/producto | 🔒 Completo+ | `multiPhotos` entitlement |
| Importación Excel variantes | ✅ Parcial | export Excel; import verifica tope de rubros.ts |

### 2.4 Electrónica / Celulares

| Feature | Estado | Evidencia |
|---|---|---|
| Gestión IMEI | ✅ | `PhoneStore.tsx` |
| Garantía al vender | ✅ | — |
| Búsqueda por IMEI | ✅ | — |
| Precios en USD (dólar auto/fijo) | ✅ | — |
| Toma de usados | ✅ | — |
| Servicio técnico | ✅ | — |
| 4 fotos | 🔒 Completo+ | multiPhotos |
| Prueba 5 equipos en Gratis/Permanente | ✅ | `FREE_MAX_PHONE_UNITS=5` |
| Variantes Color/Capacidad | ✅ | variantAttributes |
| Tienda web con fichas | ✅ 🔒 | rubroHasWebStore |

### 2.5 Taller / Mecánico

| Feature | Estado | Evidencia |
|---|---|---|
| POS repuestos | ✅ | — |
| Presupuestos y remitos | 🔒 Pro | `proModules` entitlement |
| Órdenes de servicio | 🔒 Pro | `ServiceOrders.tsx` |
| Vehículo / patente en cliente | ✅ | modality.ts decision |
| Portal taller público | ✅ | `docs/taller/index.html` |
| Tienda web | ❌ | `rubroHasWebStore` excluye taller |
| Facturas ARCA | 🔒 Estándar+ | invoicingArca |

### 2.6 Estética / Peluquería / Barbería

| Feature | Estado | Evidencia |
|---|---|---|
| Turnos | ✅ | `Appointments.tsx` |
| Comisiones por profesional | ✅ | `Commissions.tsx` |
| Cobro desde turno | ✅ | — |
| Servicios con duración | ✅ | — |
| Hasta 2 profesionales en Estándar | ✅ | `isSalonRubro()` + licencia Pro disfrazada |
| >2 profesionales → Pro | ✅ | pricing.ts decision |
| POS con "quién atendió" | ✅ | `posProfessional=true` |
| Reserva pública turnos | ✅ | `catalogo-movil` worker |
| Tienda web | ❌ | `rubroHasWebStore` excluye estetica |
| App celular catálogo | ❌ | excluida de web store |
| Turnero `walqo.pro/NombreDelLocal` | ✅ | modality.ts WALQO_WEB_URL |

**Plan real:** "WalQo Completo" para estética hasta 2 profesionales = license Pro mensual a precio Estándar ($35,000). Aclarar en materiales de marketing.

### 2.7 Clínica / Consultorio

| Feature | Estado | Evidencia |
|---|---|---|
| Pacientes + obras sociales | ✅ | — |
| Turnos por profesional/servicio | ✅ | `ProfessionalAgenda.tsx` |
| Inicio llamar al paciente | ✅ | — |
| Ficha dental (odontograma) | ✅ | — |
| Nota interna de atención | ✅ | — |
| Múltiples profesionales por servicio | ✅ | — |
| Historia clínica oficial / receta electrónica | ❌ | Explícitamente fuera de scope |
| Liquidación obras sociales | ❌ | — |
| Tienda web | ❌ | `rubroHasWebStore` excluye clinica |

### 2.8 Panadería / Confitería

| Feature | Estado | Evidencia |
|---|---|---|
| POS rápido (venta por unidad/kg) | ✅ | posBulkWeight |
| PLU balanza | ✅ | scalePlu |
| Vencimientos | ✅ | expiry |
| Tienda web | ✅ | rubroHasWebStore |
| Recetas (insumos) | ⚠️ | Recipes implementadas; no verificado para panadería |

---

## 3. Gastronomía — auditoría punto a punto

**Modalidad:** Solo Web (`WEB_ONLY_RUBROS = ["gastronomia"]`). En Desktop: bloqueado con mensaje.

**Fuente:** `docs/strategy/GASTRONOMY_STATUS_MATRIX.md` (cerrada 2026-11-25)

### 3.1 Subtipos / presets

| Subtipo | Estado | Evidencia |
|---|---|---|
| Restaurante | ✅ | `gastroSubtypes.ts`, `presets.spec.ts` |
| Rotisería | ✅ | — |
| Pizzería | ✅ | — |
| Cafetería | ✅ (preset) | — |
| Bar | ✅ (preset) | — |

### 3.2 Mesas y comandas

| Feature | Estado | Evidencia |
|---|---|---|
| Mesas y sectores (plano) | ⚠️ IS | `Tables.tsx`, mig 0066/0076 |
| Cuentas abiertas por mesa | ✅ | `table_orders` |
| Comanda por ronda | ✅ | `table_order_items` |
| Pre-cuenta | ✅ | `TableOrderModal` |
| Cambio de mesa | ✅ | `moveTableOrder` |
| Cobro por caja (POS) | ✅ | → `/pos` |
| Límite prueba: 2 mesas (Gratis/Permanente) | ✅ | `FREE_MAX_TABLES=2` |
| Sin límite (Completo+) | ✅ | `tables` entitlement |
| **Cobros parciales (ítems individuales)** | ❌ NI | Gap crítico |
| **División de cuentas** | ❌ NI | Gap crítico |

### 3.3 Mozos

| Feature | Estado | Evidencia |
|---|---|---|
| Mozo desde celular (`walqo.pro/mozo`) | ⚠️ IS | `MenuPortal`, `waiter_commands` |
| Asignación de mozo a mesa | ✅ | `waiter_user_id` |
| Comanda directa a cocina desde celular | ✅ | — |
| Estado de comanda en celular | ✅ | — |
| Pre-cuenta desde celular | ✅ | — |
| Límite prueba: 1 mozo (Gratis/Permanente) | ✅ | `FREE_MAX_WAITER_PHONES=1` |
| **Comisiones de mozos** | ⚠️ IS (V1) | `waiterCommissions.ts`, mig 0080 |
| **E2E mozos Web** | ⚠️ PP | spec skip hasta `WALQO_WEB_E2E_URL` |

### 3.4 QR de mesa

| Feature | Estado | Evidencia |
|---|---|---|
| QR firmado (HMAC) por mesa | ⚠️ PP | `tableQrUrl`, menu-portal worker |
| Cliente pide desde QR | ⚠️ PP | menu-portal D1 |
| Cliente llama al mozo via QR | ⚠️ PP | — |
| Cliente pide la cuenta via QR | ⚠️ PP | — |
| E2E del portal QR | ❌ | Requiere `WALQO_WEB_E2E_URL` |

### 3.5 KDS / Cocina

| Feature | Estado | Evidencia |
|---|---|---|
| Pantalla cocina (`Kitchen.tsx`) | ⚠️ IS | `Kitchen.tsx`, mig 0074/0075 |
| Estaciones (Cocina / Barra) | ✅ | `KitchenStationsModal` |
| Colores a-tiempo/demorado | ✅ | `duration_min` en kitchen_tickets |
| Sonido comanda nueva | ✅ | — |
| Aviso "Listo" al mozo | ✅ | — |
| **SLA / tiempos analíticos** | ❌ NI | — |
| E2E KDS | ⚠️ Parcial | mesa.spec.ts (no todos los estados) |

### 3.6 Delivery y retiro

| Feature | Estado | Evidencia |
|---|---|---|
| Tipos Mostrador / Para llevar / Delivery | ✅ | `posFulfillment=true`, `order_type` |
| Pedidos pendientes en POS | ✅ | — |
| Configuración canales | ✅ | settings gastro_* |
| **Integración Rappi / PedidosYa** | ❌ NI | — |
| Tienda web con pedidos (non-gastro) | ✅ | rubroHasWebStore |

### 3.7 Propinas

| Feature | Estado | Evidencia |
|---|---|---|
| Propina opcional al cobrar | ✅ | `posTip=true`, POS.tsx línea Propina |
| Control propinas en Reportes/Caja | ✅ | — |
| Comisión propina al mozo | ❌ | Depende de cobros parciales |

### 3.8 Productos / Recetas / Insumos

| Feature | Estado | Evidencia |
|---|---|---|
| Tipos: vender / insumo / elaborado / combo | ✅ | `GastroProductForm.tsx`, product_kinds |
| Carta pública (walqo.pro/NombreDelLocal) | ✅ | menu-portal worker |
| Recetas (ingredientes/insumos) | ✅ | `recipes.ts`, `recipeMath.ts` |
| Descuento de stock al elaborar/vender | ✅ | `deductStockForSale` |
| Horario de menú (`menu_schedule`) | ✅ IS | `menuSchedule.ts`, G1 código listo |
| Modificadores (adicionales) | ⚠️ PP | genérico; sin UI completa para gastro |
| Costo por plato en UI de reportes | ⚠️ PP | `recipeUnitCost` disponible; sin pantalla |

### 3.9 Reservas

| Feature | Estado | Evidencia |
|---|---|---|
| Reservas para restaurantes | ❌ NI | No encontrado en gastro spec |
| Reservas de estética/clínica | ✅ | Appointments.tsx (otros rubros) |

### 3.10 Cobros

| Feature | Estado | Evidencia |
|---|---|---|
| Cobro completo de mesa | ✅ | POS normal |
| **Cobro parcial (elegir ítems)** | ❌ NI | Gap crítico vs competencia |
| Cobro parcial ya visto en state.json | ✅ feature | Declarado en features[], no implementado en Matrix |
| **División de cuenta** | ❌ NI | — |
| Pago con MP desde POS | 🔒 Estándar+ | mercadoPago entitlement |

### 3.11 Reportes gastronómicos

| Feature | Estado | Evidencia |
|---|---|---|
| Ventas por mesa | ✅ PP | `getSalesByTable` SQL |
| Ventas por mozo | ✅ PP | `getSalesByWaiter` SQL |
| Ventas por canal (delivery/retiro) | ✅ PP | `getSalesByOrderType` |
| Rentabilidad por plato | ⚠️ PP | Sin UI; datos disponibles |
| Reporte sector | ❌ | NI |

---

## 4. Gimnasio — estado

**Modalidad:** Solo Web (`WEB_ONLY_RUBROS = ["gimnasio"]`)

| Feature | Estado | Evidencia |
|---|---|---|
| Socios + planes | ✅ | `GymPlans.tsx`, `GymMemberships.tsx` |
| Cobro membresías | ✅ | — |
| Check-in QR | ✅ | — |
| Clases con cupo/reservas | ✅ | `GymClasses.tsx` |
| Profesores | ✅ | `GymProfessors.tsx` |
| Límite 15 socios activos (Gratis/Perm) | ✅ | `FREE_MAX_ACTIVE_MEMBERS=15` |
| Sin límite (Completo+) | ✅ | `gymMembers` entitlement |
| App del socio (auto check-in) | ❌ | "Gym Y2 pendiente" (state.json) |
| Recepción tablet | ✅ | WalQo Web multi-device |

---

## 5. Features cross-rubro destacadas

| Feature | Rubros | Estado |
|---|---|---|
| Tienda web / carta | Todos excepto taller/estetica/clinica/gimnasio | ✅ |
| App celular (catálogo) | Todos excepto gastro/gym | ✅ 🔒 Completo+ |
| Turnos públicos | Estética, clínica, (gastro futura) | ✅ |
| Facturación ARCA | Todos (Estándar+) | 🔒 |
| Mercado Pago en tienda web | Todos (Estándar+) | 🔒 |
| Tienda Nube sync | Todos (Estándar+) | 🔒 |
| Multi-PC (LAN) | Desktop; hasta 3 PCs en Pro | ✅ 🔒 |
| Informe Negocio IA | Todos (Estándar+) | 🔒 |
| Proveedores y pedidos | Todos (Estándar+) | 🔒 |
| Tesorería | Todos (Estándar+) | 🔒 |

---

## 6. Gaps / pendientes por rubro (priorizados)

| Rubro | Gap | Prioridad | Bloquea comercialización |
|---|---|---|---|
| Gastronomía | Cobros parciales / división cuenta | Alta | ⚠️ Bar/restó avanzado |
| Gastronomía | E2E local Playwright en verde | Alta | Sí (G1 no cerrado) |
| Gastronomía | Reservas de mesa | Media | No para cafetería/mostrador |
| Gastronomía | QR → E2E Web | Media | — |
| Farmacia | ANMAT / trazabilidad oficial | Baja | No para MVP |
| Electrónica | — | — | Listo |
| Taller | — | — | Listo (Pro) |
| Gimnasio | App del socio (Y2) | Media | — |
| Estética | Portal mozo → E2E | Baja | — |
