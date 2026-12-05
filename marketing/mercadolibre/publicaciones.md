# Publicaciones de WalQo en Mercado Libre

Una publicación por rubro, lista para copiar y pegar. Las imágenes están en la carpeta de cada rubro (01-portada.jpg es la principal). Los textos salen de `scripts/mercadolibre/listings.mjs`; si cambiás algo ahí, corré `node scripts/build-mercadolibre.mjs` y se regeneran este archivo, el JSON y las imágenes.

## Resumen

| Rubro | Título | Plan | Precio a publicar | Te queda |
|---|---|---|---|---|
| Kiosco / Almacén (con carnicería y fiambrería por kilo) | Sistema POS kiosco almacén balanza stock factura ARCA | WalQo Completo | $1.800 | $137 |
| Supermercado / Autoservicio | Software POS supermercado multi caja balanza stock ARCA | WalQo Pro | $1.800 | $137 |
| Gastronomía / Restaurante / Bar / Cafetería | Sistema restaurante mesas QR comandas cocina en la web | WalQo Completo | $1.800 | $137 |
| Venta de celulares / Electrónica | Sistema venta de celulares IMEI garantía stock dólar | WalQo Completo | $1.800 | $137 |
| Taller mecánico / Tren delantero | Software taller mecánico peritaje órdenes y turnos | WalQo Pro | $1.800 | $137 |
| Peluquería / Barbería / Estética | Sistema peluquería barbería turnos online comisiones | WalQo Completo | $1.800 | $137 |
| Consultorio / Clínica | Software consultorio agenda turnos pacientes odontograma | WalQo Pro | $1.800 | $137 |
| Verdulería / Frutería | Sistema POS verdulería balanza por kilo stock y fiado | WalQo Completo | $1.800 | $137 |
| Pet shop / Forrajería | Sistema POS pet shop forrajería stock por kilo y caja | WalQo Completo | $1.800 | $137 |
| Ferretería / Repuestos | Sistema POS ferretería stock factura ARCA y caja | WalQo Completo | $1.800 | $137 |
| Ropa / Indumentaria / Calzado | Software POS ropa talles colores stock Tienda Nube | WalQo Completo | $1.800 | $137 |
| Comercio en general (licencia permanente, pago único) | Sistema POS licencia permanente stock caja una PC | WalQo Permanente | $18.100 | $12.011 |

## Cómo conviene publicar

- **Promo vigente: Primer mes gratis.** En Completo y Pro el precio publicado es el mínimo con colchón en «Recibís» (neto objetivo ~$100; hoy ~$1.800). El comprador recibe igual 30 días de licencia. La Permanente sigue a precio normal.
- **Aplicar en las publicaciones vivas:** `node scripts/mercadolibre/promo-primer-mes.mjs` (dry-run) o con `--apply`. Credenciales en `%LOCALAPPDATA%\WalQo\mercadolibre\credentials.json`.
- **Tipo de publicación: Clásica** (`gold_special`). La Premium cobra más comisión a cambio de cuotas sin interés; para un software que se puede probar gratis, la Clásica alcanza.
- **Comisión usada:** 15,5% de la Clásica en Computación > Software (MLA1728), más el costo fijo por unidad: $1.330 hasta $14.999, $2.740 hasta $23.999, $3.320 hasta $32.999; desde $33.000 no hay costo fijo. «Recibís» también resta ~3% (IIBB/retención). Fuente: API listing_prices 01/12/2026 (15,5% + fijo) + ~3% retención/IIBB del panel «Recibís». Confirmá en la calculadora de costos de Mercado Libre antes de publicar.
- **Renovación:** en la publicación, las imágenes y las respuestas decí solo que «la renovación se hace desde el programa». Sin links, teléfonos ni invitaciones a comprar por fuera.
- **Entrega:** producto digital, sin envío. En el formulario elegí que no tiene envío por Mercado Envíos (acordar la entrega) y entregá por la mensajería de la venta.
- **Reglas de Mercado Libre:** sin teléfonos, mails, links ni redes en la publicación, las imágenes ni las respuestas. Antes de la compra no invites a seguir la charla por WhatsApp. Después de la compra, la mensajería de la venta sirve para mandar el instalador y la clave.
- **Suscripciones en ML:** Mercado Libre marketplace no cobra el mes siguiente solo. La renovación es fuera de ML (desde WalQo). Suscripciones recurrentes existen en **Mercado Pago** (otro producto), no como publicación de software en ML.

| Qué se publica | Neto buscado | Precio en Mercado Libre | Comisión | Costo fijo | Te queda |
|---|---|---|---|---|---|
| Completo, primer mes (promo gratis) | $100 | $1.800 | $279 | $1.330 | $137 |
| Pro, primer mes (promo gratis) | $100 | $1.800 | $279 | $1.330 | $137 |
| Permanente (pago único) | $12.000 | $18.100 | $2.806 | $2.740 | $12.011 |

Renovaciones desde WalQo (fuera de Mercado Libre, sin comisión): Completo $35.000 por mes, $94.500 por 3 meses, $350.000 por año · Pro $60.000 por mes, $162.000 por 3 meses, $600.000 por año.

---

## Kiosco / Almacén (con carnicería y fiambrería por kilo)

**Título** (53/60): `Sistema POS kiosco almacén balanza stock factura ARCA`

**Alternativas de título:**
- `Sistema punto de venta kiosco almacén stock y fiado` (51/60)
- `Software kiosco almacén POS balanza por kilo y caja` (51/60)

