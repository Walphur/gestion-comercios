/** Plantilla fija de peritaje mecánico (app tablet / PC). */

export type ChecklistPctKey =
  | "amortiguadores_del"
  | "amortiguadores_tras"
  | "discos_freno"
  | "pastillas_freno";

export type ChecklistTextKey =
  | "resortes"
  | "ruleman_del"
  | "ruleman_tras"
  | "fuelle_direccion"
  | "aceite_motor"
  | "aceite_transmision"
  | "aceite_direccion"
  | "abs"
  | "llantas"
  | "neumaticos";

export type ChecklistToggleKey = "presion_aceite" | "luces_ext" | "check_engine";

export const CHECKLIST_COMPONENT_FLAGS = [
  "cazoletas",
  "precaps",
  "fuelle_homocinetica",
  "bieletas",
  "rotulas",
  "homocinetica_rueda",
  "fuelle_transmision",
  "bujes_parrilla",
  "extremos",
  "homocinetica_caja",
  "maza_rueda",
  "buje_barra_estabilizadora",
] as const;

export type ChecklistComponentFlag = (typeof CHECKLIST_COMPONENT_FLAGS)[number];

/** Extras del asistente de ingreso (celular). Se guardan en checklist_json sin migración. */
export interface WorkshopIntakeExtras {
  work_type?: string;
  intake_at?: string;
  fuel_level?: string;
  exterior?: string;
  interior?: string;
  belongings?: string;
  damages?: string;
  obs_tren?: string;
  obs_fluidos?: string;
  obs_tablero?: string;
  obs_general?: string;
}

export interface WorkshopChecklist {
  pct: Partial<Record<ChecklistPctKey, number>>;
  bad: Partial<Record<ChecklistPctKey | ChecklistTextKey, boolean>>;
  text: Partial<Record<ChecklistTextKey, string>>;
  components: Partial<Record<ChecklistComponentFlag, boolean>>;
  toggles: Partial<Record<ChecklistToggleKey, boolean>>;
  motivo: string;
  /** Opcional: datos del wizard celular; parse tipado los conserva al re-guardar. */
  intake?: WorkshopIntakeExtras;
}

export const CHECKLIST_PCT_KEYS = [
  "amortiguadores_del",
  "amortiguadores_tras",
  "discos_freno",
  "pastillas_freno",
] as const satisfies readonly ChecklistPctKey[];

export const CHECKLIST_PCT_STEPS = [100, 75, 50, 25, 0] as const;

export const CHECKLIST_PCT_LABELS: Record<ChecklistPctKey, string> = {
  amortiguadores_del: "Amortiguadores delanteros",
  amortiguadores_tras: "Amortiguadores traseros",
  discos_freno: "Discos de freno",
  pastillas_freno: "Pastillas de freno",
};

/** Estado mecánico por chips (se guarda en checklist.text). */
export const CHECKLIST_CONDITION_OPTIONS = ["OK", "Revisar", "Mal", "Cambiar"] as const;

export const CHECKLIST_CONDITION_KEYS = [
  "resortes",
  "ruleman_del",
  "ruleman_tras",
  "fuelle_direccion",
  "llantas",
  "neumaticos",
] as const satisfies readonly ChecklistTextKey[];

export const CHECKLIST_ABS_OPTIONS = ["OK", "Testigo", "Fallo", "Sin ABS"] as const;

/** Color del aceite: de nuevo (ámbar) a negro. */
export const CHECKLIST_OIL_LEVELS = [
  { id: "nuevo", label: "Nuevo", color: "#f5c518" },
  { id: "claro", label: "Claro", color: "#c9a227" },
  { id: "medio", label: "Medio", color: "#6b5428" },
  { id: "oscuro", label: "Oscuro", color: "#3a342c" },
  { id: "negro", label: "Negro", color: "#111111" },
] as const;

export type ChecklistOilLevelId = (typeof CHECKLIST_OIL_LEVELS)[number]["id"];

export const CHECKLIST_OIL_KEYS = [
  "aceite_motor",
  "aceite_transmision",
  "aceite_direccion",
] as const satisfies readonly ChecklistTextKey[];

export const CHECKLIST_TEXT_LABELS: Record<ChecklistTextKey, string> = {
  resortes: "Resortes",
  ruleman_del: "Rulemán delantero",
  ruleman_tras: "Rulemán trasero",
  fuelle_direccion: "Fuelle de dirección",
  aceite_motor: "Aceite de motor",
  aceite_transmision: "Aceite de transmisión",
  aceite_direccion: "Aceite dirección hidráulica",
  abs: "ABS",
  llantas: "Llantas",
  neumaticos: "Neumáticos",
};

export const CHECKLIST_TOGGLE_LABELS: Record<ChecklistToggleKey, string> = {
  presion_aceite: "Presión de aceite",
  luces_ext: "Luces exteriores",
  check_engine: "Check engine",
};

