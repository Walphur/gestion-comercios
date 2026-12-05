/**
 * Publicaciones de Mercado Libre por rubro. Fuente única para publicaciones.md,
 * publicaciones.json y las imágenes (scripts/build-mercadolibre.mjs).
 * Precios: src/config/pricing.ts. Lo que incluye cada plan: src/config/planEntitlements.ts.
 */

export const PLANS = {
  completo: {
    name: "WalQo Completo",
    monthly: 35_000,
    quarter: 94_500,
    annual: 350_000,
    pcs: 2,
  },
  pro: {
    name: "WalQo Pro",
    monthly: 60_000,
    quarter: 162_000,
    annual: 600_000,
    pcs: 3,
  },
  permanente: {
    name: "WalQo Permanente",
    once: 12_000,
    pcs: 1,
  },
};

/**
 * Promo ML: el primer mes de Completo/Pro se publica a un neto chico (colchón ~$50–200).
 * El precio cubre comisión ML + retención aproximada que muestra «Recibís» en el panel.
 * La Permanente no entra (sigue a precio de lista). Apagá `active` para volver al precio normal.
 * Aplicar en vivo: `node scripts/mercadolibre/promo-primer-mes.mjs --apply`
 */
export const ML_FIRST_MONTH_FREE = {
  active: true,
  name: "Primer mes gratis",
  /**
   * Neto mínimo después de comisión + retención (IIBB ~3% que ML muestra en «Recibís»).
   * 100 ≈ colchón seguro; con taxPercent, priceWithFee(100) → $1.800 y Recibís ~$137.
   */
  netTarget: 100,
  /** Precio de lista del mes que se regala (para el copy). */
  listHintCompleto: PLANS.completo.monthly,
  listHintPro: PLANS.pro.monthly,
};

/**
 * Cargo por vender de ML Argentina, publicación Clásica, Computación > Software (MLA1728).
 * 15,5% + costo fijo por unidad según el precio (desde $33.000 no hay costo fijo).
 * Confirmado con la API (/sites/MLA/listing_prices) el 01/12/2026.
 * «Recibís» del panel resta además ~3% (IIBB / retención): a $1.600 daba −$26 aunque
 * «Pagás» coincidía con 15,5%+$1.330. Por eso mlNet incluye taxPercent.
 */
export const ML_FEE = {
  percent: 0.155,
  /** Aprox. de lo que el panel resta además del cargo por vender (IIBB). */
  taxPercent: 0.03,
  fixed: [
    { upTo: 14_999, fee: 1_330 },
    { upTo: 23_999, fee: 2_740 },
    { upTo: 32_999, fee: 3_320 },
    { upTo: Infinity, fee: 0 },
  ],
  source:
    "API listing_prices 01/12/2026 (15,5% + fijo) + ~3% retención/IIBB del panel «Recibís»",
};

export function mlFixedFee(price) {
  return ML_FEE.fixed.find((t) => price <= t.upTo).fee;
}

/** Fracción del precio que queda antes del costo fijo (1 − comisión − retención). */
export function mlKeepRate() {
  return 1 - ML_FEE.percent - (ML_FEE.taxPercent ?? 0);
}

/** Lo que queda después del cargo de ML y la retención que muestra «Recibís». */
export function mlNet(price) {
  return Math.round(price * mlKeepRate() - mlFixedFee(price));
}

/** Precio más bajo (redondeado a centenas) que deja al menos `net` en «Recibís». */
export function priceWithFee(net) {
  const keep = mlKeepRate();
  for (const tier of ML_FEE.fixed) {
    const p = Math.ceil((net + tier.fee) / keep / 100) * 100;
    const prevUpTo = ML_FEE.fixed[ML_FEE.fixed.indexOf(tier) - 1]?.upTo ?? 0;
    if (p > prevUpTo && p <= tier.upTo) return p;
  }
  throw new Error(`Sin precio para neto ${net}`);
}

const fmt = (n) => "$" + n.toLocaleString("es-AR");

const COMPLETO_INCLUYE = `Qué incluye WalQo Completo:
- Ventas, productos, stock, clientes y caja, sin límite.
- 2 computadoras del mismo local, sincronizadas entre sí.
- Factura electrónica de ARCA (con tu CUIT y tu punto de venta habilitado).
- Cobro con QR de Mercado Pago desde la PC y conexión con Tienda Nube.
- Catálogo de unos 200.000 productos con código de barras, para cargar más rápido.
- Carga de compras con una foto de la factura del proveedor.
- Tienda web del local con hasta 4 fotos por producto.
- Gastos, tesorería y reportes con la ganancia real del mes.
- Actualizaciones y asistencia.`;

const PRO_INCLUYE = `Qué incluye WalQo Pro:
- Todo lo de WalQo Completo: ventas, stock, clientes, caja, factura electrónica de ARCA, Mercado Pago, Tienda Nube, catálogo de productos y tienda web.
- 3 computadoras del mismo local, sincronizadas entre sí.
- Presupuestos, turnos, remitos y órdenes de trabajo.
- Los rubros que lo necesitan: supermercado, taller y clínica.
- Actualizaciones y asistencia.`;

const REQUISITOS = `Requisitos:
- PC con Windows 10 u 11 (no funciona en Windows 7 ni en Mac).
- En la computadora funciona sin internet: podés vender y cobrar igual si se corta.
- Internet hace falta para activar la licencia, sincronizar las computadoras, el celular, la tienda web, los turnos online, Mercado Pago y la factura electrónica.`;

/** Gastronomía es solo WalQo Web (navegador); no se vende como instalador de escritorio. */
const REQUISITOS_GASTRO_WEB = `Requisitos:
- WalQo Web en el navegador (Chrome o Firefox actualizados). No es la versión de escritorio para Windows.
- Internet estable en el local: mesas, comandas, cocina, QR y mozos trabajan en la nube.
- Celular o tablet para mozos (navegador; no hace falta descargar una app de tienda).`;