**Módulos en portada de marca:** Caja rápida · Balanza / por kilo · Stock y vencimientos · Fiado · Factura ARCA · Tienda web

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Completo, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $35.000 · Renovación por 3 meses, 10% menos $94.500 · Renovación por 12 meses, pagás 10 $350.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema de punto de venta para kioscos y almacenes de barrio. Se instala en la PC del local y sirve para cobrar rápido, llevar el stock y saber cuánta plata entró en el día.

Pensado para kiosco y almacén:
- Cobro con lector de código de barras y atajos de teclado (buscar, cobrar y elegir el medio de pago sin usar el mouse).
- Carnicería, fiambrería o queso por kilo: lee la etiqueta con código de la balanza y trae el peso, o vendés por importe cuando el cliente pide "dame $4.000 de picada".
- Fecha de vencimiento en los productos que la necesitan.
- Fiado y cuenta corriente por cliente: cuánto debe, qué llevó y qué fue pagando.
- Caja con apertura, cierre y arqueo. Efectivo, débito, crédito, transferencia, QR y fiado.
- Aviso de stock bajo en el inicio y pedido al proveedor armado solo, para mandarlo por WhatsApp.
- Resumen del día para mandarte por WhatsApp o imprimir: cuánto se vendió y dónde entró la plata.
- Tienda web del local para que tus clientes te hagan pedidos desde el celular, con retiro o envío.

Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.

Promo Primer mes gratis:
El primer mes de WalQo Completo te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Completo (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 25 productos y 50 ventas por mes), sin perder lo que cargaste.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Completo Kiosco
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 2 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Sirve si tengo balanza en la carnicería?** Sí. Si la balanza imprime etiqueta con código, la escaneás y entra con el peso. Si no, vendés por kilo o por importe a mano.
- **¿Puedo probarlo antes de comprar?** Sí. Al empezar tenés 30 días con todo. Después queda en el plan gratis con 25 productos y 50 ventas por mes.
- **¿Necesito internet para vender?** No. En la PC vende sin internet. Lo necesitás para activar, sincronizar y facturar.
- **¿Hace factura electrónica?** Sí, WalQo Completo trae la factura electrónica de ARCA. Necesitás tu CUIT y un punto de venta habilitado.
- **¿En cuántas computadoras lo uso?** WalQo Completo es para 2 computadoras del mismo local, sincronizadas.

**Imágenes** (en este orden):

- `kiosco-almacen/01-portada.jpg`
- `kiosco-almacen/02-venta-en-la-caja.jpg`
- `kiosco-almacen/03-cobras-con-lo-que-el-cliente-quiera.jpg`
- `kiosco-almacen/04-carniceria-y-fiambres-por-kilo.jpg`
- `kiosco-almacen/05-el-fiado-de-cada-cliente-en-orden.jpg`
- `kiosco-almacen/06-el-dia-del-kiosco-en-una-pantalla.jpg`

---

## Supermercado / Autoservicio

**Título** (55/60): `Software POS supermercado multi caja balanza stock ARCA`

**Alternativas de título:**
- `Sistema supermercado varias cajas stock facturación` (51/60)
- `Software punto de venta supermercado balanza y stock` (52/60)

**Módulos en portada de marca:** Multi caja · Balanza / PLU · Stock · Reportes · Factura ARCA · Proveedores

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Pro, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $60.000 · Renovación por 3 meses, 10% menos $162.000 · Renovación por 12 meses, pagás 10 $600.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema de punto de venta para supermercados, autoservicios y mini-markets. Se instala en las computadoras del local y maneja catálogo grande, varias cajas y las secciones que venden por peso.

Pensado para supermercado:
- Hasta 3 computadoras sincronizadas con el plan Pro: cada caja vende y el stock es uno solo.
- Carnicería, fiambrería y verdulería por kilo: lee la etiqueta con código de la balanza o vendés por importe.
- Catálogo de unos 200.000 productos con código de barras para no cargar todo a mano.
- Carga de la mercadería que entra con una foto de la factura del proveedor, o importando un Excel.
- Proveedores con cuenta corriente y pedidos de reposición armados con lo que está bajo el mínimo.
- Fechas de vencimiento en los productos que la llevan.
- Caja por cajero con apertura, cierre y arqueo. Reportes por fechas y por cajero.
- Presupuestos y remitos para ventas grandes o entregas.
- Gastos fijos del mes, tesorería y ganancia real estimada.

Qué incluye WalQo Pro:
- Todo lo de WalQo Completo: ventas, stock, clientes, caja, factura electrónica de ARCA, Mercado Pago, Tienda Nube, catálogo de productos y tienda web.
- 3 computadoras del mismo local, sincronizadas entre sí.
- Presupuestos, turnos, remitos y órdenes de trabajo.
- Los rubros que lo necesitan: supermercado, taller y clínica.
- Actualizaciones y asistencia.

El rubro supermercado necesita el plan Pro.