export const CHECKLIST_COMPONENT_LABELS: Record<ChecklistComponentFlag, string> = {
  cazoletas: "Cazoletas",
  precaps: "Precaps",
  fuelle_homocinetica: "Fuelle homocinética",
  bieletas: "Bieletas",
  rotulas: "Rótulas",
  homocinetica_rueda: "Homocinética L/rueda",
  fuelle_transmision: "Fuelle transmisión",
  bujes_parrilla: "Bujes de parrilla",
  extremos: "Extremos",
  homocinetica_caja: "Homocinética L/caja",
  maza_rueda: "Maza de rueda",
  buje_barra_estabilizadora: "Buje barra estabilizadora",
};

export function emptyWorkshopChecklist(): WorkshopChecklist {
  return {
    pct: {
      amortiguadores_del: 100,
      amortiguadores_tras: 100,
      discos_freno: 100,
      pastillas_freno: 100,
    },
    bad: {},
    text: {},
    components: {},
    toggles: {},
    motivo: "",
  };
}

export function parseWorkshopChecklist(raw: string | null | undefined): WorkshopChecklist | null {
  if (!raw?.trim()) return null;
  try {
    const data = JSON.parse(raw) as WorkshopChecklist;
    if (!data || typeof data !== "object") return null;
    const parsed: WorkshopChecklist = {
      pct: data.pct && typeof data.pct === "object" ? data.pct : {},
      bad: data.bad && typeof data.bad === "object" ? data.bad : {},
      text: data.text && typeof data.text === "object" ? data.text : {},
      components: data.components && typeof data.components === "object" ? data.components : {},
      toggles: data.toggles && typeof data.toggles === "object" ? data.toggles : {},
      motivo: typeof data.motivo === "string" ? data.motivo : "",
    };
    // Conservar intake del wizard celular para no borrarlo al re-guardar en PC.
    if (data.intake && typeof data.intake === "object") {
      parsed.intake = data.intake;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function serializeWorkshopChecklist(checklist: WorkshopChecklist): string {
  return JSON.stringify(checklist);
}

export function oilLevelLabel(id: string | null | undefined): string {
  if (!id) return "";
  const hit = CHECKLIST_OIL_LEVELS.find((l) => l.id === id);
  return hit?.label ?? id;
}

export function oilLevelColor(id: string | null | undefined): string | null {
  if (!id) return null;
  return CHECKLIST_OIL_LEVELS.find((l) => l.id === id)?.color ?? null;
}

export function clampChecklistPct(value: number): number {
  if (!Number.isFinite(value)) return 100;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function pctFillColor(pct: number): string {
  if (pct >= 75) return "var(--color-success)";
  if (pct >= 40) return "var(--color-warning)";
  return "var(--color-danger)";
}

function formatTextValue(key: ChecklistTextKey, value: string): string {
  if ((CHECKLIST_OIL_KEYS as readonly string[]).includes(key)) {
    return oilLevelLabel(value) || value;
  }
  return value;
}

export function checklistSummaryLines(checklist: WorkshopChecklist): string[] {
  const lines: string[] = [];
  if (checklist.motivo.trim()) lines.push(`Motivo: ${checklist.motivo.trim()}`);
  for (const key of CHECKLIST_PCT_KEYS) {
    const pct = checklist.pct[key];
    if (pct == null) continue;
    const bad = checklist.bad[key] ? " — en mal estado" : "";
    lines.push(`${CHECKLIST_PCT_LABELS[key]}: ${clampChecklistPct(pct)}%${bad}`);
  }
  for (const key of Object.keys(CHECKLIST_TEXT_LABELS) as ChecklistTextKey[]) {
    const value = checklist.text[key]?.trim();
    if (!value) continue;
    const bad = checklist.bad[key] ? " — en mal estado" : "";
    lines.push(`${CHECKLIST_TEXT_LABELS[key]}: ${formatTextValue(key, value)}${bad}`);
  }
  const comps = CHECKLIST_COMPONENT_FLAGS.filter((k) => checklist.components[k]).map(
    (k) => CHECKLIST_COMPONENT_LABELS[k],
  );
  if (comps.length) lines.push(`Componentes en mal estado: ${comps.join(", ")}`);
  for (const key of Object.keys(CHECKLIST_TOGGLE_LABELS) as ChecklistToggleKey[]) {
    if (checklist.toggles[key] != null) {
      lines.push(`${CHECKLIST_TOGGLE_LABELS[key]}: ${checklist.toggles[key] ? "sí" : "no"}`);
    }
  }
  return lines;
}

export function checklistHasContent(checklist: WorkshopChecklist | null | undefined): boolean {
  if (!checklist) return false;
  return checklistSummaryLines(checklist).length > 0;
}
