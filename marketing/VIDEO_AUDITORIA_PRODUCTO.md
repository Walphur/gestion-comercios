# WalQo — Auditoría de producto para video institucional

**Fecha:** 2026-12-02  
**Fuente de verdad:** código (`src/config/rubros.ts`, `gastroSubtypes.ts`, `modality.ts`, módulos `src/db/*`, pantallas) + `.walplan/state.json`.  
**Prioridad:** implementación actual > documentación antigua.  
**Alcance:** material comercial del video. No modifica la app ni publica release.

---

## 1. Idea comercial permitida

**Tagline central:** «WALQO: TU NEGOCIO, BAJO CONTROL.»  
(Coincide con el hero vigente de walqo.pro: «Tu negocio merece estar bajo control.»)

Vender: orden, control, profesionalismo, simplicidad, adaptabilidad por rubro y eficiencia.  
No vender solo «un punto de venta».

---

## 2. Modalidades operativas

| Modalidad | Qué es | Dónde viven los datos | Offline |
| --- | --- | --- | --- |
| **WalQo Desktop** | App Tauri (Windows 10/11) | SQLite local en la PC | Tras el alta, puede vender sin internet |
| **WalQo Web** | Misma app React en `walqo.pro/web` | Durable Object SQLite por cuenta | Requiere conexión |

**Reglas comerciales (obligatorias en el video):**

1. Desktop y Web son **modalidades independientes**.
2. **No hay sincronización automática** entre bases PC ↔ Web.
3. Una licencia = una modalidad activa.
4. Rubros **solo Web:** `gastronomia`, `gimnasio` (`WEB_ONLY_RUBROS` en `src/config/modality.ts`).
5. Permanente = solo Desktop.
6. La app del celular **acompaña al Escritorio** (no es tercera modalidad ERP).
7. LAN entre PCs del mismo local existe en Desktop (Completo 2 / Pro 3); **no** es sync con Web.

---

## 3. Funciones generales (compartidas, implementadas)

Confirmadas en producto para comercios típicos (según plan y rubro):

| Área | Estado | Notas para el video |
| --- | --- | --- |
| Punto de venta | Implementado | Unidad, peso/importe donde aplica, lector, medios de pago |
| Productos / catálogo | Implementado | Categorías, códigos, ejemplos por rubro |
| Stock | Implementado | Ajustes, avisos de stock bajo |
| Clientes + fiado / cuenta corriente | Implementado | Libro auditable; detalle de fiado |
| Caja (apertura, arqueo, cierre) | Implementado | Turnos |
| Ventas / historial | Implementado | |
| Reportes | Implementado | Resumen hoy, ganancias según plan/permiso |
| Usuarios y permisos | Implementado | Admin, encargado, cajero, cajero plus |
| Gastos | Implementado | Completo+ (no Permanente) |
| Tesorería | Implementado | Completo+ |
| Proveedores + pedidos WhatsApp | Implementado | Completo+ |
| Facturación ARCA | Implementado | Completo/Pro; A/B/C NC/ND (no afirmar “toda la AFIP”) |
| Mercado Pago | Implementado | Completo/Pro |
| Tienda Nube | Implementado | Completo/Pro |
| Tienda web `walqo.pro/Nombre` | Implementado | Fuera de taller/estética/clínica/gimnasio |
| Pagos mixtos / crédito en cuotas | Implementado | |
| Apariencia (marca del comercio) | Implementado | |

---

## 4. Rubros confirmados en código

Fuente: `RUBROS` en `src/config/rubros.ts` (17 ids).

### Comercio

