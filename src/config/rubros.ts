import type { FeatureFlags, ProductFields, Rubro } from "../types";
import { isWeightUnit } from "../lib/weightSale";

export interface RubroDefinition {
  id: Rubro;
  label: string;
  description: string;
  icon: string;
  features: FeatureFlags;
  fields: ProductFields;
  /** Atributos de variante (ej: Talle, Color) para el modo ropa. */
  variantAttributes: string[];
  /** Unidades de medida disponibles en la venta. */
  units: string[];
  /** POS: venta por importe ($) o peso (g/kg) en productos a granel. */
  posBulkWeight?: boolean;
  /** Plan sugerido al elegir este rubro. */
  planHint: "basico" | "pro";
  /** Grupo en el selector de Administración. */
  group: "comercio" | "servicios";
  /** Placeholder del nombre en el formulario de producto. */
  productNamePlaceholder?: string;
  /** Texto breve bajo el título al crear producto (rubro específico). */
  productFormHint?: string;
  /** Categorías a crear (si faltan) al elegir este rubro. */
  suggestedCategories?: string[];
  /** POS: navegación tipo carta por categoría (sin mesas). */
  posCarta?: boolean;
  /** POS: tipos Mostrador / Para llevar / Delivery y pedidos pendientes. Solo gastronomía. */
  posFulfillment?: boolean;
  /** POS: propina opcional al cobrar. */
  posTip?: boolean;
  /** POS: imprimir ticket de cocina/barra al vender. */
  posKitchenTicket?: boolean;
  /** POS: quién atendió la venta, para las comisiones del profesional. */
  posProfessional?: boolean;
}

const ALL_FEATURES: FeatureFlags = {
  pos: true,
  products: true,
  stock: true,
  customers: true,
  reports: true,
  invoicing: true,
};

/** Rubros con tienda web (o carta en gastronomía) en walqo.pro/NombreDelLocal. */
export function rubroHasWebStore(rubro: Rubro | string): boolean {
  return !["taller", "estetica", "clinica", "gimnasio"].includes(rubro);
}

export function rubroSupportsBulkWeight(rubro: RubroDefinition): boolean {
  if (rubro.posBulkWeight === true) return true;
  return rubro.fields.unitMeasure && rubro.units.some((u) => isWeightUnit(u));
}

