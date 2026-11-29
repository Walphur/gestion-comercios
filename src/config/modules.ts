/** Funciones del plan Pro (módulo de pago / desbloqueo). */
export type ProModuleKey =
  | "quotes"
  | "appointments"
  | "delivery_notes"
  | "service_orders";

export interface ProModuleDefinition {
  key: ProModuleKey;
  label: string;
  description: string;
  /** Ruta en el menú cuando está activo. */
  route: string;
  /** Rubros donde tiene más sentido (sugerencia al activar). */
  suggestedFor: string[];
}

export const PRO_MODULES: ProModuleDefinition[] = [
  {
    key: "quotes",
    label: "Presupuestos",
    description:
      "Cotizaciones para ventas grandes, obras, taller o clínica. Convertí a venta cuando el cliente aprueba.",
    route: "/presupuestos",
    suggestedFor: ["ferretería", "forrajería", "taller", "clínica"],
  },
  {
    key: "appointments",
    label: "Turnos / Agenda",
    description: "Reservas por día y profesional: taller, veterinaria, peluquería, barbería, estética, consultorio.",
    route: "/turnos",
    suggestedFor: ["taller", "veterinaria", "peluquería", "clínica", "estética"],
  },
  {
    key: "delivery_notes",
    label: "Remitos",
    description: "Salida de mercadería o repuestos sin factura inmediata (depósito, taller, distribución).",
    route: "/remitos",
    suggestedFor: ["repuestos", "ferretería", "taller", "distribuidor"],
  },
  {
    key: "service_orders",
    label: "Órdenes",
    description:
      "Trabajos o atenciones en curso con estados (pendiente → en curso → listo → entregado). Sirve para taller, clínica, estética y más.",
    route: "/ordenes",
    suggestedFor: ["taller", "tren delantero", "clínica", "estética", "consultorio"],
  },
];

/** Etiqueta del menú según rubro (más universal fuera de taller). */
export function getProModuleNavLabel(key: ProModuleKey, rubroId: string): string {
  if (key === "service_orders") {
    if (rubroId === "clinica") return "Atenciones";
    if (rubroId === "estetica") return "Trabajos";
    if (rubroId === "petshop") return "Servicios";
    if (rubroId === "ferreteria") return "Trabajos";
    if (rubroId === "taller") return "Órdenes de servicio";
    if (rubroId === "electronica") return "Servicio técnico";
    return "Órdenes";
  }
  return PRO_MODULES.find((m) => m.key === key)?.label ?? key;
}

export const BASIC_PLAN_FEATURES = [
  "Punto de venta y caja",
  "Productos, stock y clientes",
  "Reportes y empleados",
  "Actualizaciones y centro de ayuda",
  "Soporte por WhatsApp",
  "Rubros: kiosco, gastronomía, farmacia, ferretería, pet shop, etc.",
] as const;

export type ProModulesState = Record<ProModuleKey, boolean>;

export const DEFAULT_PRO_MODULES: ProModulesState = {
  quotes: false,
  appointments: false,
  delivery_notes: false,
  service_orders: false,
};

export function parseProModules(json: string | undefined): ProModulesState {
  try {
    const raw = JSON.parse(json ?? "{}") as Partial<ProModulesState>;
    return { ...DEFAULT_PRO_MODULES, ...raw };
  } catch {
    return { ...DEFAULT_PRO_MODULES };
  }
}

export function proModuleEnabled(
  proPlan: boolean,
  modules: ProModulesState,
  key: ProModuleKey,
): boolean {
  return proPlan && modules[key];
}

/**
 * Lo que el menú muestra al elegir el rubro.
 * El resto queda en Configuración, apagado, y se puede prender.
 */
const RUBRO_MODULES: Record<string, ProModuleKey[]> = {
  general: [],
  kiosco: [],
  supermercado: [],
  farmacia: [],
  ropa: [],
  ferreteria: ["quotes", "delivery_notes"],
  petshop: ["appointments"],
  panaderia: [],
  gastronomia: [],
  verduleria: [],
  libreria: [],
  electronica: ["service_orders"],
  taller: ["quotes", "appointments", "delivery_notes", "service_orders"],
  estetica: ["appointments", "service_orders"],
  clinica: ["appointments", "quotes", "service_orders"],
  gimnasio: [],
};

export function modulesForRubro(rubroId: string): ProModulesState {
  const on = new Set(RUBRO_MODULES[rubroId] ?? []);
  return {
    quotes: on.has("quotes"),
    appointments: on.has("appointments"),
    delivery_notes: on.has("delivery_notes"),
    service_orders: on.has("service_orders"),
  };
}

export function moduleSuggestedForRubro(key: ProModuleKey, rubroId: string): boolean {
  return modulesForRubro(rubroId)[key];
}

export function activeProModuleLabels(
  proPlan: boolean,
  modules: ProModulesState,
  rubroId = "general",
): string[] {
  if (!proPlan) return [];
  return PRO_MODULES.filter((m) => modules[m.key]).map((m) =>
    getProModuleNavLabel(m.key, rubroId),
  );
}
