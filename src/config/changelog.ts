import type { FeatureFlags } from "../types";
import { usesCuentaCorrienteLabel } from "./creditLabels";

export type ChangeKind = "nuevo" | "mejora" | "arreglo";

export interface ChangeItem {
  kind: ChangeKind;
  /** Una frase, en palabras del comercio. Nada técnico. */
  text: string;
  /** Pantalla para probarlo. */
  to?: string;
  when?: (ctx: ChangeContext) => boolean;
}

export interface ReleaseNote {
  version: string;
  date: string;
  items: ChangeItem[];
}

export interface ChangeContext {
  rubroId: string;
  features: FeatureFlags;
}

export const CHANGE_KIND_LABEL: Record<ChangeKind, string> = {
  nuevo: "Nuevo",
  mejora: "Mejora",
  arreglo: "Arreglo",
};

const withSuppliers = (ctx: ChangeContext) => ctx.features.stock && ctx.rubroId !== "clinica";
const notClinic = (ctx: ChangeContext) => ctx.rubroId !== "clinica";
const withStore = (ctx: ChangeContext) =>
  ctx.features.pos && !["taller", "estetica", "clinica"].includes(ctx.rubroId);

/**
 * Lo nuevo de cada versión, la más reciente primero.
 * Al publicar, agregá arriba la versión que va a salir (la que sigue a package.json).
 */