Promo Primer mes gratis:
El primer mes de WalQo Pro te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Pro (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones de Pro.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Pro Supermercado
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 3 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Cuántas cajas puedo tener?** El plan Pro incluye 3 computadoras del mismo local, sincronizadas.
- **¿Funciona con balanza?** Sí. Lee la etiqueta con código de la balanza (peso o importe) y también podés vender por kilo a mano.
- **¿Tengo que cargar todos los productos?** No. Trae un catálogo de unos 200.000 productos con código de barras y podés importar desde Excel.
- **¿Hace factura electrónica?** Sí, factura electrónica de ARCA con tu CUIT y tu punto de venta.
- **¿Si se corta internet sigo vendiendo?** Sí. Cada PC vende sin internet y sincroniza cuando vuelve.

**Imágenes** (en este orden):

- `supermercado/01-portada.jpg`
- `supermercado/02-venta-en-cada-caja.jpg`
- `supermercado/03-cobro-rapido-en-cada-caja.jpg`
- `supermercado/04-secciones-con-balanza.jpg`
- `supermercado/05-reportes-de-ventas.jpg`
- `supermercado/06-el-dia-del-super-en-una-pantalla.jpg`

---

## Gastronomía / Restaurante / Bar / Cafetería

**Título** (54/60): `Sistema restaurante mesas QR comandas cocina en la web`

**Alternativas de título:**
- `Software bar restaurante mesas comandas QR y cocina` (51/60)
- `Sistema gastronomía mesas mozos QR comandas stock` (49/60)

**Módulos en portada de marca:** Mesas y sectores · Comandas · Cocina / KDS · QR de mesa · Mozos móvil · Caja y propina

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Completo, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $35.000 · Renovación por 3 meses, 10% menos $94.500 · Renovación por 12 meses, pagás 10 $350.000.

**Descripción** (copiar tal cual):

```text
WalQo es el sistema para restaurantes, bares, cafeterías y casas de comida en WalQo Web: el salón, la cocina y la caja en el navegador, sin instalar programa de escritorio.

Pensado para gastronomía (solo en la web):
- Mesas por sector (salón, vereda): abrís la mesa, cargás lo que piden y lo mandás a cocina por rondas.
- Pantalla de cocina (KDS) con tickets por estación y avisos de demora.
- Pre-cuenta, cambio de mesa y cobro por la caja con propina y cualquier medio de pago.
- Un QR por mesa: el cliente ve la carta, hace el pedido, llama al mozo o pide la cuenta desde su celular. El pedido queda pendiente hasta que el personal lo confirma.
- Mozos desde el celular: cada mozo tiene su enlace, ve las mesas, toma la comanda y la manda directo a cocina con su nombre.
- Carta en la pantalla de la caja, para mostrador, para llevar y delivery.
- Productos para vender, insumos, elaborados, combos y menú del día.
- Carta web del local para recibir pedidos con retiro o envío.
- Caja con apertura y cierre, gastos, tesorería y resumen del día.

Las mesas, el QR y los mozos sin límite vienen con WalQo Completo. En el plan gratis los probás con 2 mesas y 1 mozo.

Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.

Promo Primer mes gratis:
El primer mes de WalQo Completo te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Completo (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 25 productos y 50 ventas por mes, 2 mesas y 1 mozo), sin perder lo que cargaste.

El QR de la mesa no cobra online: la cuenta se paga en el local.

Importante: el rubro gastronomía corre en WalQo Web. No uses la versión de escritorio para este rubro.

Requisitos:
- WalQo Web en el navegador (Chrome o Firefox actualizados). No es la versión de escritorio para Windows.
- Internet estable en el local: mesas, comandas, cocina, QR y mozos trabajan en la nube.
- Celular o tablet para mozos (navegador; no hace falta descargar una app de tienda).

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo entrar a WalQo Web, activar tu clave de licencia por el primer mes y dejar el local andando. Si te trabás, te ayudamos por mensaje.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Completo Gastronomía
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 2 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Es para la PC de escritorio?** No. Gastronomía va en WalQo Web (navegador). Mesas, cocina, QR y mozos trabajan en la nube.
- **¿Los mozos necesitan descargar una app?** No. Cada mozo abre su enlace en el navegador del celular y toma la comanda desde ahí.
- **¿El cliente puede pagar con el QR de la mesa?** No, el QR sirve para ver la carta, pedir, llamar al mozo y pedir la cuenta. Se cobra en el local.
- **¿Hay pantalla de cocina?** Sí. La cocina (KDS) muestra los tickets por estación y avisa si se demora.
- **¿Cuántas mesas puedo tener?** Con WalQo Completo, todas las que quieras. En el plan gratis, 2.
- **¿Sirve para take away o delivery?** Sí, la caja tiene mostrador, para llevar y delivery.

**Imágenes** (en este orden):

- `gastronomia/01-portada.jpg`
- `gastronomia/02-la-cuenta-de-cada-mesa.jpg`
- `gastronomia/03-mostrador-para-llevar-y-delivery.jpg`
- `gastronomia/04-cobro-con-propina.jpg`
- `gastronomia/05-la-carta-ordenada.jpg`
- `gastronomia/06-el-dia-del-local-en-una-pantalla.jpg`

---

## Venta de celulares / Electrónica

**Título** (52/60): `Sistema venta de celulares IMEI garantía stock dólar`

**Alternativas de título:**
- `Software venta celulares IMEI garantía precios dólar` (52/60)
- `Sistema IMEI celulares stock garantía y precios dólar` (53/60)

**Módulos en portada de marca:** IMEI / serie · Garantía · Precios en USD · Toma de usados · Tienda web · Factura ARCA

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Completo, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $35.000 · Renovación por 3 meses, 10% menos $94.500 · Renovación por 12 meses, pagás 10 $350.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema de punto de venta para casas de celulares, electrónica y accesorios. Se instala en la PC del local y controla cada equipo por su IMEI.

Pensado para venta de celulares:
- Cada equipo cargado con su IMEI o número de serie, color, capacidad, estado y batería si es usado.
- En la caja elegís o escaneás el equipo que se lleva el cliente, y la garantía queda registrada y sale en el ticket.
- Garantía por modelo, o 12 meses para nuevos y 3 para usados por defecto.
- Búsqueda por IMEI con toda la historia del equipo.
- Precios en dólares con cotización automática (blue, oficial o tarjeta) o fija, con margen. La venta se guarda en pesos.
- Toma de usados como parte de pago: el usado baja lo que paga el cliente y entra al stock.
- Reservas con seña anotada.
- Fundas, cargadores y accesorios como producto común con código de barras.
- Tienda web con hasta 4 fotos por producto, precio en pesos y dólares, y los equipos disponibles de cada modelo.

La venta de celulares sin límite viene con WalQo Completo. En el plan gratis la probás con 5 equipos. El servicio técnico con órdenes de reparación viene con el plan Pro.

Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.

Promo Primer mes gratis:
El primer mes de WalQo Completo te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Completo (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 25 productos, 10 ventas por mes y 5 equipos), sin perder lo que cargaste.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Completo Celulares
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 2 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Controla los equipos por IMEI?** Sí. Cada equipo tiene su IMEI y al venderlo queda la garantía a nombre del cliente.
- **¿Los precios se actualizan con el dólar?** Sí. Elegís dólar blue, oficial o tarjeta automático, o un valor fijo, y le sumás un margen.
- **¿Puedo recibir un usado como parte de pago?** Sí, el usado baja lo que paga el cliente y entra a tu stock con ese costo.
- **¿Tiene servicio técnico?** Las órdenes de reparación vienen con el plan Pro. Esta publicación es WalQo Completo.
- **¿Lo puedo probar?** Sí, 30 días con todo. Después sigue gratis con 5 equipos de prueba.

**Imágenes** (en este orden):

- `celulares/01-portada.jpg`
- `celulares/02-buscas-un-imei-y-ves-su-historia.jpg`
- `celulares/03-la-caja-te-pide-el-equipo.jpg`
- `celulares/04-cobras-como-quiera-el-cliente.jpg`
- `celulares/05-stock-de-equipos-y-accesorios.jpg`
- `celulares/06-tu-local-en-una-pantalla.jpg`

---

## Taller mecánico / Tren delantero

**Título** (50/60): `Software taller mecánico peritaje órdenes y turnos`

**Alternativas de título:**
- `Sistema taller órdenes presupuestos peritaje stock` (50/60)
- `Software taller mecánico turnero órdenes y stock` (48/60)

**Módulos en portada de marca:** Peritaje · Órdenes / OT · Presupuestos · Turnero · Repuestos · Consulta cliente

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Pro, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $60.000 · Renovación por 3 meses, 10% menos $162.000 · Renovación por 12 meses, pagás 10 $600.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema para talleres mecánicos, de tren delantero y de service. Se instala en la PC del taller y ordena el ingreso, los trabajos, los repuestos y la caja.

Pensado para taller:
- Peritaje de ingreso (checklist del vehículo) desde la PC o el celular; podés armar la orden de servicio con lo detectado.
- Órdenes de trabajo con cliente, vehículo, patente y kilometraje.
- Estados de cada trabajo: pendiente, en curso, esperando repuestos, listo y entregado.
- Repuestos con stock y código, y mano de obra cargada como servicio (sin stock).
- Presupuestos que se pueden editar hasta que se cobran, y pasan a venta cuando el cliente aprueba.
- Turnos con el vehículo de cada cliente.
- Historial por patente: la misma patente no se duplica y se actualiza el kilometraje.
- El cliente consulta desde el celular, con la patente o el DNI, sus reparaciones y presupuestos.
- Remitos para entregar repuestos sin factura en el momento.
- Caja, cuenta corriente de clientes y proveedores, gastos, reportes y factura electrónica de ARCA.

Qué incluye WalQo Pro:
- Todo lo de WalQo Completo: ventas, stock, clientes, caja, factura electrónica de ARCA, Mercado Pago, Tienda Nube, catálogo de productos y tienda web.
- 3 computadoras del mismo local, sincronizadas entre sí.
- Presupuestos, turnos, remitos y órdenes de trabajo.
- Los rubros que lo necesitan: supermercado, taller y clínica.
- Actualizaciones y asistencia.

El rubro taller necesita el plan Pro.

Promo Primer mes gratis:
El primer mes de WalQo Pro te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Pro (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones de Pro.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Pro Taller
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 3 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Tiene peritaje de ingreso?** Sí. Cargás el checklist del vehículo y, si querés, armás la orden de servicio desde el peritaje.
- **¿Guarda el historial de cada auto?** Sí, por patente, con las órdenes, el kilometraje y los presupuestos.
- **¿El cliente puede ver cómo va su auto?** Sí. Con la patente o el DNI consulta desde el celular sus reparaciones y presupuestos.
- **¿Separa repuestos de mano de obra?** Sí. Los repuestos llevan stock y la mano de obra se carga como servicio.
- **¿Qué plan necesito?** El rubro taller va con WalQo Pro, que incluye 3 computadoras.
- **¿Lo puedo probar?** Sí, 30 días con todas las funciones antes de comprar.

**Imágenes** (en este orden):

- `taller-mecanico/01-portada.jpg`
- `taller-mecanico/02-cada-orden-con-el-auto-y-el-kilometraje.jpg`
- `taller-mecanico/03-turnos-del-taller.jpg`
- `taller-mecanico/04-stock-de-repuestos.jpg`
- `taller-mecanico/05-repuestos-y-mano-de-obra.jpg`
- `taller-mecanico/06-el-dia-del-taller-en-una-pantalla.jpg`

---

## Peluquería / Barbería / Estética

**Título** (52/60): `Sistema peluquería barbería turnos online comisiones`

**Alternativas de título:**
- `Software peluquería turnos online agenda y comisiones` (53/60)
- `Sistema estética barbería turnos online y caja` (46/60)

**Módulos en portada de marca:** Turnos online · Agenda · Comisiones · Cobro desde turno · Servicios · Clientes

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Completo, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $35.000 · Renovación por 3 meses, 10% menos $94.500 · Renovación por 12 meses, pagás 10 $350.000.
Nota: Hasta 2 profesionales: WalQo Completo. Con más de 2 profesionales corresponde WalQo Pro.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema para peluquerías, barberías y centros de estética. Se instala en la PC del local y junta los turnos, la caja y las comisiones.

Pensado para salones:
- Agenda del día por profesional, con el estado de cada turno.
- Turnos online: tu local tiene su propia página de reservas que se abre desde el celular, sin descargar nada. El cliente elige servicio, profesional y horario, y el turno baja a tu agenda.
- Cada servicio con su duración y quién lo hace: solo se ofrecen horarios libres de ese profesional.
- Horario distinto para sábado y domingo.
- Cobro desde el turno: el servicio pasa a la caja con el profesional que atendió.
- Comisiones por profesional: un porcentaje por servicios y otro por productos, calculado sobre lo cobrado.
- Servicios, insumos y productos de reventa por separado.
- Clientes con su historial, y botón para escribirles por WhatsApp desde el turno.
- Caja, gastos y resumen del día.

Para salones de hasta 2 profesionales, los turnos online, la agenda y las comisiones vienen con WalQo Completo. Si son más de 2 profesionales, corresponde WalQo Pro.

Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.

Esta publicación es WalQo Completo, para hasta 2 profesionales.

Promo Primer mes gratis:
El primer mes de WalQo Completo te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Completo (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 5 servicios y 10 ventas por mes), sin perder lo que cargaste.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Completo Peluquería
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 2 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Mis clientes pueden sacar turno solos?** Sí. El local tiene su página de turnos que se abre en el celular, sin descargar nada.
- **Somos 4 peluqueros, ¿me sirve esta publicación?** Esta es para hasta 2 profesionales. Con más de 2 corresponde WalQo Pro. Consultanos antes de comprar.
- **¿Calcula las comisiones?** Sí, con un porcentaje por servicios y otro por productos para cada profesional.
- **¿Los turnos online necesitan la PC prendida?** No. El turno se guarda en el servidor y baja a la agenda cuando abrís WalQo.
- **¿Lo puedo probar?** Sí, 30 días con todo. Después sigue gratis con 5 servicios y 10 ventas por mes.

**Imágenes** (en este orden):

- `peluqueria-barberia-estetica/01-portada.jpg`
- `peluqueria-barberia-estetica/02-comisiones-de-cada-profesional.jpg`
- `peluqueria-barberia-estetica/03-servicios-con-duracion-y-profesional.jpg`
- `peluqueria-barberia-estetica/04-turno-nuevo-en-segundos.jpg`
- `peluqueria-barberia-estetica/05-cobras-desde-el-turno.jpg`
- `peluqueria-barberia-estetica/06-clientes-con-su-historial.jpg`

---

## Consultorio / Clínica

**Título** (56/60): `Software consultorio agenda turnos pacientes odontograma`

**Alternativas de título:**
- `Sistema clínica agenda turnos pacientes y odontograma` (53/60)
- `Software consultorio turnos online pacientes odontograma` (56/60)

**Módulos en portada de marca:** Agenda · Turnos online · Pacientes · Obras sociales · Odontograma · Notas internas

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Pro, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $60.000 · Renovación por 3 meses, 10% menos $162.000 · Renovación por 12 meses, pagás 10 $600.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema de turnos y pacientes para consultorios y clínicas chicas. Se instala en la PC de la recepción y ordena la agenda de cada profesional.

Pensado para consultorio:
- Inicio de recepción que muestra a quién llamar, los turnos del día y los servicios con su profesional.
- Agenda por profesional: cada uno ve solo sus turnos y deja una nota interna de la atención.
- Al dar un turno, primero elegís el servicio y después solo aparecen los profesionales que lo hacen. No deja superponer turnos ni darlos fuera del horario de atención.
- Turnos online: los pacientes reservan desde el celular en la página del consultorio, sin descargar nada.
- Pacientes con DNI, contacto, domicilio, fecha de nacimiento y obra social.
- Ficha dental interna con odontograma de adultos.
- Botón para abrir tu sistema de facturas o de recetas, si cargás el enlace.

Importante: WalQo no hace receta electrónica, no es una historia clínica oficial ni liquida obras sociales. La ficha y las notas son de uso interno del consultorio.

Qué incluye WalQo Pro:
- Todo lo de WalQo Completo: ventas, stock, clientes, caja, factura electrónica de ARCA, Mercado Pago, Tienda Nube, catálogo de productos y tienda web.
- 3 computadoras del mismo local, sincronizadas entre sí.
- Presupuestos, turnos, remitos y órdenes de trabajo.
- Los rubros que lo necesitan: supermercado, taller y clínica.
- Actualizaciones y asistencia.

El rubro clínica necesita el plan Pro.

Promo Primer mes gratis:
El primer mes de WalQo Pro te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Pro (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones de Pro.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Pro Consultorio
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 3 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Hace receta electrónica?** No. WalQo no hace receta electrónica. Podés cargar el enlace de tu sistema de recetas para abrirlo desde la agenda.
- **¿Es una historia clínica?** No es una historia clínica oficial. Es una ficha y notas internas del consultorio.
- **¿Cada profesional tiene su agenda?** Sí, cada uno ve sus turnos y los servicios que atiende.
- **¿Los pacientes pueden pedir turno por internet?** Sí, desde la página de turnos del consultorio en el celular.
- **¿Qué plan necesito?** El rubro clínica va con WalQo Pro, que incluye 3 computadoras.

**Imágenes** (en este orden):

- `consultorio-clinica/01-portada.jpg`
- `consultorio-clinica/02-turnos-del-consultorio.jpg`
- `consultorio-clinica/03-la-agenda-de-cada-profesional.jpg`
- `consultorio-clinica/04-pacientes-con-dni-y-obra-social.jpg`
- `consultorio-clinica/05-odontograma-en-la-ficha-interna.jpg`
- `consultorio-clinica/06-turno-nuevo-con-servicio-y-profesional.jpg`

---

## Verdulería / Frutería

**Título** (53/60): `Sistema POS verdulería balanza por kilo stock y fiado`

**Alternativas de título:**
- `Software verdulería frutería venta por kilo y caja` (50/60)
- `Sistema punto de venta verdulería balanza y stock` (49/60)

**Módulos en portada de marca:** Por kilo / importe · Balanza · Stock en kg · Fiado · Tienda web · Factura ARCA

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Completo, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $35.000 · Renovación por 3 meses, 10% menos $94.500 · Renovación por 12 meses, pagás 10 $350.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema de punto de venta para verdulerías y fruterías. Se instala en la PC del local y está armado para vender por peso.

Pensado para verdulería:
- Venta por kilo o por importe: si el cliente pide "dame $3.000 de frutillas", WalQo calcula los kilos.
- Lee la etiqueta con código de la balanza y trae el peso.
- Unidades por kilo, gramo, unidad, atado o cajón.
- Stock en kilos con aviso cuando algo se está terminando.
- Caja con apertura y cierre. Efectivo, débito, crédito, transferencia, QR y fiado.
- Fiado y cuenta corriente para los clientes de siempre.
- Pedido al proveedor armado con lo que falta, para mandarlo por WhatsApp.
- Tienda web para que tus clientes te pidan desde el celular, con retiro o envío.
- Resumen del día y reportes con la ganancia real.

Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.

Promo Primer mes gratis:
El primer mes de WalQo Completo te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Completo (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 25 productos y 50 ventas por mes), sin perder lo que cargaste.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Completo Verdulería
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 2 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Puedo vender por importe?** Sí. Ponés cuánto quiere gastar el cliente y WalQo calcula los kilos.
- **¿Funciona con mi balanza?** Si tu balanza imprime etiqueta con código, la escaneás y entra el peso. Si no, cargás el peso a mano.
- **¿Necesito internet?** No para vender. Sí para activar, sincronizar y la tienda web.
- **¿Lo puedo probar?** Sí, 30 días con todo. Después queda en el plan gratis con 25 productos y 50 ventas por mes.

**Imágenes** (en este orden):

- `verduleria/01-portada.jpg`
- `verduleria/02-venta-en-la-caja.jpg`
- `verduleria/03-por-kilo-o-por-importe.jpg`
- `verduleria/04-cobras-con-qr-debito-o-efectivo.jpg`
- `verduleria/05-fiado-de-los-clientes-de-siempre.jpg`
- `verduleria/06-las-ventas-del-dia-de-un-vistazo.jpg`

---

## Pet shop / Forrajería

**Título** (53/60): `Sistema POS pet shop forrajería stock por kilo y caja`

**Alternativas de título:**
- `Software pet shop forrajería alimento suelto y caja` (51/60)
- `Sistema punto de venta pet shop stock y caja` (44/60)

**Módulos en portada de marca:** Suelto por kilo · Bolsas / SKU · Vencimientos · Fiado · Tienda web · Factura ARCA

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Completo, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $35.000 · Renovación por 3 meses, 10% menos $94.500 · Renovación por 12 meses, pagás 10 $350.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema de punto de venta para pet shops, forrajerías y veterinarias con venta al mostrador. Se instala en la PC del local.

Pensado para pet shop:
- Alimento suelto por kilo o por importe, y bolsas cerradas con código de barras, en el mismo stock.
- Unidades por kilo, gramo, unidad, bolsa o saco.
- Fecha de vencimiento en alimentos y productos que la llevan.
- Accesorios, higiene y forrajería con categorías.
- Clientes con fiado y cuenta corriente.
- Proveedores con cuenta corriente y pedido de reposición armado con lo que falta, para mandar por WhatsApp.
- Caja con apertura y cierre, gastos, tesorería y resumen del día.
- Tienda web para recibir pedidos con retiro o envío.

Si además tenés peluquería canina, los turnos vienen con el plan Pro.

Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.

Promo Primer mes gratis:
El primer mes de WalQo Completo te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Completo (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 25 productos y 50 ventas por mes), sin perder lo que cargaste.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Completo Pet Shop
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 2 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Puedo vender alimento suelto?** Sí, por kilo o por importe, y descuenta del stock en kilos.
- **¿Tiene turnos para peluquería canina?** Los turnos vienen con el plan Pro. Esta publicación es WalQo Completo.
- **¿Controla vencimientos?** Sí, podés cargar la fecha de vencimiento en los productos que la llevan.
- **¿Lo puedo probar?** Sí, 30 días con todo. Después queda en el plan gratis con 25 productos y 50 ventas por mes.

**Imágenes** (en este orden):

- `pet-shop/01-portada.jpg`
- `pet-shop/02-venta-en-la-caja.jpg`
- `pet-shop/03-alimento-suelto-por-kilo-o-por-importe.jpg`
- `pet-shop/04-cobro-rapido.jpg`
- `pet-shop/05-clientes-con-cuenta-corriente.jpg`
- `pet-shop/06-tu-negocio-en-una-pantalla.jpg`

---

## Ferretería / Repuestos

**Título** (48/60): `Sistema POS ferretería stock factura ARCA y caja`

**Alternativas de título:**
- `Software ferretería stock por metro kilo y facturación` (54/60)
- `Sistema punto de venta ferretería stock y proveedores` (53/60)

**Módulos en portada de marca:** Unidad / kg / m · SKU y barras · Proveedores · Cuenta corriente · Factura ARCA · Reportes

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Completo, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $35.000 · Renovación por 3 meses, 10% menos $94.500 · Renovación por 12 meses, pagás 10 $350.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema de punto de venta para ferreterías, pinturerías y casas de repuestos. Se instala en la PC del local y maneja muchos artículos sin complicarse.

Pensado para ferretería:
- Venta por unidad, kilo, metro, litro o caja: cable por metro, tornillos por kilo, pintura por unidad.
- Código de barras y código interno (SKU), con búsqueda rápida por nombre o código.
- Importación de productos desde Excel y carga de compras con una foto de la factura del proveedor.
- Proveedores con cuenta corriente: compras a cuenta, pagos y deuda al día.
- Pedido de reposición armado con lo que está bajo el mínimo, para mandar por WhatsApp.
- Clientes con cuenta corriente.
- Caja con apertura y cierre, gastos, tesorería y reportes por fechas y por cajero.

Los presupuestos y remitos para obras vienen con el plan Pro.

Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.

Promo Primer mes gratis:
El primer mes de WalQo Completo te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Completo (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 25 productos y 50 ventas por mes), sin perder lo que cargaste.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Completo Ferretería
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 2 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Puedo vender por metro?** Sí, por metro, kilo, litro, unidad o caja.
- **¿Puedo pasar mis productos desde un Excel?** Sí, WalQo importa productos desde Excel.
- **¿Hace presupuestos?** Los presupuestos y remitos vienen con el plan Pro. Esta publicación es WalQo Completo.
- **¿Hace factura electrónica?** Sí, factura electrónica de ARCA con tu CUIT y tu punto de venta.

**Imágenes** (en este orden):

- `ferreteria/01-portada.jpg`
- `ferreteria/02-venta-en-la-caja.jpg`
- `ferreteria/03-cobro-con-cualquier-medio-de-pago.jpg`
- `ferreteria/04-muchos-articulos-ordenados.jpg`
- `ferreteria/05-reportes-de-ventas.jpg`
- `ferreteria/06-tu-ferreteria-en-una-pantalla.jpg`

---

## Ropa / Indumentaria / Calzado

**Título** (50/60): `Software POS ropa talles colores stock Tienda Nube`

**Alternativas de título:**
- `Sistema indumentaria talles colores stock y facturación` (55/60)
- `Software punto de venta ropa talles colores ARCA` (48/60)

**Módulos en portada de marca:** Talle × color · Stock por variante · Factura ARCA · Tienda Nube · Tienda web · Caja

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Completo, Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo): **$1.800** (te quedan $137 después de la comisión; precio de lista $100).
Renovaciones desde WalQo: Renovación por mes $35.000 · Renovación por 3 meses, 10% menos $94.500 · Renovación por 12 meses, pagás 10 $350.000.

**Descripción** (copiar tal cual):

```text
WalQo es un sistema de punto de venta para tiendas de ropa, indumentaria y calzado. Se instala en la PC del local y lleva el stock de cada talle y color.

Pensado para indumentaria:
- Cada prenda con sus variantes de talle y color, y el stock de cada combinación.
- En la caja elegís la variante y ves cuántas quedan; las que no tienen stock no se pueden vender.
- Código de barras, categorías y precio por prenda.
- Clientes con cuenta corriente.
- Tienda web del local con hasta 4 fotos por producto, para que te pidan desde el celular.
- Conexión con Tienda Nube si ya vendés online.
- Caja con apertura y cierre, gastos, tesorería y reportes con la ganancia real.

Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.

Promo Primer mes gratis:
El primer mes de WalQo Completo te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de WalQo Completo (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 25 productos y 50 ventas por mes), sin perder lo que cargaste.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia por el primer mes. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Completo Indumentaria
- Formato de distribución: Digital
- Tipo de licencia: Suscripción
- Duración de la licencia: 1 mes (después se renueva desde WalQo)
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 2 PCs
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿El primer mes es gratis?** Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).
- **¿Maneja talles y colores?** Sí, cada prenda tiene sus variantes y cada una su propio stock.
- **¿Se conecta con Tienda Nube?** Sí, WalQo Completo incluye la conexión con Tienda Nube.
- **¿Puedo tener fotos de las prendas en la web?** Sí, la tienda web muestra hasta 4 fotos por producto.
- **¿Lo puedo probar?** Sí, 30 días con todo. Después queda en el plan gratis con 25 productos y 50 ventas por mes.