const entrega = (periodo) => `Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo descargar el instalador oficial y tu clave de licencia ${periodo}. Si te trabás con la instalación, te ayudamos por mensaje hasta que quede andando.`;

const entregaWeb = (periodo) => `Cómo es la entrega:
Es un producto digital, no se envía nada físico. Después de la compra te mandamos por la mensajería de Mercado Libre cómo entrar a WalQo Web, activar tu clave de licencia ${periodo} y dejar el local andando. Si te trabás, te ayudamos por mensaje.`;

const pruebaGratis = (topes) =>
  `Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones. Después, si no comprás, sigue en el plan gratis${topes ? ` (${topes})` : ""}, sin perder lo que cargaste.`;

const PERIODO_PRIMER_MES = "por el primer mes";

/** Qué se compra en ML y cómo se sigue después (la renovación se cobra dentro de WalQo). */
const compraYRenovacion = (planKey) => {
  const p = PLANS[planKey];
  if (ML_FIRST_MONTH_FREE.active) {
    return `Promo ${ML_FIRST_MONTH_FREE.name}:
El primer mes de ${p.name} te queda gratis. El precio de esta publicación es solo el cargo de Mercado Libre (no es el valor del mes). Te ayudamos a instalarlo y te pasamos la clave de licencia.

Qué comprás acá:
La instalación, la activación y el primer mes de ${p.name} (promo: vos solo pagás el cargo de Mercado Libre).

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año, al precio normal. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.`;
  }
  return `Qué comprás acá:
La instalación, la activación y el primer mes de ${p.name}. Te ayudamos a dejarlo andando en tu computadora y te pasamos la clave de licencia.

Cómo seguís después del primer mes:
Unos días antes de que se venza, WalQo te avisa en la pantalla. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año. Seguís con la misma clave y todo lo que cargaste. Si no renovás, WalQo pasa solo al plan gratis, con tope de productos y de ventas por mes: no se borra nada de lo que cargaste, y cuando renovás vuelve todo.`;
};

/** Precio publicado (primer mes + cargo de ML) y renovaciones por plan. */
function firstMonthPricing(planKey) {
  const p = PLANS[planKey];
  const promo = ML_FIRST_MONTH_FREE.active;
  const net = promo ? ML_FIRST_MONTH_FREE.netTarget : p.monthly;
  return {
    plan: p.name,
    period: promo
      ? "Primer mes gratis (precio mínimo de publicación; después se renueva desde WalQo)"
      : "Primer mes, con instalación y activación (después se renueva desde WalQo)",
    price: priceWithFee(net),
    net_price: net,
    list_monthly: p.monthly,
    promo: promo ? ML_FIRST_MONTH_FREE.name : null,
    alternatives: [
      { period: "Renovación por mes (desde WalQo)", price: p.monthly },
      { period: "Renovación por 3 meses, 10% menos (desde WalQo)", price: p.quarter },
      { period: "Renovación por 12 meses, pagás 10 (desde WalQo)", price: p.annual },
    ],
    pcs: p.pcs,
  };
}

/** FAQ común sobre renovación / promo del primer mes. */
export function faqRenovacionPrimerMes() {
  if (ML_FIRST_MONTH_FREE.active) {
    return [
      "¿El primer mes es gratis?",
      "Sí. En esta publicación el primer mes te queda gratis: el precio que ves es solo el cargo de Mercado Libre. Después, la renovación se hace desde WalQo al precio normal (por mes, por 3 meses o por año).",
    ];
  }
  return [
    "¿Cómo sigo después del primer mes?",
    "Unos días antes de que se venza, WalQo te avisa. La renovación se hace desde el mismo programa cuando se vence: por mes, por 3 meses o por año. Seguís con la misma clave y todo lo que cargaste. Si no renovás, pasa al plan gratis y no se borra nada de lo que cargaste.",
  ];
}

const COMMON_ATTRS = (plan, pcs, duration) => [
  { id: "BRAND", name: "Marca", value_name: "WalQo" },
  { id: "MODEL", name: "Modelo", value_name: plan },
  { name: "Formato de distribución", value_name: "Digital" },
  { name: "Tipo de licencia", value_name: duration === "Permanente" ? "Permanente" : "Suscripción" },
  { name: "Duración de la licencia", value_name: duration },
  { name: "Sistema operativo", value_name: "Windows 10, Windows 11" },
  { name: "Cantidad de usuarios/dispositivos", value_name: `${pcs} PC${pcs > 1 ? "s" : ""}` },
  { name: "Idioma", value_name: "Español" },
  { name: "Tipo de software", value_name: "Punto de venta y gestión comercial" },
  { name: "Condición del ítem", value_name: "Nuevo" },
];