| ID | Label UI | Particularidades reales | Material visual |
| --- | --- | --- | --- |
| `general` | General | Unidad / kg / monto; preset genérico | `shots/general`, facebook/general |
| `kiosco` | Kiosco / Almacén | Barras, vencimientos, PLU balanza, granel | `shots/kiosco` (rico), facebook/kiosco |
| `supermercado` | Supermercado / Autoservicio | Catálogo grande, PLU, Pro; secciones tipificadas en copy (almacén, carnicería, verdulería) — **no** son rubros aparte | Pocas capturas propias → usar kiosco/general con honestidad |
| `farmacia` | Farmacia | Lotes + vencimientos | Sin carpeta shots dedicada |
| `ropa` | Ropa / Indumentaria | Variantes talle/color, reportes por talle/color | facebook/ropa |
| `ferreteria` | Ferretería / Repuestos | Unidad / peso / metro | shots/ferreteria, facebook/ferreteria |
| `petshop` | Pet shop / Forrajería | Kg + vencimientos; **bolsa/suelto** | Sin shots dedicados |
| `panaderia` | Panadería / Confitería | Unidad/peso, PLU | Sin shots dedicados |
| `gastronomia` | Gastronomía / Restó / Bar | **Solo Web**; mesas, mozos, KDS, carta, fulfillment | shots/gastronomia + videos restaurante |
| `verduleria` | Verdulería / Frutería | Kg / monto, PLU | Sin shots dedicados (usar copy + iconografía / captura genérica de granel) |
| `libreria` | Librería / Papelería | Barras, unidades | Sin shots dedicados |
| `electronica` | Electrónica / Celulares | IMEI, garantía, USD, usados, ST | shots/celulares |

### Servicios

| ID | Label UI | Particularidades | Material |
| --- | --- | --- | --- |
| `taller` | Taller / Tren delantero | Órdenes, presupuestos, vehículos, Pro | shots/taller |
| `estetica` | Estética / Peluquería / Barbería | Turnos, comisiones, profesional en POS | shots/peluqueria |
| `clinica` | Clínica / Consultorio | Pacientes, obras sociales, agenda; menú reducido; Pro | shots/clinica |
| `gimnasio` | Gimnasio | **Solo Web**; socios, planes, check-in QR, clases | shots/gimnasio |

### Rubros pedidos en el brief que **no** existen como ID

| Pedido | Cómo tratarlo en el video |
| --- | --- |
| Almacenes | Incluidos en **Kiosco / Almacén** |
| Maxikioscos | No hay id; se puede enmarcar en kiosco/supermercado **sin** afirmar preset propio |
| Carnicerías | Solo como sección típica de súper / venta por kg — **no** rubro |
| Fiambrerías | No existen |
| Dietéticas | No existen |
| Restaurante / Rotisería / Pizzería | Son **subtipos** de `gastronomia`, no rubros |

---

## 5. Diferencias por rubro (para Escena 4)

Usar **solo** estos pares necesidad → respuesta WalQo:

| Rubro | Necesidad | Función real |
| --- | --- | --- |
| Kiosco / Almacén | Cobrar rápido y no perder el fiado | POS + barras + fiado |
| Verdulería | Vender por kilo o por importe | Granel / PLU |
| Ferretería | Controlar stock y unidades distintas | Productos + stock + unidad/metro/kg |
| Ropa | Talles y colores con stock propio | Variantes |
| Pet shop | Bolsa cerrada o suelto | Bolsa/suelto |
| Farmacia | Lotes y vencimientos | Batches + expiry |
| Celulares | Cada equipo trazable | IMEI + garantía |
| Peluquería | Agenda y comisiones | Turnos + comisiones |
| Taller | Órdenes por patente | Órdenes / presupuestos |
| Clínica | Pacientes y agenda | Turnos / ficha interna |
| Gimnasio | Ingreso y membresías | Recepción + QR + planes (Web) |
| Gastronomía | Salón / cocina / pedidos | Ver §6 (Web) |

---

## 6. Gastronomía (auditoría especial)

**Modalidad:** solo WalQo Web.  
**Rubro único:** `gastronomia`.  
**Subtipos** (`src/config/gastroSubtypes.ts`): restaurante, rotisería, pizzería, cafetería, bar, comida rápida, delivery, otro.

### Presets (plantilla inicial; el usuario puede cambiar módulos)

