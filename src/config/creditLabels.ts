import type { Rubro } from "../types";

/**
 * Cómo se llama la venta a cuenta según el rubro.
 * El medio de pago interno sigue siendo `fiado` (no cambia la matemática ni los reportes).
 */
export interface CreditLabels {
  /** Botón corto en el cobro (POS). */
  button: string;
  /** Nombre largo en selects / tooltips. */
  long: string;
  /** Nota bajo el cobro. */
  saleNote: string;
  /** Botón del listado de clientes. */
  detailButton: string;
  /** Título del modal de detalle. */
  detailTitle: string;
  /** Línea de historial: compra a…. */
  purchaseLine: string;
  /** Vacío en historial. */
  historyEmpty: string;
}

const FIADO: CreditLabels = {
  button: "Fiado",
  long: "Fiado / cuenta corriente",
  saleNote: "Venta a cuenta corriente",
  detailButton: "Detalle de fiado",
  detailTitle: "Detalle de fiado",
  purchaseLine: "Compra a fiado",
  historyEmpty: "Todavía no tiene compras a fiado ni pagos.",
};

const CUENTA: CreditLabels = {
  button: "Cta. cte.",
  long: "Cuenta corriente",
  saleNote: "Venta a cuenta corriente",
  detailButton: "Detalle de cuenta corriente",
  detailTitle: "Detalle de cuenta corriente",
  purchaseLine: "Compra a cuenta corriente",
  historyEmpty: "Todavía no tiene compras a cuenta corriente ni pagos.",
};

/** Indumentaria y rubros que en el comercio hablan de cuenta corriente, no de «fiado». */
const CUENTA_CORRIENTE_RUBROS = new Set<Rubro>([
  "ropa",
  "ferreteria",
  "farmacia",
  "petshop",
  "taller",
]);

export function usesCuentaCorrienteLabel(rubro: Rubro | string | null | undefined): boolean {
  return !!rubro && CUENTA_CORRIENTE_RUBROS.has(rubro as Rubro);
}

export function getCreditLabels(rubro: Rubro | string | null | undefined): CreditLabels {
  return usesCuentaCorrienteLabel(rubro) ? CUENTA : FIADO;
}