**Imágenes** (en este orden):

- `ropa-indumentaria/01-portada.jpg`
- `ropa-indumentaria/02-la-caja-te-pide-talle-y-color.jpg`
- `ropa-indumentaria/03-venta-en-la-caja.jpg`
- `ropa-indumentaria/04-cobras-como-quiera-el-cliente.jpg`
- `ropa-indumentaria/05-tus-productos-ordenados.jpg`
- `ropa-indumentaria/06-tu-tienda-en-una-pantalla.jpg`

---

## Comercio en general (licencia permanente, pago único)

**Título** (49/60): `Sistema POS licencia permanente stock caja una PC`

**Alternativas de título:**
- `Software punto de venta pago único stock y caja` (47/60)
- `Sistema punto de venta licencia permanente sin cuota` (52/60)

**Módulos en portada de marca:** Pago único · 1 PC · Hasta 1.000 productos · Stock · Fiado · Caja del día

**Categoría sugerida:** Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)

**Tipo de entrega:** digital, licencia de software (sin envío físico).

**Plan y precio:** WalQo Permanente, Pago único (sin vencimiento): **$18.100** (te quedan $12.011 después de la comisión; precio de lista $12.000).

**Descripción** (copiar tal cual):

```text
WalQo Permanente es la licencia de pago único del sistema de punto de venta WalQo. Se paga una vez y queda instalada en una PC, sin cuota mensual.

Qué hace:
- Punto de venta con lector de código de barras y atajos de teclado.
- Hasta 1.000 productos con stock, categorías y avisos de mínimo.
- Venta por unidad, por peso (kilo) o por importe.
- Clientes con fiado y cuenta corriente.
- Caja con apertura, cierre y arqueo.
- Resumen del día con cuánto se vendió y dónde entró la plata, y la lista de ventas de hoy.

Qué incluye la licencia permanente:
- Hasta 1.000 productos y ventas sin límite.
- 1 PC, con un usuario administrador y un cajero.
- Rubro General (sirve para cualquier comercio de venta al mostrador).
- Queda en la versión que compraste: no recibe actualizaciones.

Qué no incluye (viene con WalQo Completo, que es mensual): proveedores y compras, gastos, tesorería, reportes por fechas y ganancia (la permanente trae solo el resumen del día), sugerencias, app del celular, tienda web, etiquetas de precio y código de barras, aumento masivo de precios, historial de acciones, factura electrónica de ARCA, Mercado Pago, Tienda Nube, catálogo de productos, segunda computadora, rubros especiales como mesas para restaurantes o venta de celulares por IMEI, y asistencia continua.

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis (hasta 25 productos y 50 ventas por mes), sin perder lo que cargaste.

Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.

Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia permanente. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando. La ayuda para instalarlo está incluida.
```