| Subtipo | Mesas | Cocina | Mozos celular | Mostrador/retiro/delivery | Carta pickup/delivery |
| --- | --- | --- | --- | --- | --- |
| Restaurante | Sí | Sí | Sí | Sí | Sí / Sí |
| Rotisería | No | Sí | No | Sí | Sí / Sí |
| Pizzería | No (opcional después) | Sí | No | Sí | Sí / Sí |
| Cafetería | No | Sí | No | Sí | Sí / No |
| Bar | Sí | Sí | Sí | Sí | No / No |
| Comida rápida | No | Sí | No | Sí | Sí / Sí |
| Delivery | No | Sí | No | Sí | Sí / Sí |
| Otro | Como restaurante | Sí | Sí | Sí | Sí / Sí |

### Funciones gastronómicas

| Función | Estado | ¿Mostrar en video? |
| --- | --- | --- |
| Mesas / salón / plano | Implementado | Sí |
| Comandas por ronda | Implementado | Sí |
| Mozos `walqo.pro/mozo` | Implementado | Sí |
| QR por mesa + pedido desde carta | Implementado | Sí |
| Delivery / retiro (fulfillment POS + carta) | Implementado | Sí |
| Propinas | Implementado | Sí (sin exagerar) |
| Productos elaborados / insumos / recetas | Implementado | Sí |
| Stock / descuento por receta | Implementado | Sí (breve) |
| Cobro de mesa → POS | Implementado | Sí |
| Cobro parcial por ítems | Implementado (Semana 2) | Sí |
| Ticket cocina / impresión por estación | Implementado | Sí |
| KDS `/cocina` + tiempos/SLA | Implementado (F1–F2 + Semana 1) | Sí si hay clip; hay `02-cocina-comandas.mp4` |
| Modificadores / notas | Implementado | Opcional |
| Cambio de mesa | Implementado | Opcional |
| Integración PedidosYa / Uber / Rappi | **Pendiente** | No |
| Reservas de mesa | **Pendiente** | No |
| Dividir / unir cuentas (split clásico) | **Pendiente** | No (sí cobro parcial por ítems) |
| KDS “avanzado” tipo enterprise / multisucursal | **No** | No |
| Reportes gastronómicos específicos tipo fu.do completo | Parcial (propinas, operación) | No afirmar suite gastronómica completa |

---

## 7. Implementado / parcial / pendiente (vista global)

### Implementado (afirmable)

- Gestión comercial core (POS, stock, clientes, caja, reportes).
- Diferenciación real por rubro (campos, menú, demos).
- Dos modalidades Desktop / Web sin sync.
- Gastronomía Web: mesas, QR, mozo, KDS con tiempos, cobro parcial, propinas, recetas.
- Gimnasio Web Y1: planes, membresías, check-in, clases.
- Integraciones Completo/Pro: MP, Tienda Nube, ARCA (catálogo doméstico A/B/C NC/ND).

### Parcial (mostrar con cuidado)

- WalQo Web: misma UI, pero sin capacidades solo-PC (LAN, updater nativo, backups de carpeta, catálogo móvil PC-dependiente).
- Reportes: potentes, pero no “BI empresarial”.
- ARCA: no es pasarela AFIP 100%; no inventar Factura electrónica “de todo tipo” sin matices.
- Clínica: ficha dental / nota interna — **no** historia clínica oficial ni receta electrónica.
- Permanente: recortada vs Completo.

### Pendiente / no afirmar

- Sync Desktop ↔ Web.
- Reservas de mesa.
- Dividir/unir cuentas (más allá del cobro parcial por ítems).
- Marketplaces de delivery (PedidosYa, etc.).
- Rubros inventados (dietética, fiambrería, maxikiosco como producto aparte).
- App socio de gimnasio, biometría, WhatsApp gym (Y2).
- “Todo el ERP en el celular sin PC” como modalidad completa fuera de Web.

---

## 8. Material visual disponible

### Marca

