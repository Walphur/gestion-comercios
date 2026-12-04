/** Nivel de combustible del peritaje — escala 0–100; null = sin indicar. */

export type FuelGaugeStyle = "analog" | "digital";

export const FUEL_LEVEL_LABELS = ["Vacío", "1/4", "1/2", "3/4", "Lleno"] as const;
export type FuelLevelLabel = (typeof FUEL_LEVEL_LABELS)[number];

const LEVEL_TO_PCT: Record<string, number> = {
  Vacío: 0,
  "1/4": 25,
  "1/2": 50,
  "3/4": 75,
  Lleno: 100,
};

/** Mapea etiqueta legacy → pct; desconocido → null. */
export function fuelPctFromLevel(level: string | null | undefined): number | null {
  if (level == null) return null;
  const t = String(level).trim();
  if (!t) return null;
  if (Object.prototype.hasOwnProperty.call(LEVEL_TO_PCT, t)) return LEVEL_TO_PCT[t];
  const n = Number(t);
  if (Number.isFinite(n)) return clampFuelPct(n);
  return null;
}

/** Etiqueta legible para prints / columna fuel_level. */
export function fuelLevelFromPct(pct: number | null | undefined): string {
  if (pct == null || !Number.isFinite(pct)) return "";
  const v = clampFuelPct(pct);
  if (v <= 2) return "Vacío";
  if (v <= 30) return "1/4";
  if (v <= 55) return "1/2";
  if (v <= 80) return "3/4";
  return "Lleno";
}

export function clampFuelPct(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function normalizeFuelGauge(raw: unknown): FuelGaugeStyle {
  return raw === "digital" ? "digital" : "analog";
}

/**
 * Resuelve pct/level/gauge desde intake (legacy chips o campos nuevos).
 * «Sin indicar» = fuel_pct null y sin level → distinto de Vacío (0).
 */
export function resolveFuelState(input: {
  fuel_pct?: number | null;
  fuel_level?: string | null;
  fuel_gauge?: string | null;
}): {
  pct: number | null;
  level: string;
  gauge: FuelGaugeStyle;
} {
  const gauge = normalizeFuelGauge(input.fuel_gauge);
  if (input.fuel_pct === null) {
    return { pct: null, level: "", gauge };
  }
  if (typeof input.fuel_pct === "number" && Number.isFinite(input.fuel_pct)) {
    const pct = clampFuelPct(input.fuel_pct);
    return { pct, level: fuelLevelFromPct(pct), gauge };
  }
  const fromLevel = fuelPctFromLevel(input.fuel_level);
  if (fromLevel != null) {
    return { pct: fromLevel, level: fuelLevelFromPct(fromLevel), gauge };
  }
  return { pct: null, level: "", gauge };
}

export function fuelSummaryLabel(pct: number | null | undefined, level?: string | null): string {
  if (pct == null) {
    const t = (level || "").trim();
    return t || "";
  }
  return `${fuelLevelFromPct(pct)} (${clampFuelPct(pct)}%)`;
}