**Ficha técnica sugerida:**

- Marca: WalQo
- Modelo: WalQo Permanente
- Formato de distribución: Digital
- Tipo de licencia: Permanente
- Duración de la licencia: Permanente
- Sistema operativo: Windows 10, Windows 11
- Cantidad de usuarios/dispositivos: 1 PC
- Idioma: Español
- Tipo de software: Punto de venta y gestión comercial
- Condición del ítem: Nuevo

**Preguntas frecuentes** (para responder rápido en Preguntas):

- **¿Es un pago único?** Sí. Pagás una vez, la instalación y la activación están incluidas, y la licencia no vence. Es para una sola PC.
- **¿Cuántos productos puedo cargar?** Hasta 1.000 productos, con ventas sin límite. Si necesitás más, WalQo Completo no tiene tope.
- **¿Trae reportes, proveedores o gastos?** No. Trae el resumen del día y las ventas de hoy. Reportes por fechas, proveedores, gastos, tesorería, app del celular, tienda web y etiquetas vienen con WalQo Completo.
- **¿Hace factura electrónica?** No. La factura electrónica de ARCA viene con WalQo Completo, que es mensual.
- **¿Recibe actualizaciones?** No, queda en la versión que compraste. Las actualizaciones vienen con los planes mensuales.
- **¿Sirve para mi rubro?** Sirve para cualquier comercio de venta al mostrador con el rubro General. Para restaurante con mesas o venta de celulares por IMEI conviene WalQo Completo.