- Logos: `docs/branding/walqo-mark.svg|png`, `walqo-wordmark.png`, `walqo-lockup.png`, `walqo-wordmark-tagline.png`.
- Marketing: `docs/marketing/branding/walqo-promo-lockup.png`.
- Paleta sitio: noche `#101b2b`, azul `#2563eb`, violeta `#8b5cf6`, teal `#14b8a6`, blanco.
- App tipografía: **Sora** (display) + **DM Sans** (body). Sitio marketing: Manrope + Inter (para video institucional preferir Sora/DM Sans alineados a la app, o Manrope solo si se emula la web).

### Capturas reales (`docs/assets/shots`)

Ricas: kiosco, gastronomía, peluquería, clínica, taller, celulares, gimnasio.  
Escasas: ferretería, general.  
Faltan dedicadas: verdulería, petshop, farmacia, panadería, librería, supermercado, ropa (sí hay facebook/ropa).

### Facebook ads (`docs/marketing/facebook`)

Útiles para reels/escenas: kiosco, restaurante, ropa, ferretería, peluquería, taller, celulares, clínica, gimnasio, general.

### Clips gastronómicos

`docs/marketing/videos/restaurante/01…04*.mp4` (mesas, cocina, cobro, QR).

### Precedentes

`artifacts/reel-walqo/` — reels cortos con edge-tts + ffmpeg (referencia técnica, no identidad de este proyecto).

### Faltantes prioritarios para el video (lista de captura)

1. Pantalla Cocina/KDS (screenshot fija 1440×900).
2. POS con fulfillment delivery/retiro.
3. Verdulería / venta por kg (si no se usa granel de kiosco).
4. WalQo Web en notebook + celular (shell responsive real).
5. Producto elaborado con receta (ficha).
6. Reportes “Resumen hoy” limpio.

Mientras faltan: usar shots existentes + clips restaurante; **no** inventar UI.

---

## 9. Afirmaciones comerciales

### Permitidas

- «Tu negocio, bajo control.»
- Sistema de gestión para distintos rubros comerciales y de servicios.
- Ventas, productos, stock, clientes, caja y reportes en un solo lugar.
- Cada rubro arranca con pantallas/campos/ejemplos acordes.
- Escritorio: ideal para PC del local; puede seguir vendiendo sin internet.
- WalQo Web: mismo WalQo en el navegador; datos en la nube; varios dispositivos en la **misma** operación Web.
- Gastronomía en Web: mesas, QR, mozos, cocina con tiempos, cobro de mesa y cobro parcial.
- Rotisería / pizzería / restaurante se configuran con plantillas distintas.
- Gimnasio en Web: recepción, membresías, check-in.
- Conocé más en walqo.pro.

### Prohibidas

- «Escritorio y Web se sincronizan solos.»
- «Funciona offline en WalQo Web.»
- Presentar carnicería / dietética / fiambrería / maxikiosco como rubros con producto propio.
- «Reservas de mesa», «dividir la cuenta entre comensales» (split), «integrado a PedidosYa».
- «Historia clínica» / «receta electrónica» en consultorio.
- «Gratis para siempre sin límites.»
- Mockups de pantallas que no existan en el producto.
- Alterar o deformar el logotipo.

---

## 10. Implicancias para el guión (Fases 2–3)

- Escena 4: 6–8 rubros con material real; no listar 17.
- Escena 5: bloque visual propio Web + gastronomía; subtipos restaurante / rotisería / pizzería.
- Escena 6: Desktop vs Web **lado a lado conceptual**, nunca “misma instalación”.
- Duración 90–120 s; claims alineados a esta auditoría.

---

## 11. Decisión técnica de producción

| Opción | Veredicto |
| --- | --- |
| Remotion + React + TS | **Elegida** — composición versionada, 16:9 y 9:16 nativas |
| Solo ffmpeg (como `artifacts/reel-walqo`) | Backup / mezcla de audio y export final |
| After Effects | No en el entorno del repo |

Proyecto aislado: `marketing/video/` (sin tocar runtime de la app).
