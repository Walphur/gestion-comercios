/** Secciones opcionales del peritaje (Configuración → taller). */

export const PERITAJE_SECTION_KEYS = [
  "tren",
  "frenos",
  "fluidos",
  "tablero",
  "estado",
] as const;

export type PeritajeSectionKey = (typeof PERITAJE_SECTION_KEYS)[number];

export type PeritajeSectionsConfig = Record<PeritajeSectionKey, boolean>;

export const PERITAJE_SECTIONS_SETTING_KEY = "workshop_peritaje_sections";

export const PERITAJE_SECTION_LABELS: Record<PeritajeSectionKey, string> = {
  tren: "Tren delantero y trasero",
  frenos: "Frenos",
  fluidos: "Fluidos",
  tablero: "Tablero y luces",
  estado: "Estado general",
};

export const PERITAJE_SECTION_HINTS: Record<PeritajeSectionKey, string> = {
  tren: "Amortiguadores, rulemanes, piezas de suspensión y dirección",
  frenos: "Discos y pastillas (delanteros y traseros)",
  fluidos: "Aceites de motor, transmisión y dirección",
  tablero: "ABS, testigos y luces",
  estado: "Ruedas, combustible, carrocería e inventario",
};

export const DEFAULT_PERITAJE_SECTIONS: PeritajeSectionsConfig = {
  tren: true,
  frenos: true,
  fluidos: true,
  tablero: true,
  estado: true,
};

export function parsePeritajeSections(raw: string | null | undefined): PeritajeSectionsConfig {
  const out: PeritajeSectionsConfig = { ...DEFAULT_PERITAJE_SECTIONS };
  if (!raw?.trim()) return out;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!data || typeof data !== "object") return out;
    for (const key of PERITAJE_SECTION_KEYS) {
      if (typeof data[key] === "boolean") out[key] = data[key];
    }
    return out;
  } catch {
    return out;
  }
}

export function serializePeritajeSections(cfg: PeritajeSectionsConfig): string {
  const normalized: PeritajeSectionsConfig = { ...DEFAULT_PERITAJE_SECTIONS };
  for (const key of PERITAJE_SECTION_KEYS) {
    normalized[key] = !!cfg[key];
  }
  return JSON.stringify(normalized);
}

/** Pasos canónicos del wizard (1=datos … 6=resumen). */
export type PeritajeWizardStepId = 1 | 2 | 3 | 4 | 5 | 6;

export type PeritajeWizardStepDef = {
  id: PeritajeWizardStepId;
  label: string;
  short: string;
};

const WIZARD_BASE: PeritajeWizardStepDef[] = [
  { id: 1, label: "Ingreso", short: "Vehículo" },
  { id: 2, label: "Tren", short: "Tren" },
  { id: 3, label: "Fluidos", short: "Fluidos" },
  { id: 4, label: "Tablero", short: "Tablero" },
  { id: 5, label: "General", short: "General" },
  { id: 6, label: "Resumen", short: "Resumen" },
];

export function isWizardStepEnabled(
  stepId: PeritajeWizardStepId,
  sections: PeritajeSectionsConfig,
): boolean {
  if (stepId === 1 || stepId === 6) return true;
  if (stepId === 2) return sections.tren || sections.frenos;
  if (stepId === 3) return sections.fluidos;
  if (stepId === 4) return sections.tablero;
  if (stepId === 5) return sections.estado;
  return true;
}

export function enabledWizardSteps(sections: PeritajeSectionsConfig): PeritajeWizardStepDef[] {
  return WIZARD_BASE.map((step) => {
    if (step.id !== 2) return step;
    const tren = sections.tren;
    const frenos = sections.frenos;
    if (tren && frenos) {
      return { ...step, label: "Tren y frenos", short: "Tren" };
    }
    if (tren) return { ...step, label: "Tren", short: "Tren" };
    if (frenos) return { ...step, label: "Frenos", short: "Frenos" };
    return step;
  }).filter((step) => isWizardStepEnabled(step.id, sections));
}

export function nextEnabledWizardStep(
  from: PeritajeWizardStepId,
  sections: PeritajeSectionsConfig,
  dir: 1 | -1,
): PeritajeWizardStepId {
  const enabled = enabledWizardSteps(sections).map((s) => s.id);
  const idx = enabled.indexOf(from);
  if (idx < 0) return enabled[0] ?? 1;
  const next = enabled[idx + dir];
  return next ?? from;
}

export function clampToEnabledWizardStep(
  step: number,
  sections: PeritajeSectionsConfig,
): PeritajeWizardStepId {
  const enabled = enabledWizardSteps(sections).map((s) => s.id);
  if (enabled.includes(step as PeritajeWizardStepId)) return step as PeritajeWizardStepId;
  return enabled[0] ?? 1;
}