**Imágenes** (en este orden):

- `general-permanente/01-portada.jpg`
- `general-permanente/02-venta-en-la-caja.jpg`
- `general-permanente/03-cobro-rapido.jpg`
- `general-permanente/04-clientes-con-fiado.jpg`
- `general-permanente/05-tus-productos-ordenados.jpg`
- `general-permanente/06-tu-comercio-en-una-pantalla.jpg`

---

## Para publicarlas solas por la API de Mercado Libre

1. Crear una aplicación en developers.mercadolibre.com.ar con la cuenta vendedora (Mis aplicaciones > Crear). Ahí salen el **Client ID** (App ID) y el **Client Secret**.
2. Cargar una **Redirect URI** con https (por ejemplo una página propia de walqo.pro) y pedir los permisos de publicar y de mensajes/preguntas.
3. Autorizar la cuenta una vez con OAuth: se abre el link de autorización, se acepta y Mercado Libre devuelve un código que se cambia por un access token (dura 6 horas) y un refresh token para renovarlo solo.
4. Con eso un script puede: buscar la categoría (`/sites/MLA/domain_discovery/search`), leer los atributos obligatorios (`/categories/<id>/attributes`), subir las imágenes (`/pictures/items/upload`), crear cada publicación (`POST /items`) y cargar la descripción (`POST /items/<id>/description`). `publicaciones.json` ya tiene título, precio, descripción, atributos y fotos para eso.
5. Después también se puede automatizar: cambiar precios cuando cambie la lista, pausar o activar, avisar de cada venta (notificaciones), mandar el mensaje post-venta con el instalador y la clave, y sugerir respuestas a preguntas frecuentes.