export const LISTINGS = [
  {
    slug: "kiosco-almacen",
    rubro: "Kiosco / Almacén (con carnicería y fiambrería por kilo)",
    title: "Sistema POS kiosco almacén balanza stock factura ARCA",
    title_alts: [
      "Sistema punto de venta kiosco almacén stock y fiado",
      "Software kiosco almacén POS balanza por kilo y caja",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    // Modelo propio por rubro: con el mismo Modelo, ML junta las publicaciones en un producto de catálogo y compiten entre sí.
    ml_model: "WalQo Completo Kiosco",
    ...firstMonthPricing("completo"),
    cover: {
      headline: "POS para kioscos y almacenes",
      sub: "Caja, balanza por kilo, stock, fiado, factura ARCA y Tienda Nube.",
      modules: ["Caja rápida", "Balanza / por kilo", "Stock y vencimientos", "Fiado", "Factura ARCA", "Tienda web"],
      // Portada ML-safe: evitar pantallas de cobro/Inicio (Mercado Pago = moderación).
      laptop: "cap:kiosco/app-stock.jpg",
    },
    extras: [
      { headline: "Venta en la caja", sub: "Carrito con lector de código de barras.", laptop: "cap:kiosco/app-caja.jpg" },
      { headline: "Cobrás con lo que el cliente quiera", sub: "Efectivo, débito, crédito, transferencia, QR o fiado.", laptop: "cap:kiosco/app-cobrar.jpg" },
      { headline: "Carnicería y fiambres por kilo", sub: "Con la etiqueta de la balanza o por importe: «dame $4.000 de picada».", laptop: "cap:kiosco/app-granel.jpg" },
      { headline: "El fiado de cada cliente, en orden", sub: "Cuenta corriente con lo que debe y lo que fue pagando.", laptop: "cap:kiosco/app-clientes.jpg" },
      { headline: "El día del kiosco en una pantalla", sub: "Ventas, ganancia estimada, caja y lo que falta.", laptop: "cap:kiosco/app-inicio.jpg" },
    ],
    description: `WalQo es un sistema de punto de venta para kioscos y almacenes de barrio. Se instala en la PC del local y sirve para cobrar rápido, llevar el stock y saber cuánta plata entró en el día.

Pensado para kiosco y almacén:
- Cobro con lector de código de barras y atajos de teclado (buscar, cobrar y elegir el medio de pago sin usar el mouse).
- Carnicería, fiambrería o queso por kilo: lee la etiqueta con código de la balanza y trae el peso, o vendés por importe cuando el cliente pide "dame $4.000 de picada".
- Fecha de vencimiento en los productos que la necesitan.
- Fiado y cuenta corriente por cliente: cuánto debe, qué llevó y qué fue pagando.
- Caja con apertura, cierre y arqueo. Efectivo, débito, crédito, transferencia, QR y fiado.
- Aviso de stock bajo en el inicio y pedido al proveedor armado solo, para mandarlo por WhatsApp.
- Resumen del día para mandarte por WhatsApp o imprimir: cuánto se vendió y dónde entró la plata.
- Tienda web del local para que tus clientes te hagan pedidos desde el celular, con retiro o envío.

${COMPLETO_INCLUYE}

${compraYRenovacion("completo")}

${pruebaGratis("hasta 25 productos y 50 ventas por mes")}

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Sirve si tengo balanza en la carnicería?", "Sí. Si la balanza imprime etiqueta con código, la escaneás y entra con el peso. Si no, vendés por kilo o por importe a mano."],
      ["¿Puedo probarlo antes de comprar?", "Sí. Al empezar tenés 30 días con todo. Después queda en el plan gratis con 25 productos y 50 ventas por mes."],
      ["¿Necesito internet para vender?", "No. En la PC vende sin internet. Lo necesitás para activar, sincronizar y facturar."],
      ["¿Hace factura electrónica?", "Sí, WalQo Completo trae la factura electrónica de ARCA. Necesitás tu CUIT y un punto de venta habilitado."],
      ["¿En cuántas computadoras lo uso?", "WalQo Completo es para 2 computadoras del mismo local, sincronizadas."],
    ],
  },
  {
    slug: "supermercado",
    rubro: "Supermercado / Autoservicio",
    title: "Software POS supermercado multi caja balanza stock ARCA",
    title_alts: [
      "Sistema supermercado varias cajas stock facturación",
      "Software punto de venta supermercado balanza y stock",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Pro Supermercado",
    ...firstMonthPricing("pro"),
    cover: {
      headline: "POS para supermercados",
      sub: "Hasta 3 cajas, balanza por kilo, stock, reportes y factura ARCA.",
      modules: ["Multi caja", "Balanza / PLU", "Stock", "Reportes", "Factura ARCA", "Proveedores"],
      laptop: "cap:supermercado/app-stock.jpg",
    },
    extras: [
      { headline: "Venta en cada caja", sub: "Carrito con lector de código de barras.", laptop: "cap:supermercado/app-caja.jpg" },
      { headline: "Cobro rápido en cada caja", sub: "Efectivo, débito, crédito, transferencia y QR.", laptop: "cap:supermercado/app-cobrar.jpg" },
      { headline: "Secciones con balanza", sub: "Carnicería, fiambrería y verdulería por peso o por importe.", laptop: "cap:supermercado/app-granel.jpg" },
      { headline: "Reportes de ventas", sub: "Por fechas, por cajero y con la ganancia.", laptop: "cap:supermercado/app-reportes.jpg" },
      { headline: "El día del súper en una pantalla", sub: "Ventas, ganancia estimada, caja y productos que faltan.", laptop: "cap:supermercado/app-inicio.jpg" },
    ],
    description: `WalQo es un sistema de punto de venta para supermercados, autoservicios y mini-markets. Se instala en las computadoras del local y maneja catálogo grande, varias cajas y las secciones que venden por peso.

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

${PRO_INCLUYE}

El rubro supermercado necesita el plan Pro.

${compraYRenovacion("pro")}

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones de Pro.

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Cuántas cajas puedo tener?", "El plan Pro incluye 3 computadoras del mismo local, sincronizadas."],
      ["¿Funciona con balanza?", "Sí. Lee la etiqueta con código de la balanza (peso o importe) y también podés vender por kilo a mano."],
      ["¿Tengo que cargar todos los productos?", "No. Trae un catálogo de unos 200.000 productos con código de barras y podés importar desde Excel."],
      ["¿Hace factura electrónica?", "Sí, factura electrónica de ARCA con tu CUIT y tu punto de venta."],
      ["¿Si se corta internet sigo vendiendo?", "Sí. Cada PC vende sin internet y sincroniza cuando vuelve."],
    ],
  },
  {
    slug: "gastronomia",
    rubro: "Gastronomía / Restaurante / Bar / Cafetería",
    title: "Sistema restaurante mesas QR comandas cocina en la web",
    title_alts: [
      "Software bar restaurante mesas comandas QR y cocina",
      "Sistema gastronomía mesas mozos QR comandas stock",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Completo Gastronomía",
    ...firstMonthPricing("completo"),
    cover: {
      headline: "Restaurante, bar y cafetería en la web",
      sub: "Mesas, comandas, cocina (KDS), QR de mesa y mozos desde el celular.",
      modules: ["Mesas y sectores", "Comandas", "Cocina / KDS", "QR de mesa", "Mozos móvil", "Caja y propina"],
      laptop: "cap:gastronomia/app-mesas.jpg",
    },
    extras: [
      { headline: "La cuenta de cada mesa", sub: "Comanda por ronda, pre-cuenta, cambio de mesa y cobro en la caja.", laptop: "cap:gastronomia/app-mesa-cuenta.jpg" },
      { headline: "Mostrador, para llevar y delivery", sub: "Carta en la caja, propina al cobrar y ticket de cocina.", laptop: "cap:gastronomia/app-caja.jpg" },
      { headline: "Cobro con propina", sub: "Efectivo, débito, crédito, transferencia o QR.", laptop: "cap:gastronomia/app-cobrar.jpg" },
      { headline: "La carta ordenada", sub: "Productos, insumos, elaborados y combos.", laptop: "cap:gastronomia/app-productos.jpg" },
      { headline: "El día del local en una pantalla", sub: "Ventas, ganancia estimada y caja.", laptop: "cap:gastronomia/app-inicio.jpg" },
    ],
    description: `WalQo es el sistema para restaurantes, bares, cafeterías y casas de comida en WalQo Web: el salón, la cocina y la caja en el navegador, sin instalar programa de escritorio.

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

${COMPLETO_INCLUYE}

${compraYRenovacion("completo")}

${pruebaGratis("hasta 25 productos y 50 ventas por mes, 2 mesas y 1 mozo")}

El QR de la mesa no cobra online: la cuenta se paga en el local.

Importante: el rubro gastronomía corre en WalQo Web. No uses la versión de escritorio para este rubro.

${REQUISITOS_GASTRO_WEB}

${entregaWeb(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Es para la PC de escritorio?", "No. Gastronomía va en WalQo Web (navegador). Mesas, cocina, QR y mozos trabajan en la nube."],
      ["¿Los mozos necesitan descargar una app?", "No. Cada mozo abre su enlace en el navegador del celular y toma la comanda desde ahí."],
      ["¿El cliente puede pagar con el QR de la mesa?", "No, el QR sirve para ver la carta, pedir, llamar al mozo y pedir la cuenta. Se cobra en el local."],
      ["¿Hay pantalla de cocina?", "Sí. La cocina (KDS) muestra los tickets por estación y avisa si se demora."],
      ["¿Cuántas mesas puedo tener?", "Con WalQo Completo, todas las que quieras. En el plan gratis, 2."],
      ["¿Sirve para take away o delivery?", "Sí, la caja tiene mostrador, para llevar y delivery."],
    ],
  },
  {
    slug: "celulares",
    rubro: "Venta de celulares / Electrónica",
    // ML pausó la variante con «tienda» (título/fotos no coinciden). Volver al patrón IMEI/dólar.
    title: "Sistema venta de celulares IMEI garantía stock dólar",
    title_alts: [
      "Software venta celulares IMEI garantía precios dólar",
      "Sistema IMEI celulares stock garantía y precios dólar",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Completo Celulares",
    ...firstMonthPricing("completo"),
    cover: {
      headline: "Venta de celulares con IMEI",
      sub: "IMEI, garantía, dólar, toma de usados, stock y tienda web.",
      modules: ["IMEI / serie", "Garantía", "Precios en USD", "Toma de usados", "Tienda web", "Factura ARCA"],
      laptop: "cap:celulares/app-celulares.jpg",
    },
    extras: [
      { headline: "Buscás un IMEI y ves su historia", sub: "Cuándo entró, a quién se vendió y la garantía.", laptop: "cap:celulares/app-imei.jpg" },
      { headline: "La caja te pide el equipo", sub: "Elegís o escaneás el IMEI y la garantía sale en el ticket.", laptop: "cap:celulares/app-caja-imei.jpg" },
      { headline: "Cobrás como quiera el cliente", sub: "Efectivo, débito, crédito, transferencia o QR.", laptop: "cap:celulares/app-cobrar.jpg" },
      { headline: "Stock de equipos y accesorios", sub: "Con mínimos y aviso de lo que falta.", laptop: "cap:celulares/app-stock.jpg" },
      { headline: "Tu local en una pantalla", sub: "Ventas de hoy, ganancia estimada y stock bajo.", laptop: "cap:celulares/app-inicio.jpg" },
    ],
    description: `WalQo es un sistema de punto de venta para casas de celulares, electrónica y accesorios. Se instala en la PC del local y controla cada equipo por su IMEI.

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

${COMPLETO_INCLUYE}

${compraYRenovacion("completo")}

${pruebaGratis("hasta 25 productos, 10 ventas por mes y 5 equipos")}

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Controla los equipos por IMEI?", "Sí. Cada equipo tiene su IMEI y al venderlo queda la garantía a nombre del cliente."],
      ["¿Los precios se actualizan con el dólar?", "Sí. Elegís dólar blue, oficial o tarjeta automático, o un valor fijo, y le sumás un margen."],
      ["¿Puedo recibir un usado como parte de pago?", "Sí, el usado baja lo que paga el cliente y entra a tu stock con ese costo."],
      ["¿Tiene servicio técnico?", "Las órdenes de reparación vienen con el plan Pro. Esta publicación es WalQo Completo."],
      ["¿Lo puedo probar?", "Sí, 30 días con todo. Después sigue gratis con 5 equipos de prueba."],
    ],
  },
  {
    slug: "taller-mecanico",
    rubro: "Taller mecánico / Tren delantero",
    title: "Software taller mecánico peritaje órdenes y turnos",
    title_alts: [
      "Sistema taller órdenes presupuestos peritaje stock",
      "Software taller mecánico turnero órdenes y stock",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Pro Taller",
    ...firstMonthPricing("pro"),
    cover: {
      headline: "Taller mecánico con peritaje y turnos",
      sub: "Peritaje de ingreso, órdenes por patente, presupuestos, turnero y stock.",
      modules: ["Peritaje", "Órdenes / OT", "Presupuestos", "Turnero", "Repuestos", "Consulta cliente"],
      // ML marcó «fotos no relacionadas» todas las del taller (también sin marcas de autos) y la pausó:
      // portada sin el celular (la patente y el portal oscuro) para que sea distinta de la rechazada.
      laptop: "cap:taller/app-ordenes.jpg",
    },
    extras: [
      { headline: "Cada orden con el auto y el kilometraje", sub: "Repuestos, mano de obra y estado del trabajo.", laptop: "cap:taller/app-orden-detalle.jpg" },
      { headline: "Turnos del taller", sub: "Agenda del día con el vehículo de cada cliente.", laptop: "cap:taller/app-turnos.jpg" },
      { headline: "Stock de repuestos", sub: "Con mínimos y aviso de lo que falta.", laptop: "cap:taller/app-stock.jpg" },
      { headline: "Repuestos y mano de obra", sub: "Los repuestos llevan stock y la mano de obra va como servicio.", laptop: "cap:taller/app-productos.jpg" },
      { headline: "El día del taller en una pantalla", sub: "Ventas, caja y trabajos.", laptop: "cap:taller/app-inicio.jpg" },
    ],
    description: `WalQo es un sistema para talleres mecánicos, de tren delantero y de service. Se instala en la PC del taller y ordena el ingreso, los trabajos, los repuestos y la caja.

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

${PRO_INCLUYE}

El rubro taller necesita el plan Pro.

${compraYRenovacion("pro")}

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones de Pro.

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Tiene peritaje de ingreso?", "Sí. Cargás el checklist del vehículo y, si querés, armás la orden de servicio desde el peritaje."],
      ["¿Guarda el historial de cada auto?", "Sí, por patente, con las órdenes, el kilometraje y los presupuestos."],
      ["¿El cliente puede ver cómo va su auto?", "Sí. Con la patente o el DNI consulta desde el celular sus reparaciones y presupuestos."],
      ["¿Separa repuestos de mano de obra?", "Sí. Los repuestos llevan stock y la mano de obra se carga como servicio."],
      ["¿Qué plan necesito?", "El rubro taller va con WalQo Pro, que incluye 3 computadoras."],
      ["¿Lo puedo probar?", "Sí, 30 días con todas las funciones antes de comprar."],
    ],
  },
  {
    slug: "peluqueria-barberia-estetica",
    rubro: "Peluquería / Barbería / Estética",
    title: "Sistema peluquería barbería turnos online comisiones",
    title_alts: [
      "Software peluquería turnos online agenda y comisiones",
      "Sistema estética barbería turnos online y caja",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Completo Peluquería",
    ...firstMonthPricing("completo"),
    plan_note: "Hasta 2 profesionales: WalQo Completo. Con más de 2 profesionales corresponde WalQo Pro.",
    cover: {
      headline: "Peluquería, barbería y estética",
      sub: "Turnos online, agenda por profesional, cobro desde el turno y comisiones.",
      modules: ["Turnos online", "Agenda", "Comisiones", "Cobro desde turno", "Servicios", "Clientes"],
      laptop: "cap:peluqueria/app-agenda.jpg",
    },
    extras: [
      { headline: "Comisiones de cada profesional", sub: "Un porcentaje por servicios y otro por productos.", laptop: "cap:peluqueria/app-comisiones.jpg" },
      { headline: "Servicios con duración y profesional", sub: "Cada servicio con quién lo hace.", laptop: "cap:peluqueria/app-servicios.jpg" },
      { headline: "Turno nuevo en segundos", sub: "Servicio, profesional y horario libre.", laptop: "cap:peluqueria/app-turno-nuevo.jpg" },
      { headline: "Cobrás desde el turno", sub: "El servicio pasa a la caja con quién atendió.", laptop: "cap:peluqueria/app-cobrar.jpg" },
      { headline: "Clientes con su historial", sub: "Cada cliente con sus visitas.", laptop: "cap:peluqueria/app-clientes.jpg" },
    ],
    description: `WalQo es un sistema para peluquerías, barberías y centros de estética. Se instala en la PC del local y junta los turnos, la caja y las comisiones.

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

${COMPLETO_INCLUYE}

Esta publicación es WalQo Completo, para hasta 2 profesionales.

${compraYRenovacion("completo")}

${pruebaGratis("hasta 5 servicios y 10 ventas por mes")}

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Mis clientes pueden sacar turno solos?", "Sí. El local tiene su página de turnos que se abre en el celular, sin descargar nada."],
      ["Somos 4 peluqueros, ¿me sirve esta publicación?", "Esta es para hasta 2 profesionales. Con más de 2 corresponde WalQo Pro. Consultanos antes de comprar."],
      ["¿Calcula las comisiones?", "Sí, con un porcentaje por servicios y otro por productos para cada profesional."],
      ["¿Los turnos online necesitan la PC prendida?", "No. El turno se guarda en el servidor y baja a la agenda cuando abrís WalQo."],
      ["¿Lo puedo probar?", "Sí, 30 días con todo. Después sigue gratis con 5 servicios y 10 ventas por mes."],
    ],
  },
  {
    slug: "consultorio-clinica",
    rubro: "Consultorio / Clínica",
    title: "Software consultorio agenda turnos pacientes odontograma",
    title_alts: [
      "Sistema clínica agenda turnos pacientes y odontograma",
      "Software consultorio turnos online pacientes odontograma",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ...firstMonthPricing("pro"),
    ml_model: "WalQo Pro Consultorio",
    cover: {
      headline: "Consultorio y clínica chica",
      sub: "Agenda por profesional, turnos online, pacientes y odontograma interno.",
      modules: ["Agenda", "Turnos online", "Pacientes", "Obras sociales", "Odontograma", "Notas internas"],
      laptop: "cap:clinica/app-inicio.jpg",
    },
    extras: [
      { headline: "Turnos del consultorio", sub: "La agenda del día con cada paciente.", laptop: "cap:clinica/app-turnos.jpg" },
      { headline: "La agenda de cada profesional", sub: "Sus turnos del día y una nota interna de cada atención.", laptop: "cap:clinica/app-agenda-profesional.jpg" },
      { headline: "Pacientes con DNI y obra social", sub: "Contacto y datos de cada paciente en un listado.", laptop: "cap:clinica/app-pacientes.jpg" },
      { headline: "Odontograma en la ficha interna", sub: "Un toque cambia el estado de cada diente.", laptop: "cap:clinica/app-ficha.jpg" },
      { headline: "Turno nuevo con servicio y profesional", sub: "Solo aparecen los profesionales que hacen ese servicio.", laptop: "cap:clinica/app-turno-nuevo.jpg" },
    ],
    description: `WalQo es un sistema de turnos y pacientes para consultorios y clínicas chicas. Se instala en la PC de la recepción y ordena la agenda de cada profesional.

Pensado para consultorio:
- Inicio de recepción que muestra a quién llamar, los turnos del día y los servicios con su profesional.
- Agenda por profesional: cada uno ve solo sus turnos y deja una nota interna de la atención.
- Al dar un turno, primero elegís el servicio y después solo aparecen los profesionales que lo hacen. No deja superponer turnos ni darlos fuera del horario de atención.
- Turnos online: los pacientes reservan desde el celular en la página del consultorio, sin descargar nada.
- Pacientes con DNI, contacto, domicilio, fecha de nacimiento y obra social.
- Ficha dental interna con odontograma de adultos.
- Botón para abrir tu sistema de facturas o de recetas, si cargás el enlace.

Importante: WalQo no hace receta electrónica, no es una historia clínica oficial ni liquida obras sociales. La ficha y las notas son de uso interno del consultorio.

${PRO_INCLUYE}

El rubro clínica necesita el plan Pro.

${compraYRenovacion("pro")}

Antes de comprar podés probarlo: al empezar tenés 30 días de prueba con todas las funciones de Pro.

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Hace receta electrónica?", "No. WalQo no hace receta electrónica. Podés cargar el enlace de tu sistema de recetas para abrirlo desde la agenda."],
      ["¿Es una historia clínica?", "No es una historia clínica oficial. Es una ficha y notas internas del consultorio."],
      ["¿Cada profesional tiene su agenda?", "Sí, cada uno ve sus turnos y los servicios que atiende."],
      ["¿Los pacientes pueden pedir turno por internet?", "Sí, desde la página de turnos del consultorio en el celular."],
      ["¿Qué plan necesito?", "El rubro clínica va con WalQo Pro, que incluye 3 computadoras."],
    ],
  },
  {
    slug: "verduleria",
    rubro: "Verdulería / Frutería",
    title: "Sistema POS verdulería balanza por kilo stock y fiado",
    title_alts: [
      "Software verdulería frutería venta por kilo y caja",
      "Sistema punto de venta verdulería balanza y stock",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Completo Verdulería",
    ...firstMonthPricing("completo"),
    cover: {
      headline: "POS para verdulerías y fruterías",
      sub: "Por kilo o por importe, balanza, stock en kilos, fiado y tienda web.",
      modules: ["Por kilo / importe", "Balanza", "Stock en kg", "Fiado", "Tienda web", "Factura ARCA"],
      laptop: "cap:verduleria/app-stock.jpg",
    },
    extras: [
      { headline: "Venta en la caja", sub: "Frutas y verduras por kilo en el carrito.", laptop: "cap:verduleria/app-caja.jpg" },
      { headline: "Por kilo o por importe", sub: "«Dame $3.000 de frutillas» y WalQo calcula los kilos.", laptop: "cap:verduleria/app-granel.jpg" },
      { headline: "Cobrás con QR, débito o efectivo", sub: "Y también fiado a los clientes de siempre.", laptop: "cap:verduleria/app-cobrar.jpg" },
      { headline: "Fiado de los clientes de siempre", sub: "Cuenta corriente de cada cliente.", laptop: "cap:verduleria/app-clientes.jpg" },
      { headline: "Las ventas del día de un vistazo", sub: "Cuánto vendiste, la ganancia estimada y lo que falta.", laptop: "cap:verduleria/app-inicio.jpg" },
    ],
    description: `WalQo es un sistema de punto de venta para verdulerías y fruterías. Se instala en la PC del local y está armado para vender por peso.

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

${COMPLETO_INCLUYE}

${compraYRenovacion("completo")}

${pruebaGratis("hasta 25 productos y 50 ventas por mes")}

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Puedo vender por importe?", "Sí. Ponés cuánto quiere gastar el cliente y WalQo calcula los kilos."],
      ["¿Funciona con mi balanza?", "Si tu balanza imprime etiqueta con código, la escaneás y entra el peso. Si no, cargás el peso a mano."],
      ["¿Necesito internet?", "No para vender. Sí para activar, sincronizar y la tienda web."],
      ["¿Lo puedo probar?", "Sí, 30 días con todo. Después queda en el plan gratis con 25 productos y 50 ventas por mes."],
    ],
  },
  {
    slug: "pet-shop",
    rubro: "Pet shop / Forrajería",
    title: "Sistema POS pet shop forrajería stock por kilo y caja",
    title_alts: [
      "Software pet shop forrajería alimento suelto y caja",
      "Sistema punto de venta pet shop stock y caja",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Completo Pet Shop",
    ...firstMonthPricing("completo"),
    cover: {
      headline: "POS para pet shops y forrajerías",
      sub: "Alimento suelto por kilo, bolsas, accesorios, vencimientos y caja.",
      modules: ["Suelto por kilo", "Bolsas / SKU", "Vencimientos", "Fiado", "Tienda web", "Factura ARCA"],
      laptop: "cap:petshop/app-stock.jpg",
    },
    extras: [
      { headline: "Venta en la caja", sub: "Bolsas, suelto y accesorios en el carrito.", laptop: "cap:petshop/app-caja.jpg" },
      { headline: "Alimento suelto por kilo o por importe", sub: "«Dame $10.000 de alimento» y WalQo calcula los kilos.", laptop: "cap:petshop/app-granel.jpg" },
      { headline: "Cobro rápido", sub: "Efectivo, débito, crédito, transferencia, QR o fiado.", laptop: "cap:petshop/app-cobrar.jpg" },
      { headline: "Clientes con cuenta corriente", sub: "Lo que debe cada cliente.", laptop: "cap:petshop/app-clientes.jpg" },
      { headline: "Tu negocio en una pantalla", sub: "Ventas de hoy, ganancia estimada y stock bajo.", laptop: "cap:petshop/app-inicio.jpg" },
    ],
    description: `WalQo es un sistema de punto de venta para pet shops, forrajerías y veterinarias con venta al mostrador. Se instala en la PC del local.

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

${COMPLETO_INCLUYE}

${compraYRenovacion("completo")}

${pruebaGratis("hasta 25 productos y 50 ventas por mes")}

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Puedo vender alimento suelto?", "Sí, por kilo o por importe, y descuenta del stock en kilos."],
      ["¿Tiene turnos para peluquería canina?", "Los turnos vienen con el plan Pro. Esta publicación es WalQo Completo."],
      ["¿Controla vencimientos?", "Sí, podés cargar la fecha de vencimiento en los productos que la llevan."],
      ["¿Lo puedo probar?", "Sí, 30 días con todo. Después queda en el plan gratis con 25 productos y 50 ventas por mes."],
    ],
  },
  {
    slug: "ferreteria",
    rubro: "Ferretería / Repuestos",
    title: "Sistema POS ferretería stock factura ARCA y caja",
    title_alts: [
      "Software ferretería stock por metro kilo y facturación",
      "Sistema punto de venta ferretería stock y proveedores",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Completo Ferretería",
    ...firstMonthPricing("completo"),
    cover: {
      headline: "POS para ferreterías y repuestos",
      sub: "Unidad, kilo o metro, stock, proveedores, factura ARCA y caja.",
      modules: ["Unidad / kg / m", "SKU y barras", "Proveedores", "Cuenta corriente", "Factura ARCA", "Reportes"],
      laptop: "cap:ferreteria/app-productos.jpg",
    },
    extras: [
      { headline: "Venta en la caja", sub: "Por unidad, kilo o metro en el carrito.", laptop: "cap:ferreteria/app-caja.jpg" },
      { headline: "Cobro con cualquier medio de pago", sub: "Efectivo, débito, crédito, transferencia, QR o cuenta corriente.", laptop: "cap:ferreteria/app-cobrar.jpg" },
      { headline: "Muchos artículos ordenados", sub: "Código de barras, SKU y categorías.", laptop: "cap:ferreteria/app-productos.jpg" },
      { headline: "Reportes de ventas", sub: "Por fechas y por cajero, con la ganancia.", laptop: "cap:ferreteria/app-reportes.jpg" },
      { headline: "Tu ferretería en una pantalla", sub: "Ventas de hoy, ganancia estimada y lo que falta.", laptop: "cap:ferreteria/app-inicio.jpg" },
    ],
    description: `WalQo es un sistema de punto de venta para ferreterías, pinturerías y casas de repuestos. Se instala en la PC del local y maneja muchos artículos sin complicarse.

Pensado para ferretería:
- Venta por unidad, kilo, metro, litro o caja: cable por metro, tornillos por kilo, pintura por unidad.
- Código de barras y código interno (SKU), con búsqueda rápida por nombre o código.
- Importación de productos desde Excel y carga de compras con una foto de la factura del proveedor.
- Proveedores con cuenta corriente: compras a cuenta, pagos y deuda al día.
- Pedido de reposición armado con lo que está bajo el mínimo, para mandar por WhatsApp.
- Clientes con cuenta corriente.
- Caja con apertura y cierre, gastos, tesorería y reportes por fechas y por cajero.

Los presupuestos y remitos para obras vienen con el plan Pro.

${COMPLETO_INCLUYE}

${compraYRenovacion("completo")}

${pruebaGratis("hasta 25 productos y 50 ventas por mes")}

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Puedo vender por metro?", "Sí, por metro, kilo, litro, unidad o caja."],
      ["¿Puedo pasar mis productos desde un Excel?", "Sí, WalQo importa productos desde Excel."],
      ["¿Hace presupuestos?", "Los presupuestos y remitos vienen con el plan Pro. Esta publicación es WalQo Completo."],
      ["¿Hace factura electrónica?", "Sí, factura electrónica de ARCA con tu CUIT y tu punto de venta."],
    ],
  },
  {
    slug: "ropa-indumentaria",
    rubro: "Ropa / Indumentaria / Calzado",
    title: "Software POS ropa talles colores stock Tienda Nube",
    title_alts: [
      "Sistema indumentaria talles colores stock y facturación",
      "Software punto de venta ropa talles colores ARCA",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    ml_model: "WalQo Completo Indumentaria",
    ...firstMonthPricing("completo"),
    cover: {
      headline: "POS para ropa e indumentaria",
      sub: "Talles y colores con stock, factura ARCA, Tienda Nube y tienda web.",
      modules: ["Talle × color", "Stock por variante", "Factura ARCA", "Tienda Nube", "Tienda web", "Caja"],
      laptop: "cap:ropa/app-variantes.jpg",
    },
    extras: [
      { headline: "La caja te pide talle y color", sub: "Ves el stock de cada combinación antes de vender.", laptop: "cap:ropa/app-variantes.jpg" },
      { headline: "Venta en la caja", sub: "Cada prenda con su talle y color en el carrito.", laptop: "cap:ropa/app-caja.jpg" },
      { headline: "Cobrás como quiera el cliente", sub: "Efectivo, débito, crédito, transferencia o QR.", laptop: "cap:ropa/app-cobrar.jpg" },
      { headline: "Tus productos ordenados", sub: "Categorías, precios y variantes en un listado.", laptop: "cap:ropa/app-productos.jpg" },
      { headline: "Tu tienda en una pantalla", sub: "Ventas de hoy, ganancia estimada y stock bajo.", laptop: "cap:ropa/app-inicio.jpg" },
    ],
    description: `WalQo es un sistema de punto de venta para tiendas de ropa, indumentaria y calzado. Se instala en la PC del local y lleva el stock de cada talle y color.

Pensado para indumentaria:
- Cada prenda con sus variantes de talle y color, y el stock de cada combinación.
- En la caja elegís la variante y ves cuántas quedan; las que no tienen stock no se pueden vender.
- Código de barras, categorías y precio por prenda.
- Clientes con cuenta corriente.
- Tienda web del local con hasta 4 fotos por producto, para que te pidan desde el celular.
- Conexión con Tienda Nube si ya vendés online.
- Caja con apertura y cierre, gastos, tesorería y reportes con la ganancia real.

${COMPLETO_INCLUYE}

${compraYRenovacion("completo")}

${pruebaGratis("hasta 25 productos y 50 ventas por mes")}

${REQUISITOS}

${entrega(PERIODO_PRIMER_MES)}`,
    faq: [
      faqRenovacionPrimerMes(),
      ["¿Maneja talles y colores?", "Sí, cada prenda tiene sus variantes y cada una su propio stock."],
      ["¿Se conecta con Tienda Nube?", "Sí, WalQo Completo incluye la conexión con Tienda Nube."],
      ["¿Puedo tener fotos de las prendas en la web?", "Sí, la tienda web muestra hasta 4 fotos por producto."],
      ["¿Lo puedo probar?", "Sí, 30 días con todo. Después queda en el plan gratis con 25 productos y 50 ventas por mes."],
    ],
  },
  {
    slug: "general-permanente",
    rubro: "Comercio en general (licencia permanente, pago único)",
    title: "Sistema POS licencia permanente stock caja una PC",
    title_alts: [
      "Software punto de venta pago único stock y caja",
      "Sistema punto de venta licencia permanente sin cuota",
    ],
    category_hint: "Computación > Software > Gestión comercial / Otros (confirmar con el predictor de categorías)",
    plan: PLANS.permanente.name,
    period: "Pago único (sin vencimiento)",
    price: priceWithFee(PLANS.permanente.once),
    net_price: PLANS.permanente.once,
    alternatives: [],
    pcs: 1,
    cover: {
      headline: "POS con licencia permanente",
      sub: "Pago único, una PC: ventas, stock, clientes con fiado y caja.",
      modules: ["Pago único", "1 PC", "Hasta 1.000 productos", "Stock", "Fiado", "Caja del día"],
      laptop: "cap:general/app-stock.jpg",
    },
    extras: [
      { headline: "Venta en la caja", sub: "Carrito con lector de código de barras.", laptop: "cap:general/app-caja.jpg" },
      { headline: "Cobro rápido", sub: "Efectivo, débito, crédito, transferencia, QR o fiado.", laptop: "cap:general/app-cobrar.jpg" },
      { headline: "Clientes con fiado", sub: "Cuenta corriente de cada cliente.", laptop: "cap:general/app-clientes.jpg" },
      { headline: "Tus productos ordenados", sub: "Categorías, precios y stock en un listado.", laptop: "cap:general/app-productos.jpg" },
      { headline: "Tu comercio en una pantalla", sub: "Ventas de hoy, caja y stock bajo.", laptop: "cap:general/app-inicio.jpg" },
    ],
    description: `WalQo Permanente es la licencia de pago único del sistema de punto de venta WalQo. Se paga una vez y queda instalada en una PC, sin cuota mensual.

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

${pruebaGratis("hasta 25 productos y 50 ventas por mes")}

${REQUISITOS}

${entrega("permanente")} La ayuda para instalarlo está incluida.`,
    faq: [
      ["¿Es un pago único?", "Sí. Pagás una vez, la instalación y la activación están incluidas, y la licencia no vence. Es para una sola PC."],
      ["¿Cuántos productos puedo cargar?", "Hasta 1.000 productos, con ventas sin límite. Si necesitás más, WalQo Completo no tiene tope."],
      ["¿Trae reportes, proveedores o gastos?", "No. Trae el resumen del día y las ventas de hoy. Reportes por fechas, proveedores, gastos, tesorería, app del celular, tienda web y etiquetas vienen con WalQo Completo."],
      ["¿Hace factura electrónica?", "No. La factura electrónica de ARCA viene con WalQo Completo, que es mensual."],
      ["¿Recibe actualizaciones?", "No, queda en la versión que compraste. Las actualizaciones vienen con los planes mensuales."],
      ["¿Sirve para mi rubro?", "Sirve para cualquier comercio de venta al mostrador con el rubro General. Para restaurante con mesas o venta de celulares por IMEI conviene WalQo Completo."],
    ],
  },
];

export function formatPrice(n) {
  return fmt(n);
}

export function attributesFor(l) {
  const duration = l.plan === PLANS.permanente.name ? "Permanente" : "1 mes (después se renueva desde WalQo)";
  return COMMON_ATTRS(l.ml_model ?? l.plan, l.pcs, duration);
}