export const RUBROS: Record<Rubro, RubroDefinition> = {
  general: {
    id: "general",
    label: "General",
    description: "Para cualquier comercio. Vendé por unidad, por peso (kg) o por monto fijo.",
    icon: "Store",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: true,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["unidad", "kg", "litro", "metro", "caja", "pack"],
    posBulkWeight: true,
    planHint: "basico",
    group: "comercio",
  },
  kiosco: {
    id: "kiosco",
    label: "Kiosco / Almacén",
    description: "Kiosco o almacén de barrio. Cobrá rápido con código de barras y controlá vencimientos.",
    icon: "Candy",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: true,
      batches: false,
      scalePlu: true,
    },
    variantAttributes: [],
    units: ["unidad", "pack", "caja", "kg", "g"],
    posBulkWeight: true,
    planHint: "basico",
    group: "comercio",
  },
  supermercado: {
    id: "supermercado",
    label: "Supermercado / Autoservicio",
    description:
      "Súper o mini-market con varias secciones (almacén, carnicería, verdulería). Catálogo grande, códigos de barras y varias cajas. Requiere licencia Pro.",
    icon: "ShoppingCart",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: true,
      batches: false,
      scalePlu: true,
    },
    variantAttributes: [],
    units: ["unidad", "kg", "g", "pack", "caja", "litro"],
    posBulkWeight: true,
    planHint: "pro",
    group: "comercio",
  },
  farmacia: {
    id: "farmacia",
    label: "Farmacia",
    description: "Farmacia o droguería. Lotes, fechas de vencimiento y stock por partida.",
    icon: "Pill",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: true,
      batches: true,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["unidad", "caja", "pack"],
    planHint: "basico",
    group: "comercio",
  },
  ropa: {
    id: "ropa",
    label: "Ropa / Indumentaria",
    description: "Tienda de ropa o calzado. Talles y colores, cada uno con su stock.",
    icon: "Shirt",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: true,
      unitMeasure: false,
      expiry: false,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: ["Talle", "Color"],
    units: ["unidad"],
    planHint: "basico",
    group: "comercio",
  },
  ferreteria: {
    id: "ferreteria",
    label: "Ferretería / Repuestos",
    description: "Ferretería o repuestos. Vendé por unidad, peso o metro.",
    icon: "Wrench",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: false,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["unidad", "kg", "metro", "litro", "caja"],
    posBulkWeight: true,
    planHint: "basico",
    group: "comercio",
  },
  petshop: {
    id: "petshop",
    label: "Pet shop / Forrajería",
    description: "Pet shop o forrajería. Alimento por kg o por pesos, con vencimientos.",
    icon: "Dog",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: true,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["kg", "g", "unidad", "bolsa", "saco"],
    posBulkWeight: true,
    planHint: "basico",
    group: "comercio",
  },
  panaderia: {
    id: "panaderia",
    label: "Panadería / Confitería",
    description: "Panadería o confitería. Venta rápida, por unidad o peso, con fechas de elaboración.",
    icon: "Cookie",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: false,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: true,
      batches: false,
      scalePlu: true,
    },
    variantAttributes: [],
    units: ["unidad", "kg", "docena", "pack"],
    posBulkWeight: true,
    planHint: "basico",
    group: "comercio",
  },
  gastronomia: {
    id: "gastronomia",
    label: "Gastronomía / Restó / Bar",
    description:
      "Restó, bar o take away en WalQo Web: mesas, mozos, cocina y varias cajas en el mismo local. Solo en walqo.pro/web.",
    icon: "UtensilsCrossed",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: false,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: false,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["porción", "unidad", "litro", "kg"],
    posBulkWeight: true,
    planHint: "basico",
    group: "comercio",
    productNamePlaceholder: "Ej: Milanesa napolitana, Gaseosa 500 ml",
    productFormHint:
      "Elegí el tipo: Para vender (Coca, cerveza), Insumo, Elaborado, Combo o Menú del día. Los insumos no salen en la carta; lo que es para vender sí, con precio y stock.",
    suggestedCategories: [
      "Entradas",
      "Principales",
      "Guarniciones",
      "Pizzas / Empanadas",
      "Bebidas",
      "Postres",
      "Combos / Menú del día",
    ],
    posCarta: true,
    posFulfillment: true,
    posTip: true,
    posKitchenTicket: true,
  },
  verduleria: {
    id: "verduleria",
    label: "Verdulería / Frutería",
    description: "Verdulería o frutería. Ideal para vender por kg o por monto fijo.",
    icon: "Leaf",
    features: ALL_FEATURES,
    fields: {
      barcode: false,
      sku: false,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: false,
      batches: false,
      scalePlu: true,
    },
    variantAttributes: [],
    units: ["kg", "g", "unidad", "atado", "cajón"],
    posBulkWeight: true,
    planHint: "basico",
    group: "comercio",
  },
  libreria: {
    id: "libreria",
    label: "Librería / Papelería",
    description: "Librería o papelería. Códigos de barras, categorías y stock por unidad.",
    icon: "BookOpen",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: false,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["unidad", "pack", "resma", "caja"],
    planHint: "basico",
    group: "comercio",
  },
  electronica: {
    id: "electronica",
    label: "Electrónica / Celulares",
    description:
      "Celulares o electrónica. Cada equipo con su IMEI, garantía, precios en dólares, toma de usados y servicio técnico.",
    icon: "Smartphone",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: true,
      unitMeasure: false,
      expiry: false,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: ["Color", "Capacidad"],
    units: ["unidad"],
    planHint: "basico",
    group: "comercio",
    productNamePlaceholder: "Ej: iPhone 13 128 GB, Funda silicona",
    productFormHint:
      "Un celular se carga una vez por modelo y se marca «por IMEI»: cada equipo se agrega en Celulares con su IMEI. Fundas y accesorios van como producto común.",
  },
  taller: {
    id: "taller",
    label: "Taller / Tren delantero",
    description: "Taller mecánico. Repuestos, presupuestos y órdenes de trabajo. Requiere licencia Pro.",
    icon: "Car",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: false,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["unidad", "juego", "litro", "kg"],
    posBulkWeight: true,
    planHint: "pro",
    group: "servicios",
  },
  estetica: {
    id: "estetica",
    label: "Estética / Peluquería / Barbería",
    description: "Peluquería, barbería o estética. Turnos, comisiones y venta de productos. Va con WalQo Completo hasta 2 profesionales; con más, Pro.",
    icon: "Scissors",
    features: ALL_FEATURES,
    fields: {
      barcode: true,
      sku: false,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: true,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["servicio", "unidad"],
    planHint: "pro",
    group: "servicios",
    posProfessional: true,
  },
  clinica: {
    id: "clinica",
    label: "Clínica / Consultorio",
    description: "Consultorio o clínica. Pacientes, obras sociales, turnos y atenciones. Requiere licencia Pro.",
    icon: "Stethoscope",
    features: ALL_FEATURES,
    fields: {
      barcode: false,
      sku: true,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: false,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["práctica", "unidad", "sesión"],
    planHint: "pro",
    group: "servicios",
  },
  gimnasio: {
    id: "gimnasio",
    label: "Gimnasio",
    description:
      "Gimnasio o box en WalQo Web: socios, planes, membresías y recepción con semáforo de acceso. Solo en walqo.pro/web.",
    icon: "Dumbbell",
    features: {
      pos: true,
      products: true,
      stock: true,
      customers: true,
      reports: true,
      invoicing: true,
    },
    fields: {
      barcode: true,
      sku: false,
      category: true,
      variants: false,
      unitMeasure: true,
      expiry: false,
      batches: false,
      scalePlu: false,
    },
    variantAttributes: [],
    units: ["unidad", "pack"],
    planHint: "basico",
    group: "servicios",
    productNamePlaceholder: "Ej: Proteína, Toalla, Bebida",
    productFormHint: "La tienda del gym es opcional: bebidas, merch o suplementos. Lo central son socios y membresías.",
    suggestedCategories: ["Bebidas", "Suplementos", "Merch", "Accesorios"],
  },
};

export const RUBRO_LIST = Object.values(RUBROS);

export const RUBROS_COMERCIO = RUBRO_LIST.filter((r) => r.group === "comercio");
export const RUBROS_SERVICIOS = RUBRO_LIST.filter((r) => r.group === "servicios");

/** Aplica los overrides del admin sobre las features por defecto del rubro. */
export function resolveFeatures(
  rubro: Rubro,
  overrides: Partial<FeatureFlags>,
): FeatureFlags {
  return { ...RUBROS[rubro].features, ...overrides };
}