export const CHANGELOG: ReleaseNote[] = [
  {
    version: "1.4.5",
    date: "2027-01-01",
    items: [
      {
        kind: "arreglo",
        text: "Al buscar un producto por el nombre, la lista vuelve a mostrar lo que corresponde.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.4.4",
    date: "2026-12-31",
    items: [
      {
        kind: "mejora",
        text: "Los fuegos artificiales de Año Nuevo se abren y se mueven en Inicio.",
        to: "/",
      },
      {
        kind: "mejora",
        text: "La primera vez que aparecen, suena un estallido corto.",
        to: "/",
      },
    ],
  },
  {
    version: "1.4.3",
    date: "2026-12-31",
    items: [
      {
        kind: "arreglo",
        text: "En la web ya se pueden quitar muchos productos juntos.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.4.2",
    date: "2026-12-31",
    items: [
      {
        kind: "arreglo",
        text: "La comanda, la pre-cuenta y el ticket salen en el rollo cuando la impresora térmica lo permite.",
        to: "/pos",
      },
      {
        kind: "arreglo",
        text: "En Inicio, los fuegos artificiales de Año Nuevo se ven aunque Windows tenga las animaciones apagadas.",
        to: "/",
      },
    ],
  },
  {
    version: "1.4.1",
    date: "2026-12-31",
    items: [
      {
        kind: "mejora",
        text: "En Inicio, Año Nuevo se ve dorado, con fuegos artificiales suaves y el logo Q sin gorro. Se puede apagar igual que antes.",
        to: "/",
      },
      {
        kind: "arreglo",
        text: "Al importar el listado de inventario, los productos entran con su nombre, código, precio y stock. Ya no quedan todos los datos pegados en el nombre.",
        to: "/productos",
      },
      {
        kind: "arreglo",
        text: "El Excel de productos sale listo para volver a importarlo: cada dato en su columna, con código, SKU, precio, stock y unidad.",
        to: "/productos",
      },
      {
        kind: "arreglo",
        text: "En la comanda de cocina se leen bien Cant. e Ítem. Ya no quedan en gris sobre la barra azul.",
        to: "/pos",
      },
    ],
  },
  {
    version: "1.4.0",
    date: "2026-12-31",
    items: [
      {
        kind: "mejora",
        text: "Al cargar una compra o buscar un producto, también podés usar el SKU o el PLU, no solo el nombre o el código de barras.",
        to: "/stock",
      },
    ],
  },
  {
    version: "1.3.100",
    date: "2026-12-30",
    items: [
      {
        kind: "mejora",
        text: "En Productos, el código de barras, el SKU y el PLU no se pueden repetir. Si ponés uno que ya existe, se cargan todos los datos. El botón Limpiar deja el formulario vacío para crear otro.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.3.99",
    date: "2026-12-30",
    items: [
      {
        kind: "mejora",
        text: "En Cambios se ve el costo y el precio de cada prenda. Si no valen lo mismo, se cobra o se devuelve la diferencia y queda en la caja.",
        to: "/cambios",
        when: (ctx) => ctx.rubroId === "ropa",
      },
    ],
  },
  {
    version: "1.3.98",
    date: "2026-12-29",
    items: [
      {
        kind: "nuevo",
        text: "En ropa, Cambios mueve el stock al escanear la prenda que vuelve y la que se lleva.",
        to: "/cambios",
        when: (ctx) => ctx.rubroId === "ropa",
      },
      {
        kind: "mejora",
        text: "En Facturación ya no hay que elegir Homologación o Producción: WalQo se conecta a ARCA para facturar.",
        to: "/admin?section=arca",
      },
      {
        kind: "arreglo",
        text: "Al abrir WalQo vuelven a aparecer los empleados para entrar con tu PIN.",
      },
      {
        kind: "arreglo",
        text: "Si ARCA rechaza el punto de venta, Facturación lo dice claro y no pide cambiar el certificado.",
        to: "/facturacion",
      },
    ],
  },
  {
    version: "1.3.97",
    date: "2026-12-29",
    items: [
      {
        kind: "arreglo",
        text: "En Facturación podés volver a generar el pedido de ARCA y cargar un certificado nuevo, aunque ya hubiera uno guardado.",
        to: "/admin?section=arca",
      },
      {
        kind: "mejora",
        text: "En Facturación ya no está el modo simulación: WalQo se conecta directo a ARCA.",
        to: "/admin?section=arca",
      },
    ],
  },
  {
    version: "1.3.96",
    date: "2026-12-28",
    items: [
      {
        kind: "nuevo",
        text: "En Reportes, la hoja Despacho muestra lo que salió en la semana o el mes: precio de venta, costo y ganancia, aunque esté en cuenta corriente.",
        to: "/reportes",
        when: (ctx) => ctx.features.reports,
      },
      {
        kind: "nuevo",
        text: "Si activás Acopio en Configuración, el cliente puede pagar y dejar la mercadería. El stock baja cuando se la lleva.",
        to: "/admin",
        when: (ctx) => ctx.features.pos && ctx.features.stock,
      },
    ],
  },
  {
    version: "1.3.95",
    date: "2026-12-28",
    items: [
      {
        kind: "nuevo",
        text: "En el punto de venta podés cobrar un artículo escribiendo el nombre y el precio, sin cargarlo antes en Productos.",
        to: "/pos",
        when: (ctx) => ctx.features.pos,
      },
    ],
  },
  {
    version: "1.3.94",
    date: "2026-12-27",
    items: [
      {
        kind: "nuevo",
        text: "Desde Configuración podés activar que en cada transferencia se elija a qué cuenta entró la plata, y verlo separado por banco en los resúmenes.",
        to: "/admin?section=business",
        when: (ctx) => ctx.features.pos,
      },
      {
        kind: "nuevo",
        text: "Si cobrás con Sanluiseña, ya podés sumarla como medio de pago desde Configuración.",
        to: "/admin?section=business",
        when: (ctx) => ctx.features.pos,
      },
      {
        kind: "arreglo",
        text: "El estado de cuenta, los tickets y los resúmenes ahora dicen siempre «cuenta corriente».",
        to: "/clientes",
        when: (ctx) => usesCuentaCorrienteLabel(ctx.rubroId),
      },
    ],
  },
  {
    version: "1.3.93",
    date: "2026-12-23",
    items: [
      {
        kind: "nuevo",
        text: "Al facturar a consumidor final podés cargar el DNI sin dar de alta al cliente.",
        to: "/pos",
      },
      {
        kind: "nuevo",
        text: "Si cobrás con cheque, lo activás en Configuración. Ahí cargás banco, número y fecha de pago, y la app avisa cuando se acerca el día de cobrarlo.",
        to: "/admin?section=business",
      },
    ],
  },
  {
    version: "1.3.92",
    date: "2026-12-18",
    items: [
      {
        kind: "mejora",
        text: "El PDF de la orden de servicio ahora muestra solo el QR, los datos del vehículo y el detalle de trabajos, repuestos y valores, sin el texto largo del peritaje ni las notas internas",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "Al escanear o imprimir desde el QR del vehículo, el cliente ve la orden de servicio junto al peritaje en formato visual (verde bien, amarillo a revisar, rojo mal estado)",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "arreglo",
        text: "Los peritajes cargados desde el celular ya no llenan las notas internas ni el detalle de la orden con texto repetido",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.91",
    date: "2026-12-18",
    items: [
      {
        kind: "mejora",
        text: "El punto de venta responde más rápido al escanear, buscar productos y confirmar el cobro, sobre todo en computadoras más lentas",
        to: "/pos",
        when: withStore,
      },
    ],
  },
  {
    version: "1.3.90",
    date: "2026-12-15",
    items: [
      {
        kind: "arreglo",
        text: "En Resultado, el costo de lo vendido ya no cuenta una bolsa entera cuando vendés suelto por kilo",
        to: "/reportes",
        when: withStore,
      },
    ],
  },
  {
    version: "1.3.89",
    date: "2026-12-14",
    items: [
      {
        kind: "arreglo",
        text: "Al escanear el QR del vehículo ya se ve el peritaje (aceites, amortiguadores y estado) arriba de la orden de trabajo.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "El PDF de la orden ahora incluye el resumen técnico del peritaje vinculado.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.88",
    date: "2026-12-14",
    items: [
      {
        kind: "nuevo",
        text: "Podés poner garantía en meses a cada producto o repuesto; sale debajo del ítem en el ticket y en el PDF de la orden.",
        to: "/productos",
      },
      {
        kind: "nuevo",
        text: "En Funciones adicionales hay un valor por defecto de garantía para productos nuevos (después lo cambiás en cada uno).",
        to: "/admin?section=features",
      },
      {
        kind: "nuevo",
        text: "En Productos podés seleccionar varios (por ejemplo todos los frenos) y ponerles la misma garantía de una sola vez.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.3.87",
    date: "2026-12-14",
    items: [
      {
        kind: "nuevo",
        text: "En Caja podés elegir cómo marcar las cuentas corrientes en rojo: si no saldaron en 30 días, o si no hubo ningún cobro en 30 días.",
        to: "/admin?section=cash",
        when: notClinic,
      },
      {
        kind: "mejora",
        text: "En el historial del QR del taller, los precios se ven los primeros 30 días del trabajo y después se ocultan solos.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "El QR de la historia clínica del vehículo ahora sale al principio del PDF de la orden.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.85",
    date: "2026-12-11",
    items: [
      {
        kind: "mejora",
        text: "Las páginas de términos, privacidad y política de cookies ahora son más claras y se abren directo desde Configuración.",
        to: "/admin",
      },
      {
        kind: "mejora",
        text: "Respetamos tu elección de cookies al registrar el origen de tu cuenta desde walqo.pro.",
      },
    ],
  },
  {
    version: "1.3.84",
    date: "2026-12-11",
    items: [
      {
        kind: "nuevo",
        text: "En talleres con portal del cliente activado, cada orden imprime un QR y permite enviar por WhatsApp el acceso directo a la historia clínica del vehículo.",
        to: "/ordenes",
      },
      {
        kind: "mejora",
        text: "La historia pública del vehículo en walqo.pro/taller ahora se consulta con patente y código de orden y muestra trabajos y detalle técnico del peritaje sin precios ni datos personales.",
        to: "/admin",
      },
      {
        kind: "arreglo",
        text: "Corregimos los adornos navideños para que no interfieran con la pantalla al trabajar.",
      },
    ],
  },
  {
    version: "1.3.83",
    date: "2026-12-10",
    items: [
      {
        kind: "mejora",
        text: "En Clientes, las cuentas que deben hace 30 días o más aparecen en rojo para recordar el cobro.",
        to: "/clientes",
      },
      {
        kind: "arreglo",
        text: "En Órdenes de servicio podés cobrar trabajos aunque estén sin autorizar, como antes.",
        to: "/ordenes",
      },
      {
        kind: "nuevo",
        text: "En la caja podés tener hasta cuatro ventas abiertas a la vez y pasar de una a otra sin perder lo cargado.",
        to: "/pos",
        when: (ctx) => ctx.features.pos,
      },
    ],
  },
  {
    version: "1.3.82",
    date: "2026-12-09",
    items: [
      {
        kind: "mejora",
        text: "Agregamos un acceso rápido de pinito al lado del botón de tema claro/oscuro en la barra lateral para prender o apagar la temática navideña en un clic.",
      },
    ],
  },
  {
    version: "1.3.81",
    date: "2026-12-09",
    items: [
      {
        kind: "nuevo",
        text: "Sumamos la temática navideña opcional para diciembre: detalles en las esquinas, logo de temporada y saludo en Inicio.",
        to: "/",
      },
      {
        kind: "mejora",
        text: "Podés activarla o desactivarla cuando quieras en Configuración → Apariencia.",
        to: "/admin/apariencia",
      },
    ],
  },
  {
    version: "1.3.80",
    date: "2026-12-09",
    items: [
      {
        kind: "arreglo",
        text: "En el celular, la venta muestra los productos en una sola columna sin cortar nombres ni precios.",
        to: "/pos",
        when: withStore,
      },
    ],
  },
  {
    version: "1.3.79",
    date: "2026-12-07",
    items: [
      {
        kind: "mejora",
        text: "El administrador puede borrar un turno cerrado aunque tenga ventas en cuenta corriente: devuelve el stock y revierte solo el saldo de esas ventas sin tocar lo anterior.",
        to: "/caja",
      },
      {
        kind: "arreglo",
        text: "En el celular, los títulos de frenos y de cada rueda se leen bien en modo oscuro, y el reloj de combustible ya no se deforma.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "El PDF de la orden de servicio ordena los detalles de pericia sin repetir observaciones e incluye el croquis del vehículo solo cuando hay marcas registradas.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.78",
    date: "2026-12-07",
    items: [
      {
        kind: "nuevo",
        text: "En Configuración podés elegir qué secciones salen en el peritaje (tren, frenos, fluidos, tablero o estado general).",
        to: "/admin?section=features",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "El tren del peritaje suma piezas que faltaban y permite marcar lado, tipo de falla y una nota corta por pieza.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.77",
    date: "2026-12-07",
    items: [
      {
        kind: "mejora",
        text: "En el resumen del peritaje se ven primero lo urgente y lo pendiente, y desde ahí se puede volver a completar un paso.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.76",
    date: "2026-12-07",
    items: [
      {
        kind: "mejora",
        text: "En el paso Estado general del peritaje, el inventario, las llantas y las fallas de neumático se marcan con botones claros al tacto.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.75",
    date: "2026-12-06",
    items: [
      {
        kind: "mejora",
        text: "En el paso Tablero del peritaje, el ABS y los testigos se marcan con botones grandes que caben en el celular.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.74",
    date: "2026-12-06",
    items: [
      {
        kind: "mejora",
        text: "En el peritaje del celular, Fluidos, Tablero, Estado general y Resumen quedan más claros y cómodos al tacto.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.73",
    date: "2026-12-05",
    items: [
      {
        kind: "arreglo",
        text: "En el peritaje del celular, el deslizador de desgaste vuelve a responder al dedo y los lados se muestran como Izq/Der para que entren en pantalla.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.72",
    date: "2026-12-05",
    items: [
      {
        kind: "mejora",
        text: "En el peritaje del celular, el menú inferior se oculta para dejar más espacio; el desgaste se marca con un deslizador y el combustible solo con el reloj o la barra.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "Tren delantero, frenos y tren trasero quedan separados, con lado izquierdo/derecho claro y el croquis de carrocería actualizado.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "arreglo",
        text: "Al editar un daño en el croquis, la lista de marcas sigue visible y el texto dice Rayón (no «Rayons»).",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.71",
    date: "2026-12-05",
    items: [
      {
        kind: "mejora",
        text: "En el peritaje, el croquis de daños usa el plano del taller con las cinco vistas y las marcas se siguen tocando igual.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "El reloj de combustible, las observaciones y el tablero del celular se ven más claros, sin tapar títulos ni botones.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "arreglo",
        text: "Si el tablero del celular no carga, ahora avisa el error y deja reintentar (ya no queda colgado en «Cargando…»).",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.70",
    date: "2026-12-05",
    items: [
      {
        kind: "arreglo",
        text: "Los empleados ya no ven el costo en Productos.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.3.69",
    date: "2026-12-05",
    items: [
      {
        kind: "mejora",
        text: "En el peritaje, los componentes se marcan por lado: izquierdo, derecho o ambos (incluye parrillas de suspensión).",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "En la orden de servicio, la autorización y el estado de cada trabajo quedan en selectores simples, sin tantas etiquetas.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "arreglo",
        text: "Al imprimir la orden o el presupuesto, las observaciones salen solo con el texto para el cliente (sin datos internos) y sin «(mano de obra)» en cada ítem, con letra más grande.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.68",
    date: "2026-12-04",
    items: [
      {
        kind: "arreglo",
        text: "En Productos, «Seleccionar todos» marca el catálogo completo (todas las páginas), no solo la página actual.",
        to: "/productos",
      },
      {
        kind: "mejora",
        text: "El listado de inventario en PDF y Excel muestra el precio por kg suelto, además del precio de la bolsa.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.3.67",
    date: "2026-12-04",
    items: [
      {
        kind: "mejora",
        text: "El croquis del auto ahora usa dibujos técnicos más claros en las cinco vistas para marcar rayones y golpes.",
        to: "/ordenes",
      },
      {
        kind: "mejora",
        text: "El nivel de combustible se marca con un reloj o una barra, a elección, en PC y en el celular.",
        to: "/ordenes",
      },
      {
        kind: "arreglo",
        text: "En la app del celular, Entrar con el código vuelve a funcionar.",
        to: "/configuracion",
      },
    ],
  },
  {
    version: "1.3.66",
    date: "2026-12-04",
    items: [
      {
        kind: "mejora",
        text: "En el celular, el peritaje del taller queda más claro y ordenado: pasos fáciles de seguir y pantallas que no se pisan entre sí.",
        to: "/ordenes",
      },
      {
        kind: "mejora",
        text: "El croquis del auto ahora tiene cinco vistas (frente, arriba, atrás e laterales) para marcar rayones y golpes con más precisión.",
        to: "/ordenes",
      },
      {
        kind: "arreglo",
        text: "En el ingreso del taller desde el celular, el título, el progreso y los botones ya no se superponen en pantallas chicas.",
        to: "/ordenes",
      },
    ],
  },
  {
    version: "1.3.65",
    date: "2026-12-04",
    items: [
      {
        kind: "mejora",
        text: "El peritaje del taller se ve más claro y profesional: pasos ordenados, croquis más legible y resumen fácil de revisar antes de guardar.",
        to: "/ordenes",
      },
      {
        kind: "mejora",
        text: "En el celular del taller, el ingreso por pasos (vehículo, tren, fluidos, tablero y general) queda más cómodo de completar en pantalla chica.",
        to: "/ordenes",
      },
    ],
  },
  {
    version: "1.3.64",
    date: "2026-12-04",
    items: [
      {
        kind: "arreglo",
        text: "En el celular, al marcar un rayón o golpe en el croquis del auto queda una sola marca y la pantalla ya no salta arriba.",
        to: "/ordenes",
      },
      {
        kind: "mejora",
        text: "El croquis del ingreso del taller se ve más claro, como la hoja de recepción en papel (frente, atrás y laterales).",
        to: "/ordenes",
      },
    ],
  },
  {
    version: "1.3.63",
    date: "2026-12-04",
    items: [
      {
        kind: "nuevo",
        text: "En el ingreso del taller podés marcar el desgaste y las fallas de cada neumático, y anotar rayones o golpes en un croquis del auto.",
        to: "/ordenes",
      },
      {
        kind: "mejora",
        text: "En la PC el peritaje muestra claro los neumáticos por rueda y las marcas de carrocería cargadas desde el celular.",
        to: "/ordenes",
      },
    ],
  },
  {
    version: "1.3.62",
    date: "2026-12-03",
    items: [
      {
        kind: "mejora",
        text: "En el celular del taller, con el DNI o la patente se completa el titular y se elige el auto si tiene más de uno.",
        to: "/ordenes",
      },
      {
        kind: "arreglo",
        text: "Los clientes y DNI del taller llegan al celular cuando WalQo está abierto en la PC.",
        to: "/ordenes",
      },
    ],
  },
  {
    version: "1.3.61",
    date: "2026-12-03",
    items: [
      {
        kind: "arreglo",
        text: "La actualización del taller en el celular se instala bien en la PC.",
        to: "/ordenes",
      },
    ],
  },
  {
    version: "1.3.60",
    date: "2026-12-03",
    items: [
      {
        kind: "mejora",
        text: "En el celular del taller la barra de abajo pasa a Ingreso, Tablero y Turnos (más a mano para el día a día).",
        to: "/ordenes",
      },
      {
        kind: "arreglo",
        text: "Al poner la patente en el ingreso, si el auto ya está en la PC se completan marca, modelo, año y cliente.",
        to: "/ordenes",
      },
      {
        kind: "arreglo",
        text: "Los ingresos desde el celular llegan más rápido a la PC cuando WalQo está abierto.",
        to: "/ordenes",
      },
    ],
  },
  {
    version: "1.3.59",
    date: "2026-12-03",
    items: [
      {
        kind: "mejora",
        text: "En el taller, el ingreso del auto va por pasos en tablet o celular: checklist, niveles y hallazgos claros.",
        to: "/ordenes",
      },
      {
        kind: "mejora",
        text: "Tenés tablero de autos en taller e historial por patente para retomar lo ya cargado.",
        to: "/ordenes",
      },
      {
        kind: "mejora",
        text: "Desde el peritaje podés armar la orden de servicio con lo detectado, y ver el checklist en la OT.",
        to: "/ordenes",
      },
    ],
  },
  {
    version: "1.3.58",
    date: "2026-12-02",
    items: [
      {
        kind: "mejora",
        text: "El período de prueba gratuita pasa de 7 a 30 días para que tengas tiempo real de probar todo WalQo.",
      },
    ],
  },
  {
    version: "1.3.57",
    date: "2026-12-02",
    items: [
      {
        kind: "arreglo",
        text: "Al cerrar la caja, los cobros de fiado o cuenta corriente en efectivo entran en lo que debería haber, para que se note si falta plata.",
        to: "/caja",
      },
      {
        kind: "mejora",
        text: "En el resumen del turno también ves los cobros de cuenta corriente por transferencia, tarjeta, QR y demás medios, aparte del efectivo del cajón.",
        to: "/caja",
      },
    ],
  },
  {
    version: "1.3.56",
    date: "2026-12-01",
    items: [
      {
        kind: "mejora",
        text: "En la orden de servicio podés cargar la fecha del trabajo; si la dejás vacía, al guardar queda el día de hoy.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
      {
        kind: "mejora",
        text: "La fecha del trabajo se ve en el listado, en la ficha y al imprimir la orden.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.55",
    date: "2026-11-30",
    items: [
      {
        kind: "mejora",
        text: "Al escanear el código de una prenda (talle/color) va directo al carrito, sin pedir la variante a mano.",
        to: "/pos",
      },
      {
        kind: "mejora",
        text: "Si el producto tiene una sola variante, al sumarlo no aparece el paso de elegirla.",
        to: "/pos",
      },
    ],
  },
  {
    version: "1.3.54",
    date: "2026-11-30",
    items: [
      {
        kind: "mejora",
        text: "En indumentaria, al cobrar y en clientes se habla de cuenta corriente (ya no dice «fiado»).",
        to: "/pos",
        when: (ctx) => ctx.rubroId === "ropa",
      },
      {
        kind: "nuevo",
        text: "Al cobrar podés combinar medios (por ejemplo mitad efectivo y mitad tarjeta).",
        to: "/pos",
      },
      {
        kind: "nuevo",
        text: "En cuenta corriente o fiado podés anotar que pagó una parte ahora y el resto queda debiendo.",
        to: "/pos",
      },
    ],
  },
  {
    version: "1.3.53",
    date: "2026-11-29",
    items: [
      {
        kind: "nuevo",
        text: "En el gym, el lector USB o la pistola QR registra el ingreso solo con escanear el carnet.",
        to: "/",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "En una tablet podés abrir la cámara para leer el carnet QR, o usar «Modo puerta» para que el socio ponga su DNI.",
        to: "/",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "mejora",
        text: "Al ingresar ves los créditos del pack; el check-in de puerta no los descuenta (eso es al marcar la clase).",
        to: "/",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
    ],
  },
  {
    version: "1.3.52",
    date: "2026-11-29",
    items: [
      {
        kind: "mejora",
        text: "En gimnasio el menú pone Socios, Planes y Membresías primero; la Tienda queda al final.",
        to: "/",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "En Inicio del gym hay accesos rápidos, una guía para arrancar y el botón para cargar ejemplos.",
        to: "/",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "mejora",
        text: "Al buscar un socio ves grande el plan, el vencimiento, los créditos y la deuda.",
        to: "/",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "mejora",
        text: "El carnet QR dice «Mostrá en recepción»: es el código del socio para el check-in, no una app.",
        to: "/clientes",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
    ],
  },
  {
    version: "1.3.51",
    date: "2026-11-28",
    items: [
      {
        kind: "nuevo",
        text: "Rubro Gimnasio en WalQo Web: socios, planes y membresías con semáforo de acceso en recepción.",
        to: "/",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "En el gym podés marcar si la deuda de cuota bloquea la entrada, avisa o no afecta.",
        to: "/admin",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "En plan gratis, hasta 15 socios activos; con Completo no hay tope.",
        to: "/membresias",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "Cobrá la cuota del socio (total o parcial) y queda registrada como venta en la caja.",
        to: "/membresias",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "Check-in en recepción con semáforo, código QR del socio e historial de ingresos del día.",
        to: "/",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "Clases con cupo y reservas: anotás socios, cancelás y marcás asistencia (el pack descuenta al asistir).",
        to: "/clases-gym",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "Profesores del gym para asignar a cada clase, y ocupación del día en la recepción.",
        to: "/profesores-gym",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "nuevo",
        text: "En Reportes del gym ves activos, vencimientos, deuda de cuotas, check-ins y ocupación de clases.",
        to: "/reportes",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
      {
        kind: "mejora",
        text: "En la ficha del socio podés ver e imprimir el carnet QR para el check-in.",
        to: "/clientes",
        when: (ctx) => ctx.rubroId === "gimnasio",
      },
    ],
  },
  {
    version: "1.3.50",
    date: "2026-11-28",
    items: [
      {
        kind: "nuevo",
        text: "Al importar productos desde Excel o CSV podés traer la foto con una columna imagen (URL) o archivos en la carpeta imagenes junto al archivo.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.3.49",
    date: "2026-11-26",
    items: [
      {
        kind: "mejora",
        text: "Si facturás una venta en ARCA, al rato ves si salió el CAE o qué error hubo, sin ir a buscarlo a otra pantalla.",
        to: "/pos",
      },
      {
        kind: "nuevo",
        text: "Facturación ARCA completa: Factura A, B y C según tu IVA y el del cliente, y notas de crédito o débito desde Facturación.",
        to: "/facturacion",
      },
      {
        kind: "nuevo",
        text: "En WalQo Web también podés conectar ARCA y emitir facturas con CAE (igual que en la PC).",
        to: "/admin",
      },
      {
        kind: "mejora",
        text: "En el cliente cargás la condición de IVA y el CUIT; en ARCA indicás si sos monotributo o responsable inscripto.",
        to: "/clientes",
      },
      {
        kind: "mejora",
        text: "En Cocina ves si cada comanda va a tiempo, demorada o muy demorada según el tiempo de preparación del plato.",
        to: "/cocina",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "Cocina avisa con un sonido cuando llega una comanda nueva (lo podés silenciar).",
        to: "/cocina",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "Cuando la cocina marca Listo, el salón y el celular del mozo avisan más claro para retirar.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "En Mesas podés cobrar solo algunos ítems y dejar el resto en la cuenta abierta.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "En Reportes y en el cierre de Caja ves cuánto juntaste de propinas en el período.",
        to: "/reportes",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "El salón se ve como plano: arrastrás las mesas y se guarda la ubicación.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "Podés elegir si el pedido del QR de mesa va solo a cocina o pide confirmación.",
        to: "/admin",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "En Mesas hay una guía corta para armar el salón, los QR y la cocina.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "arreglo",
        text: "Al cobrar una mesa, el cobro vuelve a abrir bien el punto de venta.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "La carta del QR de mesa vuelve a girar las tarjetas para ver el plato, con pedido a cocina desde el celular.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
    ],
  },
  {
    version: "1.3.48",
    date: "2026-11-26",
    items: [
      {
        kind: "arreglo",
        text: "El plan Permanente (pago único) ya no pide ni instala versiones nuevas: te quedás con la que tenés.",
      },
    ],
  },
  {
    version: "1.3.47",
    date: "2026-11-24",
    items: [
      {
        kind: "mejora",
        text: "Empezamos a unificar el diseño de toda la app: mismas tarjetas de números, búsquedas y estados en todas las pantallas.",
        to: "/",
      },
      {
        kind: "mejora",
        text: "El Inicio se ve más claro: números del día, gráfico de la semana y accesos rápidos mejor ordenados.",
        to: "/",
      },
      {
        kind: "mejora",
        text: "En Productos, Stock, Clientes y Proveedores la búsqueda y los filtros quedan más ordenados y fáciles de usar.",
        to: "/productos",
      },
      {
        kind: "mejora",
        text: "Caja, Gastos, Tesorería y Ventas usan el mismo estilo de números y colores de éxito o error en toda la app.",
        to: "/ventas",
      },
      {
        kind: "mejora",
        text: "En el punto de venta, totales y medios de pago se leen mejor y respetan los colores de tu marca.",
        to: "/pos",
      },
      {
        kind: "mejora",
        text: "Reportes, facturación, sugerencias e historial siguen el mismo estilo de tarjetas y estados.",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "Avisos de éxito o error, importación y paneles de configuración usan los mismos colores fijos en claro y oscuro.",
        to: "/configuracion",
      },
    ],
  },
  {
    version: "1.3.46",
    date: "2026-11-24",
    items: [
      {
        kind: "mejora",
        text: "En Apariencia podés elegir paleta y cinco colores por separado: botones, menú, acento, fondo y tarjetas.",
        to: "/admin?section=appearance",
      },
      {
        kind: "mejora",
        text: "El tema claro y el oscuro guardan su propio fondo y superficies, sin perder el color de tu marca.",
        to: "/admin?section=appearance",
      },
      {
        kind: "mejora",
        text: "Los avisos de éxito, error y advertencia siguen en verde, rojo y ámbar, aunque cambies la paleta.",
        to: "/admin?section=appearance",
      },
      {
        kind: "mejora",
        text: "El menú lateral se lee bien con cualquier color de barra, y el acento se nota en íconos y detalles.",
        to: "/admin?section=appearance",
      },
    ],
  },
  {
    version: "1.3.45",
    date: "2026-11-24",
    items: [
      {
        kind: "mejora",
        text: "En Reportes, el gráfico de torta se ve más grande y aprovecha mejor el espacio.",
        to: "/reportes",
      },
    ],
  },
  {
    version: "1.3.44",
    date: "2026-11-24",
    items: [
      {
        kind: "arreglo",
        text: "En Reportes, el gráfico de torta se ve bien aunque haya un solo medio o una sola categoría.",
        to: "/reportes",
      },
      {
        kind: "arreglo",
        text: "El período de Reportes ya no queda pegado al borde de arriba.",
        to: "/reportes",
      },
    ],
  },
  {
    version: "1.3.43",
    date: "2026-11-24",
    items: [
      {
        kind: "arreglo",
        text: "Reportes vuelve a mostrar las ventas del resumen (se cortaba con un error de columnas).",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "En Reportes, elegís Ventas, Finanzas u Operación y solo ves las vistas de esa sección.",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "Al volver a Reportes se actualizan los números con lo vendido recién.",
        to: "/reportes",
      },
    ],
  },
  {
    version: "1.3.42",
    date: "2026-11-24",
    items: [
      {
        kind: "arreglo",
        text: "En WalQo Web, Reportes vuelve a cargar bien (ya no quedaba en $0 ni mostraba «Algo salió mal»).",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "En Reportes, un solo período y filtros más claros (caja y empleado), sin controles duplicados.",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "El resumen de Reportes muestra más detalle útil: anulaciones, unidades, insights y cierres de caja.",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "En Reportes podés ver clientes (nuevos y recurrentes) y productos por rentabilidad o sin ventas.",
        to: "/reportes",
        when: (ctx) => ctx.features.customers || ctx.features.pos,
      },
      {
        kind: "mejora",
        text: "En gastronomía, Reportes muestra ventas por canal: mostrador, para llevar y delivery.",
        to: "/reportes",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
    ],
  },
  {
    version: "1.3.41",
    date: "2026-11-24",
    items: [
      {
        kind: "arreglo",
        text: "WalQo Web ya no se queda trabado en «Verificando…» si falla la conexión al servidor.",
      },
      {
        kind: "arreglo",
        text: "En WalQo Web se puede volver a activar la licencia (fallaba al actualizar el rol Cajero Plus).",
      },
      {
        kind: "arreglo",
        text: "WalQo Web: se corrigió de nuevo la activación de licencia que seguía fallando en la nube.",
      },
      {
        kind: "mejora",
        text: "En Reportes, el resumen se ve más claro: números arriba, gráfico suave y análisis al costado.",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "En Reportes, las pestañas de ventas, finanzas y operación se ven igual de claras que el resumen.",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "En tiendas de ropa, Reportes muestra ventas por talle y por color.",
        to: "/reportes",
        when: (ctx) => ctx.rubroId === "ropa",
      },
    ],
  },
  {
    version: "1.3.40",
    date: "2026-11-24",
    items: [
      {
        kind: "mejora",
        text: "Reportes nuevo: ves ventas, plata que entró, ganancia, pendiente de cobro y un gráfico de cómo viene el negocio.",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "En Reportes, análisis automático del período y accesos rápidos a ventas, deudores y gastos.",
        to: "/reportes",
      },
    ],
  },
  {
    version: "1.3.39",
    date: "2026-11-23",
    items: [
      {
        kind: "arreglo",
        text: "El Cajero Plus ya puede guardar cambios en un producto (nombre, precio, código). Las cantidades siguen ocultas: para sumar mercadería usá Ingreso de compra.",
        to: "/productos",
      },
      {
        kind: "mejora",
        text: "Al cerrar la caja vuelve a verse cuánto debería haber, cuánto contaste y si faltó o sobró.",
        to: "/caja",
      },
    ],
  },
  {
    version: "1.3.38",
    date: "2026-11-23",
    items: [
      {
        kind: "arreglo",
        text: "Se arregló el inicio de sesión que no mostraba empleados después de la actualización del Cajero Plus.",
        to: "/",
      },
    ],
  },
  {
    version: "1.3.37",
    date: "2026-11-23",
    items: [
      {
        kind: "arreglo",
        text: "Ya se puede crear un Cajero Plus sin error al guardar.",
        to: "/admin",
      },
    ],
  },
  {
    version: "1.3.36",
    date: "2026-11-22",
    items: [
      {
        kind: "nuevo",
        text: "Podés exportar el listado de productos o stock a PDF o Excel eligiendo columnas y qué artículos incluir.",
        to: "/stock",
        when: notClinic,
      },
    ],
  },
  {
    version: "1.3.35",
    date: "2026-11-22",
    items: [
      {
        kind: "arreglo",
        text: "En productos bolsa/suelto, la etiqueta muestra el precio de la bolsa y el del kilo suelto.",
        to: "/products",
        when: notClinic,
      },
      {
        kind: "mejora",
        text: "Al vender suelto podés cobrar por importe en pesos: WalQo calcula los kilos solo.",
        to: "/pos",
        when: notClinic,
      },
    ],
  },
  {
    version: "1.3.34",
    date: "2026-11-22",
    items: [
      {
        kind: "nuevo",
        text: "Un mismo producto se puede vender en bolsa o suelto por kilo: al vender suelto se abren bolsas solas y el stock muestra las cerradas y lo que queda abierto.",
        to: "/products",
        when: notClinic,
      },
    ],
  },
  {
    version: "1.3.33",
    date: "2026-11-21",
    items: [
      {
        kind: "mejora",
        text: "Podés crear un Cajero Plus: vende, carga productos nuevos e ingresa mercadería, sin ver ni cambiar el stock que ya hay.",
        to: "/admin",
      },
    ],
  },
  {
    version: "1.3.32",
    date: "2026-11-21",
    items: [
      {
        kind: "nuevo",
        text: "Podés crear un Cajero Plus: vende, carga productos nuevos e ingresa mercadería, sin ver ni cambiar el stock que ya hay.",
        to: "/admin",
      },
    ],
  },
  {
    version: "1.3.31",
    date: "2026-11-19",
    items: [
      {
        kind: "arreglo",
        text: "Si cambiás el tipo de negocio y salís de gastronomía, ya no quedan Mesas ni Cocina en el menú.",
        to: "/admin",
      },
    ],
  },
  {
    version: "1.3.30",
    date: "2026-11-18",
    items: [
      {
        kind: "arreglo",
        text: "En WalQo Web podés publicar la carta aunque la PC la haya subido hace poco (gastronomía y comercios que usan la web).",
        to: "/admin",
        when: withStore,
      },
      {
        kind: "arreglo",
        text: "Si el nombre del enlace no se publica, ya no vuelve solo al anterior: queda guardado y te avisamos por qué faltó publicar.",
        to: "/admin",
        when: withStore,
      },
    ],
  },
  {
    version: "1.3.29",
    date: "2026-11-18",
    items: [
      {
        kind: "mejora",
        text: "La licencia permanente también recibe las versiones nuevas de WalQo (arreglos y mejoras de la app).",
        to: "/admin",
      },
    ],
  },
  {
    version: "1.3.28",
    date: "2026-11-18",
    items: [
      {
        kind: "arreglo",
        text: "Los productos borrados (recuperados) ya no se usan al escanear ni al cobrar: queda el producto activo con su precio.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.3.27",
    date: "2026-11-18",
    items: [
      {
        kind: "arreglo",
        text: "Si cambiás el nombre del enlace de la carta y no se puede publicar, se vuelve al link que sí andaba.",
        to: "/admin",
        when: withStore,
      },
      {
        kind: "mejora",
        text: "La carta web se entiende más fácil: textos claros, color redondo y botón «Publicar ahora».",
        to: "/admin",
        when: withStore,
      },
    ],
  },
  {
    version: "1.3.26",
    date: "2026-11-18",
    items: [
      {
        kind: "mejora",
        text: "En Ventas ves si fue mesa o mostrador, con zona, mozo y comensales cuando cobraste una mesa.",
        to: "/ventas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "nuevo",
        text: "En Reportes aparecen «Por mesa» y «Por mozo» para ver cómo se movió el salón.",
        to: "/reportes",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "arreglo",
        text: "Los filtros de la carta y de Ventas se ven enteros, y el panel de la mesa es más grande.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
    ],
  },
  {
    version: "1.3.25",
    date: "2026-11-18",
    items: [
      {
        kind: "mejora",
        text: "Los tickets de cocina y la pre-cuenta se ven más claros al imprimir o guardar como PDF.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "En la mesa, la carta es más grande y fácil de buscar para sumar platos.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "nuevo",
        text: "Podés ver las mesas como plano del local y ubicarlas arrastrándolas, no solo en lista.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
    ],
  },
  {
    version: "1.3.24",
    date: "2026-11-17",
    items: [
      {
        kind: "nuevo",
        text: "Pantalla Cocina: ves mesas y mostrador por estación, marcás listo y el salón y el mozo reciben el aviso.",
        to: "/cocina",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "nuevo",
        text: "Las ventas del mostrador con ticket de cocina también aparecen en Cocina.",
        to: "/cocina",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "La comanda de cocina se imprime una por estación (Cocina, Barra…).",
        to: "/cocina",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "En cada producto o categoría podés elegir a qué estación de cocina va.",
        to: "/productos",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "mejora",
        text: "Gastronomía funciona en WalQo Web: al elegir ese rubro usás el navegador, no el Escritorio.",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "nuevo",
        text: "Al registrarte elegís el tipo de local (restaurante, rotisería, pizzería…) y WalQo arma mesas, cocina y delivery; después lo cambiás en Configuración.",
        to: "/admin",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
    ],
  },
  {
    version: "1.3.23",
    date: "2026-11-17",
    items: [
      {
        kind: "mejora",
        text: "Al crear la cuenta podés elegir Escritorio o Web: cada uno guarda los datos en su lugar.",
      },
      {
        kind: "mejora",
        text: "En el ingreso queda claro si estás en Escritorio (datos en la PC) o en WalQo Web (datos en internet).",
      },
      {
        kind: "mejora",
        text: "La modalidad que elegís al crear la cuenta queda fija: Escritorio o Web, no las dos a la vez.",
      },
    ],
  },
  {
    version: "1.3.22",
    date: "2026-11-14",
    items: [
      {
        kind: "mejora",
        text: "Más protección para tu cuenta: después de varios intentos fallidos de entrar, hay que esperar unos minutos antes de probar otra vez.",
      },
      {
        kind: "mejora",
        text: "Si pedís otro código por email, esperá un minuto entre uno y otro.",
      },
    ],
  },
  {
    version: "1.3.21",
    date: "2026-11-14",
    items: [
      {
        kind: "mejora",
        text: "Al crear la cuenta, el lugar para el código de quien te ofreció WalQo ahora se llama «Código de vendedor».",
      },
    ],
  },
  {
    version: "1.3.20",
    date: "2026-11-14",
    items: [
      {
        kind: "nuevo",
        text: "Promo Fin de Año: hasta el 31/12, 30 días de prueba gratis y el primer mes a mitad de precio.",
      },
      {
        kind: "nuevo",
        text: "Recomendá WalQo: en Ayuda está tu código, y por cada comercio que se suscribe con él ganás 1 mes gratis.",
        to: "/ayuda",
      },
    ],
  },
  {
    version: "1.3.19",
    date: "2026-11-12",
    items: [
      {
        kind: "mejora",
        text: "Conectar ARCA es más fácil: WalQo arma el pedido del certificado y tiene un video con cada paso.",
        to: "/admin?section=arca",
        when: (ctx) => ctx.features.invoicing && notClinic(ctx),
      },
    ],
  },
  {
    version: "1.3.18",
    date: "2026-11-10",
    items: [
      {
        kind: "arreglo",
        text: "WalQo Web muestra el logo de WalQo en la pestaña del navegador.",
      },
    ],
  },
  {
    version: "1.3.17",
    date: "2026-11-10",
    items: [
      {
        kind: "nuevo",
        text: "Elegís qué productos se ven en tu tienda web: marcás «Mostrar en la tienda web» en el producto o varios juntos desde Productos.",
        to: "/productos",
        when: (ctx) => withStore(ctx) && ctx.rubroId !== "gastronomia",
      },
      {
        kind: "mejora",
        text: "Ojo: después de actualizar la tienda arranca vacía. Marcá los productos que querés mostrar para que aparezcan.",
        to: "/productos",
        when: (ctx) => withStore(ctx) && ctx.rubroId !== "gastronomia",
      },
      {
        kind: "nuevo",
        text: "Desde Productos podés sacar o volver a poner varios platos juntos en la carta web.",
        to: "/productos",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "arreglo",
        text: "La tienda web muestra primero lo que tiene stock y foto, y ya no muestra productos sin precio.",
        to: "/admin?section=menu-portal",
        when: withStore,
      },
    ],
  },
  {
    version: "1.3.16",
    date: "2026-11-10",
    items: [
      {
        kind: "nuevo",
        text: "Al cobrar podés anotar un detalle, como quién retiró la mercadería, y sale en la cuenta corriente y en el detalle de fiado.",
        to: "/pos",
      },
    ],
  },
  {
    version: "1.3.15",
    date: "2026-11-10",
    items: [
      {
        kind: "mejora",
        text: "En la cuenta corriente, cada compra muestra la fecha del aumento y el precio de antes y de ahora.",
        to: "/clientes",
      },
    ],
  },
  {
    version: "1.3.14",
    date: "2026-11-10",
    items: [
      {
        kind: "mejora",
        text: "En la cuenta corriente, el precio actualizado se ve en el mismo artículo, sin renglones aparte (también en WhatsApp y al imprimir).",
        to: "/clientes",
      },
      {
        kind: "nuevo",
        text: "Desde el historial del cliente podés mandarle lo que debe por WhatsApp o imprimirlo en ticket.",
        to: "/clientes",
      },
    ],
  },
  {
    version: "1.3.13",
    date: "2026-11-10",
    items: [
      {
        kind: "mejora",
        text: "Con la ventana angosta, el menú pasa abajo, las listas se ven como tarjetas y la venta se arma más cómoda.",
        to: "/pos",
      },
    ],
  },
  {
    version: "1.3.12",
    date: "2026-11-09",
    items: [
      {
        kind: "nuevo",
        text: "El administrador puede borrar un turno de caja cerrado, con sus ventas, pidiendo su PIN.",
        to: "/caja",
      },
    ],
  },
  {
    version: "1.3.11",
    date: "2026-11-09",
    items: [
      {
        kind: "mejora",
        text: "En kiosco y almacén, cada producto tiene el campo SKU / código interno junto al PLU de balanza.",
        to: "/productos",
        when: (ctx) => ctx.rubroId === "kiosco",
      },
      {
        kind: "mejora",
        text: "Las etiquetas muestran el SKU aunque imprimas sin código de barras.",
        to: "/admin?section=printing",
      },
    ],
  },
  {
    version: "1.3.9",
    date: "2026-11-06",
    items: [
      {
        kind: "nuevo",
        text: "Podés imprimir las etiquetas de precio sin el código de barras.",
        to: "/admin?section=printing",
      },
      {
        kind: "mejora",
        text: "Los PDF salen más prolijos: con el logo arriba y sin la fecha y el texto que agregaba Windows.",
      },
    ],
  },
  {
    version: "1.3.7",
    date: "2026-11-04",
    items: [
      {
        kind: "nuevo",
        text: "Cobrás con tarjeta de crédito en 1, 3 o 6 cuotas, con el recargo que configures para cada una.",
        to: "/admin?section=cash",
      },
      {
        kind: "mejora",
        text: "En la orden de servicio ya podés cobrar con crédito y QR.",
        to: "/ordenes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.6",
    date: "2026-11-04",
    items: [
      {
        kind: "mejora",
        text: "En clientes podés cargar DNI, domicilio y organismo en todos los rubros.",
        to: "/clientes",
        when: notClinic,
      },
      {
        kind: "nuevo",
        text: "Nuevo detalle de fiado por mes para imprimir o pasar a Excel, ideal para presentar a un organismo.",
        to: "/clientes",
        when: notClinic,
      },
    ],
  },
  {
    version: "1.3.5",
    date: "2026-11-03",
    items: [
      {
        kind: "nuevo",
        text: "Promo Cyber: si instalás WalQo hasta el domingo 8/11, tenés 30 días de prueba con todo.",
      },
    ],
  },
  {
    version: "1.3.4",
    date: "2026-10-31",
    items: [
      {
        kind: "mejora",
        text: "En Caja hay un solo botón para abrir el turno.",
        to: "/caja",
        when: notClinic,
      },
      {
        kind: "mejora",
        text: "Podés cambiar de empleado también con el menú achicado.",
      },
    ],
  },
  {
    version: "1.3.3",
    date: "2026-10-30",
    items: [
      {
        kind: "arreglo",
        text: "Con la búsqueda de cliente abierta, el primer clic en «Confirmar cobro» a veces no hacía nada. Ahora responde al primer clic.",
      },
    ],
  },
  {
    version: "1.3.2",
    date: "2026-10-30",
    items: [
      {
        kind: "arreglo",
        text: "Si se apretaba Enter dos veces al cobrar una deuda, el cobro se anotaba dos veces. Ya no pasa.",
        to: "/clientes",
        when: notClinic,
      },
      {
        kind: "nuevo",
        text: "El administrador puede anular un cobro de deuda cargado por error desde el historial del cliente. Queda a la vista como anulado, con quién lo anuló y por qué.",
        to: "/clientes",
        when: notClinic,
      },
      {
        kind: "mejora",
        text: "Los botones de guardar, cobrar y borrar se traban y muestran una ruedita mientras trabajan, así un doble clic no repite nada.",
      },
    ],
  },
  {
    version: "1.3.1",
    date: "2026-10-29",
    items: [
      {
        kind: "mejora",
        text: "Los presupuestos se pueden hacer a consumidor final, sin cargar un cliente, y también podés cargar el vehículo sin cliente.",
        to: "/presupuestos",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.3.0",
    date: "2026-10-29",
    items: [
      {
        kind: "arreglo",
        text: "Al subir un precio, lo fiado que el cliente ya pagó no vuelve a aumentar: solo se actualiza lo que todavía debe.",
        to: "/clientes",
      },
      {
        kind: "mejora",
        text: "El historial del cliente es más fácil de leer: cuánto debe arriba y la cuenta completa desde la primera compra, cada venta una sola vez con lo que llevó, los pagos y cada aumento de precio.",
        to: "/clientes",
      },
      {
        kind: "nuevo",
        text: "Podés imprimir o guardar en PDF el estado de cuenta del cliente para compararlo con la libreta.",
        to: "/clientes",
      },
    ],
  },
  {
    version: "1.2.100",
    date: "2026-10-28",
    items: [
      {
        kind: "mejora",
        text: "En el historial del cliente ves cada pago de la deuda: cuándo, cuánto, con qué medio y qué empleado lo cobró. Nadie lo puede editar ni borrar.",
        to: "/clientes",
      },
    ],
  },
  {
    version: "1.2.99",
    date: "2026-10-27",
    items: [
      {
        kind: "nuevo",
        text: "Descuento por cantidad: en el producto poné, por ejemplo, «desde 2 kg, 15% off» y la caja lo aplica sola. El cajero lo puede cambiar.",
        to: "/productos",
        when: (ctx) => ctx.features.pos,
      },
    ],
  },
  {
    version: "1.2.98",
    date: "2026-10-27",
    items: [
      {
        kind: "arreglo",
        text: "Al crear un cliente desde un presupuesto u orden de trabajo, los botones Cancelar y Guardar ya no tapan la ventana.",
      },
    ],
  },
  {
    version: "1.2.97",
    date: "2026-10-25",
    items: [
      {
        kind: "arreglo",
        text: "Confirmar una venta, también a fiado, ya no se queda trabado y no se registra dos veces.",
        to: "/pos",
      },
      {
        kind: "mejora",
        text: "Si el cliente pasa su límite de fiado, el aviso dice cuánto debe y qué hacer.",
        to: "/clientes",
      },
      {
        kind: "arreglo",
        text: "Al armar un combo aparecen tus productos para elegir, y se encuentran por nombre o código aunque tengas el catálogo de supermercado cargado.",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.2.96",
    date: "2026-10-25",
    items: [
      {
        kind: "nuevo",
        text: "Al crear la cuenta podés poner el código del vendedor que te ofreció WalQo.",
      },
      {
        kind: "nuevo",
        text: "Cada rubro trae sus propios ejemplos para no arrancar en blanco: la carta en un restó, servicios y repuestos en un taller, consultas en un consultorio, prendas con talles en una tienda de ropa, y así. No ocupan lugar en el plan gratis y se quitan con «Quitar ejemplos».",
        to: "/productos",
      },
    ],
  },
  {
    version: "1.2.95",
    date: "2026-10-24",
    items: [
      {
        kind: "nuevo",
        text: "Los videos de ayuda ahora se ven dentro de WalQo, sin abrir el navegador, cada uno con su portada. Están todos en Ayuda, también los de instalar y del primer ingreso.",
        to: "/ayuda",
      },
      {
        kind: "arreglo",
        text: "Al escanear la etiqueta de la balanza, el producto entra a la venta con el peso o el importe de la etiqueta, sin pedirte que lo peses de nuevo.",
        to: "/pos",
        when: (ctx) => ctx.features.pos,
      },
      {
        kind: "arreglo",
        text: "En la caja, el stock de los productos por kilo se ve prolijo, sin decimales de más.",
        to: "/pos",
        when: (ctx) => ctx.features.pos,
      },
      {
        kind: "arreglo",
        text: "En tu página de turnos, los días de atención se leen bien (por ejemplo, «lunes, martes y sábados»).",
        when: (ctx) => ["estetica", "clinica", "taller"].includes(ctx.rubroId),
      },
    ],
  },
  {
    version: "1.2.94",
    date: "2026-10-24",
    items: [
      {
        kind: "mejora",
        text: "Cuando a tu plan le quedan 3 días o menos, WalQo te lo recuerda cada vez que entrás, para que no se te corte.",
      },
      {
        kind: "arreglo",
        text: "Si el plan venció y lo pagás, vuelve solo en un par de minutos, sin cargar la clave de nuevo. También podés tocar «Ya pagué».",
      },
    ],
  },
  {
    version: "1.2.93",
    date: "2026-10-21",
    items: [
      {
        kind: "mejora",
        text: "Promos: poné el precio de antes en el producto y en la caja y en la etiqueta de góndola se ve tachado con el % OFF.",
        to: "/productos",
        when: (ctx) => ctx.features.pos,
      },
    ],
  },
  {
    version: "1.2.92",
    date: "2026-10-21",
    items: [
      {
        kind: "nuevo",
        text: "Mesas: abrís la mesa, vas sumando lo que piden, mandás a la cocina solo lo nuevo y la cobrás con propina.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "nuevo",
        text: "Cada mesa puede tener su QR: el cliente pide, llama al mozo o pide la cuenta desde el celular.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "nuevo",
        text: "Mozos desde el celular: cada mozo ve las mesas, carga el pedido y sale directo a la cocina con su nombre.",
        to: "/mesas",
        when: (ctx) => ctx.rubroId === "gastronomia",
      },
      {
        kind: "arreglo",
        text: "Publicar la tienda web, cobrar con QR de Mercado Pago o activar la licencia ya no se quedan esperando sin terminar.",
      },
      {
        kind: "mejora",
        text: "En gastronomía, los platos, bebidas y combos también pueden tener precio de lista, y al duplicar un producto se copia.",
        to: "/productos",
        when: withStore,
      },
      {
        kind: "arreglo",
        text: "En el plan gratis, los productos que cargás desde el celular respetan el mismo tope que en la compu.",
      },
      {
        kind: "arreglo",
        text: "En el taller, al editar un cliente ya podés cambiar la patente y los datos de su vehículo, o agregarle otro.",
        to: "/clientes",
        when: (ctx) => ctx.rubroId === "taller",
      },
    ],
  },
  {
    version: "1.2.91",
    date: "2026-10-21",
    items: [
      {
        kind: "mejora",
        text: "En venta de celulares elegís el dólar: automático (blue, oficial o tarjeta) o fijo, y podés sumarle un margen. Los precios en pesos se ajustan solos, también en tu tienda web aunque WalQo esté cerrado.",
        to: "/celulares",
        when: (ctx) => ctx.rubroId === "electronica",
      },
      {
        kind: "nuevo",
        text: "Cada producto puede tener un precio de lista: en tu tienda web se ve tachado, con el % de descuento al lado.",
        to: "/productos",
        when: withStore,
      },
      {
        kind: "mejora",
        text: "La venta de celulares y las 4 fotos por producto en la tienda web vienen con WalQo Completo. En el plan gratis y en el permanente probás los celulares con 5 equipos, y la tienda muestra la foto principal.",
      },
      {
        kind: "mejora",
        text: "En el plan gratis, peluquería y estética prueban con 5 servicios y 10 ventas por mes, y celulares con 10 ventas por mes. Lo que ya tenías cargado no se borra.",
      },
    ],
  },
  {
    version: "1.2.90",
    date: "2026-10-20",
    items: [
      {
        kind: "nuevo",
        text: "Cada producto puede tener hasta 4 fotos. En tu tienda web, el cliente toca el producto y las pasa con el dedo, con el precio y la descripción.",
        to: "/productos",
        when: withStore,
      },
    ],
  },
  {
    version: "1.2.89",
    date: "2026-10-20",
    items: [
      {
        kind: "nuevo",
        text: "Para celulares: cada equipo con su IMEI, y al venderlo queda la garantía a nombre del cliente. En «Celulares» buscás un IMEI y ves toda su historia.",
        to: "/celulares",
        when: (ctx) => ctx.rubroId === "electronica",
      },
      {
        kind: "nuevo",
        text: "Precios en dólares con la cotización del día, y en la caja podés recibir un usado como parte de pago.",
        to: "/pos",
        when: (ctx) => ctx.rubroId === "electronica",
      },
    ],
  },
  {
    version: "1.2.88",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "Al cerrar la caja ves el detalle del turno: lo vendido, dónde entró la plata, lo fiado y si la caja dio bien. Lo podés imprimir o mandar por WhatsApp.",
        to: "/caja",
      },
      {
        kind: "nuevo",
        text: "En Caja, «Turnos anteriores» te deja revisar cualquier cierre.",
        to: "/caja",
      },
    ],
  },
  {
    version: "1.2.87",
    date: "2026-10-19",
    items: [
      {
        kind: "mejora",
        text: "«Resumen hoy» está en todos los planes: ves cuánto entró en efectivo, en el banco y en Mercado Pago.",
        to: "/reportes",
        when: notClinic,
      },
      {
        kind: "nuevo",
        text: "Desde Inicio tocás «Resumen hoy» y ves lo vendido en el día para mandarlo por WhatsApp.",
        to: "/",
        when: notClinic,
      },
      {
        kind: "arreglo",
        text: "Las ventas con muchos productos se cobran rápido, también con Tienda Nube conectada.",
        to: "/pos",
      },
    ],
  },
  {
    version: "1.2.86",
    date: "2026-10-19",
    items: [
      {
        kind: "arreglo",
        text: "Confirmar el cobro ya no se queda girando: la venta se guarda al instante.",
        to: "/pos",
      },
      {
        kind: "mejora",
        text: "La app no se traba mientras sube el resumen al celular o imprime el ticket.",
      },
    ],
  },
  {
    version: "1.2.85",
    date: "2026-10-19",
    items: [
      {
        kind: "mejora",
        text: "Reportes más ordenado: los filtros quedaron arriba a la derecha.",
        to: "/reportes",
      },
      {
        kind: "arreglo",
        text: "Se ve bien el stock valorizado y la ganancia en Resultado.",
        to: "/reportes",
      },
    ],
  },
  {
    version: "1.2.84",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "En Reportes ves cuánto entró en efectivo, en el banco y en Mercado Pago.",
        to: "/reportes",
      },
      {
        kind: "mejora",
        text: "Resumen hoy ahora se ve en pantalla antes de mandarlo por WhatsApp.",
        to: "/reportes",
      },
    ],
  },
  {
    version: "1.2.83",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "Te avisamos cuando hay productos con stock bajo, con un botón para armar el pedido.",
        to: "/",
        when: withSuppliers,
      },
      {
        kind: "mejora",
        text: "Te avisamos unos días antes de que venza tu plan.",
      },
      {
        kind: "nuevo",
        text: "Tesorería: mirá cuánta plata tenés en el cajón, la caja fuerte, el banco y Mercado Pago.",
        to: "/tesoreria",
        when: notClinic,
      },
      {
        kind: "nuevo",
        text: "Anotá los retiros del dueño y los traslados de plata entre cuentas.",
        to: "/tesoreria",
        when: notClinic,
      },
      {
        kind: "nuevo",
        text: "Tienda web: tus clientes pueden pagar el pedido con Mercado Pago.",
        to: "/admin?section=menu-portal",
        when: withStore,
      },
    ],
  },
  {
    version: "1.2.82",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "Tienda web: tus clientes arman el pedido desde walqo.pro/TuLocal y te llega a WalQo para cobrarlo.",
        to: "/admin?section=menu-portal",
        when: withStore,
      },
      {
        kind: "nuevo",
        text: "Elegí color, portada y horarios de tu tienda.",
        to: "/admin?section=menu-portal",
        when: withStore,
      },
    ],
  },
  {
    version: "1.2.80",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "Gastos: anotá alquiler, luz, sueldos y demás, y WalQo te avisa los fijos que faltan este mes.",
        to: "/gastos",
        when: notClinic,
      },
      {
        kind: "nuevo",
        text: "En Reportes ves la ganancia real del mes, con los gastos descontados.",
        to: "/reportes",
        when: notClinic,
      },
      {
        kind: "mejora",
        text: "Reportes por fechas, por cajero y para imprimir, y nuevos: quién te debe, cuánto vale tu mercadería y cuánto le debés a proveedores.",
        to: "/reportes",
        when: notClinic,
      },
      {
        kind: "mejora",
        text: "El menú quedó más corto: Inicio y Punto de venta arriba, y el resto agrupado en secciones que se abren y cierran.",
        when: notClinic,
      },
    ],
  },
  {
    version: "1.2.79",
    date: "2026-10-19",
    items: [
      {
        kind: "arreglo",
        text: "Ahora podés editar un presupuesto aunque ya esté aprobado: tocá «Editar» y queda con el mismo número.",
        to: "/presupuestos",
      },
      {
        kind: "mejora",
        text: "Si el presupuesto ya se cobró, «Duplicar y editar» arma uno nuevo con los mismos ítems.",
        to: "/presupuestos",
      },
    ],
  },
  {
    version: "1.2.78",
    date: "2026-10-19",
    items: [
      {
        kind: "mejora",
        text: "En peluquería y estética, WalQo Completo incluye turnos y comisiones para hasta 2 profesionales. Con más, Pro.",
        to: "/ayuda",
        when: (ctx) => ctx.rubroId === "estetica",
      },
      {
        kind: "mejora",
        text: "El enlace de turnos ya no cambia si desvinculás el celular. Si el nombre ya lo usa otro comercio, elegís otro.",
        to: "/admin?section=catalogo-movil",
        when: (ctx) => ["estetica", "clinica", "taller"].includes(ctx.rubroId),
      },
      {
        kind: "arreglo",
        text: "Arreglamos que el turnero web no mostrara los servicios.",
        to: "/admin?section=catalogo-movil",
        when: (ctx) => ["estetica", "clinica", "taller"].includes(ctx.rubroId),
      },
    ],
  },
  {
    version: "1.2.77",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "Si pagás 3 meses juntos, te hacemos un 10% de descuento.",
        to: "/ayuda",
      },
    ],
  },
  {
    version: "1.2.76",
    date: "2026-10-19",
    items: [
      {
        kind: "mejora",
        text: "Peluquerías, barberías y estética: los turnos y las comisiones ahora vienen en el plan Completo, a $35.000 por mes.",
        to: "/ayuda",
        when: (ctx) => ctx.rubroId === "estetica",
      },
      {
        kind: "nuevo",
        text: "Si pagás el año de una vez, te cobramos 10 meses y usás 12.",
        to: "/ayuda",
      },
    ],
  },
  {
    version: "1.2.75",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "Después de cada actualización te mostramos acá qué hay de nuevo. También lo encontrás en Ayuda.",
        to: "/ayuda",
      },
    ],
  },
  {
    version: "1.2.74",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "Proveedores: anotá lo que le debés a cada uno y lo que le pagás. Si pagás con plata de la caja, se descuenta sola.",
        to: "/proveedores",
        when: withSuppliers,
      },
      {
        kind: "nuevo",
        text: "WalQo arma la lista de lo que te falta y se la mandás al proveedor por WhatsApp.",
        to: "/proveedores?tab=pedidos",
        when: withSuppliers,
      },
      {
        kind: "mejora",
        text: "Al cargar una compra elegís el proveedor y si la pagaste o quedó a cuenta.",
        to: "/stock",
        when: withSuppliers,
      },
    ],
  },
  {
    version: "1.2.73",
    date: "2026-10-19",
    items: [
      {
        kind: "mejora",
        text: "El botón ? de abajo a la derecha tiene consejos pensados para tu rubro.",
      },
    ],
  },
  {
    version: "1.2.72",
    date: "2026-10-19",
    items: [
      {
        kind: "nuevo",
        text: "En Inicio, «Arrancá con WalQo» te muestra los pasos que te faltan para dejar todo listo.",
        to: "/",
      },
      {
        kind: "nuevo",
        text: "Nueva página de Ayuda, con buscador y WhatsApp para consultarnos.",
        to: "/ayuda",
      },
    ],
  },
];
