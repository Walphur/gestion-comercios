/** Plantilla fija de peritaje mecánico (app tablet / PC). */

export type ChecklistPctKey =
  | "amortiguadores_del"
  | "amortiguadores_tras"
  | "discos_freno"
  | "pastillas_freno"
  | "discos_freno_tras"
  | "pastillas_freno_tras";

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
  "parrillas_suspension",
  "extremos",
  "homocinetica_caja",
  "maza_rueda",
  "buje_barra_estabilizadora",
  // Piezas nuevas (al final; no reordenar lo existente)
  "cremallera_direccion",
  "portamaza",
  "cubrecazoletas",
  "tope_suspension",
  "soporte_motor",
] as const;

export type ChecklistComponentFlag = (typeof CHECKLIST_COMPONENT_FLAGS)[number];

/** Componentes que admiten lado izquierdo / derecho (además del flag legacy sin lado). */
export const CHECKLIST_PAIRED_COMPONENTS = [
  "cazoletas",
  "precaps",
  "fuelle_homocinetica",
  "bieletas",
  "rotulas",
  "homocinetica_rueda",
  "fuelle_transmision",
  "bujes_parrilla",
  "parrillas_suspension",
  "extremos",
  "homocinetica_caja",
  "maza_rueda",
  "buje_barra_estabilizadora",
  "portamaza",
  "cubrecazoletas",
  "tope_suspension",
  "soporte_motor",
] as const satisfies readonly ChecklistComponentFlag[];

/** Flags tipificados por pieza (hallazgos ricos). */
export const PART_FINDING_FLAG_OPTIONS = {
  cremallera_direccion: ["perdida", "rotura"],
} as const;

export type PartFindingFlag = "perdida" | "rotura";

export const PART_FINDING_FLAG_LABELS: Record<PartFindingFlag, string> = {
  perdida: "Pérdida",
  rotura: "Rotura",
};

/** Detalle por pieza (paralelo a components; no rompe peritajes viejos). */
export type PartFinding = {
  izq?: boolean;
  der?: boolean;
  pct?: number;
  flags?: string[];
  cond?: string;
  note?: string;
};

export type WorkshopFindings = Partial<Record<string, PartFinding>>;

export type ChecklistPairedComponent = (typeof CHECKLIST_PAIRED_COMPONENTS)[number];
export type ChecklistComponentSide = "izq" | "der";
export type ChecklistComponentSideKey = `${ChecklistPairedComponent}_${ChecklistComponentSide}`;
export type ChecklistComponentKey = ChecklistComponentFlag | ChecklistComponentSideKey;

export function isPairedComponent(flag: ChecklistComponentFlag): flag is ChecklistPairedComponent {
  return (CHECKLIST_PAIRED_COMPONENTS as readonly string[]).includes(flag);
}

export function componentSideKey(
  flag: ChecklistPairedComponent,
  side: ChecklistComponentSide,
): ChecklistComponentSideKey {
  return `${flag}_${side}`;
}

export function getComponentSides(
  components: Partial<Record<ChecklistComponentKey, boolean>> | undefined,
  flag: ChecklistComponentFlag,
): { izq: boolean; der: boolean; legacy: boolean } {
  if (!components) return { izq: false, der: false, legacy: false };
  if (!isPairedComponent(flag)) {
    return { izq: false, der: false, legacy: !!components[flag] };
  }
  const izq = !!components[componentSideKey(flag, "izq")];
  const der = !!components[componentSideKey(flag, "der")];
  // Legacy: marcado sin lado (solo el flag base y ninguna side).
  const legacy = !!components[flag] && !izq && !der;
  return { izq, der, legacy };
}

/** True si el componente está en mal estado (legacy o con algún lado). */
export function isComponentFlagged(
  components: Partial<Record<ChecklistComponentKey, boolean>> | undefined,
  flag: ChecklistComponentFlag,
): boolean {
  const sides = getComponentSides(components, flag);
  return sides.legacy || sides.izq || sides.der || !!components?.[flag];
}

/**
 * Actualiza izq/der de un componente pareado.
 * Mantiene el flag base en true si hay algún lado (compatibilidad con lecturas viejas).
 * Si se apagan ambos lados, borra base y sides.
 */
export function withComponentSides(
  components: Partial<Record<ChecklistComponentKey, boolean>>,
  flag: ChecklistPairedComponent,
  next: { izq?: boolean; der?: boolean },
): Partial<Record<ChecklistComponentKey, boolean>> {
  const current = getComponentSides(components, flag);
  const izq = next.izq !== undefined ? next.izq : current.izq;
  const der = next.der !== undefined ? next.der : current.der;
  const out: Partial<Record<ChecklistComponentKey, boolean>> = { ...components };
  delete out[flag];
  delete out[componentSideKey(flag, "izq")];
  delete out[componentSideKey(flag, "der")];
  if (izq) out[componentSideKey(flag, "izq")] = true;
  if (der) out[componentSideKey(flag, "der")] = true;
  if (izq || der) out[flag] = true;
  return out;
}

/** Extras del asistente de ingreso (celular). Se guardan en checklist_json sin migración. */
export interface WorkshopIntakeExtras {
  work_type?: string;
  intake_at?: string;
  /** Etiqueta legible legacy / prints (Vacío…Lleno). */
  fuel_level?: string;
  /** 0–100; null = sin indicar (distinto de Vacío=0). */
  fuel_pct?: number | null;
  /** Estilo de medidor persistido con el peritaje. */
  fuel_gauge?: "analog" | "digital";
  exterior?: string;
  interior?: string;
  belongings?: string;
  damages?: string;
  obs_tren?: string;
  obs_fluidos?: string;
  obs_tablero?: string;
  obs_general?: string;
}

/** Posiciones de neumático (DI/DD/TI/TD + auxilio). */
export const TIRE_POSITIONS = ["fl", "fr", "rl", "rr", "spare"] as const;
export type TirePosition = (typeof TIRE_POSITIONS)[number];

export const TIRE_POSITION_LABELS: Record<TirePosition, string> = {
  fl: "DI",
  fr: "DD",
  rl: "TI",
  rr: "TD",
  spare: "Auxilio",
};

export const TIRE_POSITION_FULL_LABELS: Record<TirePosition, string> = {
  fl: "Delantera izquierda",
  fr: "Delantera derecha",
  rl: "Trasera izquierda",
  rr: "Trasera derecha",
  spare: "Auxilio",
};

export const TIRE_FAULT_IDS = [
  "bordes",
  "centro",
  "borde_ext",
  "borde_int",
  "diagonal",
  "puntual",
  "banda_irregular",
  "abombamiento",
] as const;
export type TireFaultId = (typeof TIRE_FAULT_IDS)[number];

export const TIRE_FAULT_LABELS: Record<TireFaultId, string> = {
  bordes: "Desgaste irregular en los bordes",
  centro: "Desgaste en el centro",
  borde_ext: "Desgaste irregular en el borde exterior",
  borde_int: "Desgaste irregular en el borde interior",
  diagonal: "Desgaste en diagonal",
  puntual: "Desgaste puntual",
  banda_irregular: "Desgaste irregular de la banda",
  abombamiento: "Abombamiento del flanco",
};

/** Etiquetas cortas para chips en celular. */
export const TIRE_FAULT_SHORT_LABELS: Record<TireFaultId, string> = {
  bordes: "Bordes",
  centro: "Centro",
  borde_ext: "Borde ext.",
  borde_int: "Borde int.",
  diagonal: "Diagonal",
  puntual: "Puntual",
  banda_irregular: "Banda irreg.",
  abombamiento: "Abombamiento",
};

export interface WorkshopTireEntry {
  /** Desgaste 0|25|50|75|100 (mismos pasos que CHECKLIST_PCT_STEPS). */
  pct: 0 | 25 | 50 | 75 | 100;
  faults: TireFaultId[];
  note?: string;
}

export type TirePct = WorkshopTireEntry["pct"];

export type WorkshopTires = Partial<Record<TirePosition, WorkshopTireEntry>>;

export const BODY_MARK_VIEWS = ["front", "top", "rear", "left", "right"] as const;
export type BodyMarkView = (typeof BODY_MARK_VIEWS)[number];

export const BODY_MARK_VIEW_LABELS: Record<BodyMarkView, string> = {
  front: "Frente",
  top: "Superior",
  rear: "Trasera",
  left: "Lateral izquierdo",
  right: "Lateral derecho",
};

/** Kinds históricos + extensiones aditivas (sin migración). */
export const BODY_MARK_KINDS = [
  "rayon",
  "golpe",
  "abolladura",
  "faltante",
  "rotura",
  "otro",
] as const;
export type BodyMarkKind = (typeof BODY_MARK_KINDS)[number];

export const BODY_MARK_KIND_LABELS: Record<BodyMarkKind, string> = {
  rayon: "Rayón",
  golpe: "Golpe",
  abolladura: "Abolladura",
  faltante: "Faltante",
  rotura: "Rotura",
  otro: "Otro",
};

/** Glifo corto para leyenda / chips. */
export const BODY_MARK_KIND_GLYPHS: Record<BodyMarkKind, string> = {
  rayon: "×",
  golpe: "○",
  abolladura: "◇",
  faltante: "△",
  rotura: "＋",
  otro: "□",
};

/** Clases semánticas (tokens) por tipo de marca. */
export function bodyMarkKindTone(
  kind: BodyMarkKind,
): "warning" | "danger" | "mute" | "info" {
  if (kind === "rayon" || kind === "abolladura") return "warning";
  if (kind === "golpe" || kind === "rotura") return "danger";
  if (kind === "faltante") return "mute";
  return "info";
}

/** Acepta kinds viejos; desconocidos → otro (no descarta la marca). */
export function coerceBodyMarkKind(raw: unknown): BodyMarkKind {
  if (typeof raw !== "string") return "otro";
  const v = raw.trim().toLowerCase();
  if ((BODY_MARK_KINDS as readonly string[]).includes(v)) return v as BodyMarkKind;
  // Alias legados / typos frecuentes
  if (v === "rayones" || v === "scratch") return "rayon";
  if (v === "dent" || v === "golpeo") return "golpe";
  if (v === "crack" || v === "roto") return "rotura";
  if (v === "missing" || v === "falta") return "faltante";
  return "otro";
}

export interface WorkshopBodyMark {
  id: string;
  view: BodyMarkView;
  /** Coordenada relativa 0–1 dentro del croquis. */
  x: number;
  y: number;
  kind: BodyMarkKind;
  note?: string;
}

export const INVENTORY_CHIP_OPTIONS = [
  "Documentación",
  "Herramientas",
  "Gato",
  "Extintor",
  "Botiquín",
  "Espejos",
  "Radio / estéreo",
  "Cargador",
  "Alfombras",
  "Antena",
] as const;

export interface WorkshopInventory {
  /** Ítems presentes (legado + vigente). */
  items: string[];
  /** Ítems marcados faltantes (aditivo; históricos sin este campo = ok). */
  missing?: string[];
  notes?: string;
}

export type InventoryItemState = "presente" | "faltante" | "no_revisado";

export function inventoryItemState(
  inventory: WorkshopInventory | undefined,
  chip: string,
): InventoryItemState {
  if (!inventory) return "no_revisado";
  if (inventory.items.includes(chip)) return "presente";
  if (inventory.missing?.includes(chip)) return "faltante";
  return "no_revisado";
}

/** Ciclo Presente → Faltante → No revisado → Presente. */
export function cycleInventoryItem(
  inventory: WorkshopInventory | undefined,
  chip: string,
): WorkshopInventory {
  const state = inventoryItemState(inventory, chip);
  if (state === "no_revisado") return setInventoryItemState(inventory, chip, "presente");
  if (state === "presente") return setInventoryItemState(inventory, chip, "faltante");
  return setInventoryItemState(inventory, chip, "no_revisado");
}

/** Fija el estado de un ítem de inventario sin ciclar. */
export function setInventoryItemState(
  inventory: WorkshopInventory | undefined,
  chip: string,
  state: InventoryItemState,
): WorkshopInventory {
  const items = [...(inventory?.items ?? [])];
  const missing = [...(inventory?.missing ?? [])];
  const notes = inventory?.notes;
  const without = (arr: string[]) => arr.filter((x) => x !== chip);
  if (state === "presente") {
    return {
      items: [...without(items), chip],
      missing: without(missing),
      ...(notes ? { notes } : {}),
    };
  }
  if (state === "faltante") {
    return {
      items: without(items),
      missing: [...without(missing), chip],
      ...(notes ? { notes } : {}),
    };
  }
  return {
    items: without(items),
    missing: without(missing),
    ...(notes ? { notes } : {}),
  };
}

export interface WorkshopChecklist {
  pct: Partial<Record<ChecklistPctKey, number>>;
  bad: Partial<Record<ChecklistPctKey | ChecklistTextKey, boolean>>;
  text: Partial<Record<ChecklistTextKey, string>>;
  /** Flags base + opcionales `_izq` / `_der` para componentes pareados. */
  components: Partial<Record<ChecklistComponentKey, boolean>>;
  toggles: Partial<Record<ChecklistToggleKey, boolean>>;
  motivo: string;
  /** Hallazgos ricos por pieza (lado / % / flags / obs). */
  findings?: WorkshopFindings;
  /** Opcional: datos del wizard celular; parse tipado los conserva al re-guardar. */
  intake?: WorkshopIntakeExtras;
  /** Neumáticos por rueda (celular / PC). */
  tires?: WorkshopTires;
  /** Marcas de carrocería en croquis. */
  body_marks?: WorkshopBodyMark[];
  /** Inventario rápido al ingresar. */
  inventory?: WorkshopInventory;
  /** Campos desconocidos de versiones futuras (se re-serializan sin tocar). */
  [extra: string]: unknown;
}

/** % del tren (sin frenos). */
export const CHECKLIST_TREN_PCT_KEYS = [
  "amortiguadores_del",
  "amortiguadores_tras",
] as const satisfies readonly ChecklistPctKey[];

/** % de frenos (delanteros + traseros). */
export const CHECKLIST_FRENOS_PCT_KEYS = [
  "discos_freno",
  "pastillas_freno",
  "discos_freno_tras",
  "pastillas_freno_tras",
] as const satisfies readonly ChecklistPctKey[];

export const CHECKLIST_PCT_KEYS = [
  ...CHECKLIST_TREN_PCT_KEYS,
  ...CHECKLIST_FRENOS_PCT_KEYS,
] as const satisfies readonly ChecklistPctKey[];

export const CHECKLIST_PCT_STEPS = [100, 75, 50, 25, 0] as const;

export const CHECKLIST_PCT_LABELS: Record<ChecklistPctKey, string> = {
  amortiguadores_del: "Amortiguadores delanteros",
  amortiguadores_tras: "Amortiguadores traseros",
  discos_freno: "Discos de freno delanteros",
  pastillas_freno: "Pastillas de freno delanteras",
  discos_freno_tras: "Discos de freno traseros",
  pastillas_freno_tras: "Pastillas de freno traseras",
};

/** Condiciones de texto del tren (sin llantas/neumáticos). */
export const CHECKLIST_TREN_CONDITION_KEYS = [
  "resortes",
  "ruleman_del",
  "ruleman_tras",
  "fuelle_direccion",
] as const satisfies readonly ChecklistTextKey[];

/** Piezas del tren delantero (orden fijo; nuevas al final). */
export const CHECKLIST_FRONT_COMPONENT_FLAGS = [
  "rotulas",
  "bieletas",
  "cazoletas",
  "precaps",
  "extremos",
  "fuelle_homocinetica",
  "homocinetica_rueda",
  "maza_rueda",
  "portamaza",
  "cubrecazoletas",
  "tope_suspension",
  "soporte_motor",
  "cremallera_direccion",
] as const satisfies readonly ChecklistComponentFlag[];

/** Piezas del tren trasero / transmisión. */
export const CHECKLIST_REAR_COMPONENT_FLAGS = [
  "bujes_parrilla",
  "parrillas_suspension",
  "buje_barra_estabilizadora",
  "fuelle_transmision",
  "homocinetica_caja",
] as const satisfies readonly ChecklistComponentFlag[];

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
  homocinetica_rueda: "Semieje lado rueda",
  fuelle_transmision: "Fuelle transmisión",
  bujes_parrilla: "Bujes de parrilla",
  parrillas_suspension: "Parrillas de suspensión",
  extremos: "Extremos",
  homocinetica_caja: "Semieje lado caja",
  maza_rueda: "Maza de rueda",
  buje_barra_estabilizadora: "Buje barra estabilizadora",
  cremallera_direccion: "Cremallera de dirección",
  portamaza: "Portamaza",
  cubrecazoletas: "Cubrecazoletas",
  tope_suspension: "Tope de suspensión",
  soporte_motor: "Soporte de motor",
};

/** Etiqueta legible con lado (para hallazgos / resumen). */
export function componentLabelWithSide(
  flag: ChecklistComponentFlag,
  side?: ChecklistComponentSide | "ambos" | "legacy",
): string {
  const base = CHECKLIST_COMPONENT_LABELS[flag];
  if (side === "izq") return `${base} izquierda`;
  if (side === "der") return `${base} derecha`;
  if (side === "ambos") return `${base} (ambos)`;
  return base;
}

/** Entradas de hallazgos por componente (respeta L/R y legacy). */
export function listFlaggedComponentEntries(
  components: Partial<Record<ChecklistComponentKey, boolean>> | undefined,
): { key: string; flag: ChecklistComponentFlag; label: string }[] {
  const out: { key: string; flag: ChecklistComponentFlag; label: string }[] = [];
  for (const flag of CHECKLIST_COMPONENT_FLAGS) {
    const sides = getComponentSides(components, flag);
    if (sides.izq) {
      out.push({
        key: `comp:${flag}_izq`,
        flag,
        label: componentLabelWithSide(flag, "izq"),
      });
    }
    if (sides.der) {
      out.push({
        key: `comp:${flag}_der`,
        flag,
        label: componentLabelWithSide(flag, "der"),
      });
    }
    if (sides.legacy || (isComponentFlagged(components, flag) && !sides.izq && !sides.der)) {
      out.push({
        key: `comp:${flag}`,
        flag,
        label: componentLabelWithSide(flag, "legacy"),
      });
    }
  }
  return out;
}

const KNOWN_CHECKLIST_KEYS = new Set([
  "pct",
  "bad",
  "text",
  "components",
  "toggles",
  "motivo",
  "findings",
  "intake",
  "tires",
  "body_marks",
  "inventory",
]);

const KNOWN_FINDING_PART_KEYS = new Set<string>([
  ...(CHECKLIST_COMPONENT_FLAGS as readonly string[]),
  "resortes",
  "cremallera_direccion",
]);

function isPartFindingFlag(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0 && v.trim().length <= 40;
}

export function normalizeWorkshopFindings(raw: unknown): WorkshopFindings | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: WorkshopFindings = {};
  let any = false;
  for (const [key, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!KNOWN_FINDING_PART_KEYS.has(key) || !entry || typeof entry !== "object") continue;
    const e = entry as {
      izq?: unknown;
      der?: unknown;
      pct?: unknown;
      flags?: unknown;
      cond?: unknown;
      note?: unknown;
    };
    const finding: PartFinding = {};
    if (e.izq === true) finding.izq = true;
    if (e.der === true) finding.der = true;
    if (e.pct != null && Number.isFinite(Number(e.pct))) {
      finding.pct = clampChecklistPct(Number(e.pct));
    }
    if (Array.isArray(e.flags)) {
      const flags = e.flags.filter(isPartFindingFlag).map((f) => f.trim());
      if (flags.length) finding.flags = flags;
    }
    if (typeof e.cond === "string" && e.cond.trim()) finding.cond = e.cond.trim();
    if (typeof e.note === "string" && e.note.trim()) finding.note = e.note.trim();
    if (
      finding.izq ||
      finding.der ||
      finding.pct != null ||
      finding.flags?.length ||
      finding.cond ||
      finding.note
    ) {
      out[key] = finding;
      any = true;
    }
  }
  return any ? out : undefined;
}

/**
 * Sincroniza `components` booleanos desde lados de un finding
 * (compatibilidad con resumen / lecturas viejas).
 */
export function syncComponentsFromFinding(
  components: Partial<Record<ChecklistComponentKey, boolean>>,
  partKey: string,
  finding: PartFinding | undefined,
): Partial<Record<ChecklistComponentKey, boolean>> {
  if (!(CHECKLIST_COMPONENT_FLAGS as readonly string[]).includes(partKey)) {
    return components;
  }
  const flag = partKey as ChecklistComponentFlag;
  if (isPairedComponent(flag)) {
    return withComponentSides(components, flag, {
      izq: !!finding?.izq,
      der: !!finding?.der,
    });
  }
  const next = { ...components };
  const on = !!(
    finding?.izq ||
    finding?.der ||
    finding?.flags?.length ||
    finding?.note ||
    finding?.cond ||
    (finding?.pct != null && finding.pct < 100)
  );
  if (on) next[flag] = true;
  else delete next[flag];
  return next;
}

export function upsertPartFinding(
  checklist: WorkshopChecklist,
  partKey: string,
  patch: Partial<PartFinding> | null,
): WorkshopChecklist {
  const prev = { ...(checklist.findings?.[partKey] ?? {}) };
  let nextFinding: PartFinding | undefined;
  if (patch == null) {
    nextFinding = undefined;
  } else {
    nextFinding = { ...prev };
    if ("izq" in patch) {
      if (patch.izq) nextFinding.izq = true;
      else delete nextFinding.izq;
    }
    if ("der" in patch) {
      if (patch.der) nextFinding.der = true;
      else delete nextFinding.der;
    }
    if ("pct" in patch) {
      if (patch.pct == null) delete nextFinding.pct;
      else nextFinding.pct = clampChecklistPct(patch.pct);
    }
    if ("flags" in patch) {
      if (!patch.flags?.length) delete nextFinding.flags;
      else nextFinding.flags = [...patch.flags];
    }
    if ("cond" in patch) {
      if (!patch.cond?.trim()) delete nextFinding.cond;
      else nextFinding.cond = patch.cond.trim();
    }
    if ("note" in patch) {
      if (!patch.note?.trim()) delete nextFinding.note;
      else nextFinding.note = patch.note.trim();
    }
    const empty =
      !nextFinding.izq &&
      !nextFinding.der &&
      nextFinding.pct == null &&
      !nextFinding.flags?.length &&
      !nextFinding.cond &&
      !nextFinding.note;
    if (empty) nextFinding = undefined;
  }
  const findings: WorkshopFindings = { ...(checklist.findings ?? {}) };
  if (nextFinding) findings[partKey] = nextFinding;
  else delete findings[partKey];
  const components = syncComponentsFromFinding(checklist.components, partKey, nextFinding);
  return {
    ...checklist,
    findings: Object.keys(findings).length ? findings : undefined,
    components,
  };
}

export function formatFindingsSummaryLines(findings: WorkshopFindings | undefined): string[] {
  if (!findings) return [];
  const lines: string[] = [];
  for (const [key, f] of Object.entries(findings)) {
    if (!f) continue;
    const label =
      (CHECKLIST_COMPONENT_LABELS as Record<string, string>)[key] ??
      (CHECKLIST_TEXT_LABELS as Record<string, string>)[key] ??
      key;
    const bits: string[] = [];
    if (f.izq && f.der) bits.push("ambos lados");
    else if (f.izq) bits.push("izq");
    else if (f.der) bits.push("der");
    if (f.pct != null) bits.push(`${clampChecklistPct(f.pct)}%`);
    if (f.cond) bits.push(f.cond);
    if (f.flags?.length) {
      bits.push(
        f.flags
          .map((flag) => PART_FINDING_FLAG_LABELS[flag as PartFindingFlag] ?? flag)
          .join(", "),
      );
    }
    if (f.note?.trim()) bits.push(f.note.trim());
    if (!bits.length) continue;
    lines.push(`${label}: ${bits.join(" · ")}`);
  }
  return lines;
}

function snapTirePct(value: unknown): TirePct {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 100;
  let best: TirePct = 100;
  let bestDist = Infinity;
  for (const step of CHECKLIST_PCT_STEPS) {
    const d = Math.abs(step - n);
    if (d < bestDist) {
      bestDist = d;
      best = step;
    }
  }
  return best;
}

function isTireFaultId(v: unknown): v is TireFaultId {
  return typeof v === "string" && (TIRE_FAULT_IDS as readonly string[]).includes(v);
}

function isTirePosition(v: unknown): v is TirePosition {
  return typeof v === "string" && (TIRE_POSITIONS as readonly string[]).includes(v);
}

function isBodyMarkView(v: unknown): v is BodyMarkView {
  return typeof v === "string" && (BODY_MARK_VIEWS as readonly string[]).includes(v);
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0.5;
  return Math.max(0, Math.min(1, n));
}

export function normalizeWorkshopTires(raw: unknown): WorkshopTires | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: WorkshopTires = {};
  let any = false;
  for (const [key, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!isTirePosition(key) || !entry || typeof entry !== "object") continue;
    const e = entry as { pct?: unknown; faults?: unknown; note?: unknown };
    const faults = Array.isArray(e.faults) ? e.faults.filter(isTireFaultId) : [];
    const note = typeof e.note === "string" && e.note.trim() ? e.note.trim() : undefined;
    out[key] = { pct: snapTirePct(e.pct), faults, ...(note ? { note } : {}) };
    any = true;
  }
  return any ? out : undefined;
}

export function normalizeBodyMarks(raw: unknown): WorkshopBodyMark[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: WorkshopBodyMark[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;
    if (!isBodyMarkView(m.view)) continue;
    // kind desconocido → otro (conserva la marca; no rompe históricos)
    if (m.kind == null || m.kind === "") continue;
    const kind = coerceBodyMarkKind(m.kind);
    const id =
      typeof m.id === "string" && m.id.trim()
        ? m.id.trim()
        : `m_${out.length}_${Math.random().toString(36).slice(2, 8)}`;
    const note = typeof m.note === "string" && m.note.trim() ? m.note.trim() : undefined;
    out.push({
      id,
      view: m.view,
      x: clamp01(Number(m.x)),
      y: clamp01(Number(m.y)),
      kind,
      ...(note ? { note } : {}),
    });
  }
  return out.length ? out : undefined;
}

export function normalizeInventory(raw: unknown): WorkshopInventory | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as { items?: unknown; missing?: unknown; notes?: unknown };
  const items = Array.isArray(r.items)
    ? r.items.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim())
    : [];
  const missingRaw = Array.isArray(r.missing)
    ? r.missing.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim())
    : [];
  // Un ítem no puede estar en ambos; prioriza presente.
  const itemSet = new Set(items);
  const missing = missingRaw.filter((x) => !itemSet.has(x));
  const notes = typeof r.notes === "string" && r.notes.trim() ? r.notes.trim() : undefined;
  if (!items.length && !missing.length && !notes) return undefined;
  return {
    items,
    ...(missing.length ? { missing } : {}),
    ...(notes ? { notes } : {}),
  };
}

export function emptyWorkshopChecklist(): WorkshopChecklist {
  return {
    pct: {
      amortiguadores_del: 100,
      amortiguadores_tras: 100,
      discos_freno: 100,
      pastillas_freno: 100,
      discos_freno_tras: 100,
      pastillas_freno_tras: 100,
    },
    bad: {},
    text: {},
    components: {},
    toggles: {},
    motivo: "",
  };
}

export function formatTiresLegacySummary(tires: WorkshopTires | undefined): string {
  if (!tires) return "";
  const parts: string[] = [];
  for (const pos of TIRE_POSITIONS) {
    const entry = tires[pos];
    if (!entry) continue;
    const faultBits = entry.faults.map((f) => TIRE_FAULT_SHORT_LABELS[f]).filter(Boolean);
    let bit = `${TIRE_POSITION_LABELS[pos]} ${entry.pct}%`;
    if (faultBits.length) bit += ` (${faultBits.join(", ")})`;
    if (entry.note?.trim()) bit += ` — ${entry.note.trim()}`;
    parts.push(bit);
  }
  return parts.join(" · ");
}

export function formatBodyMarksLegacySummary(marks: WorkshopBodyMark[] | undefined): string {
  if (!marks?.length) return "";
  const byView = new Map<BodyMarkView, WorkshopBodyMark[]>();
  for (const m of marks) {
    const list = byView.get(m.view) ?? [];
    list.push(m);
    byView.set(m.view, list);
  }
  const parts: string[] = [];
  for (const view of BODY_MARK_VIEWS) {
    const list = byView.get(view);
    if (!list?.length) continue;
    const counts: Partial<Record<BodyMarkKind, number>> = {};
    for (const m of list) counts[m.kind] = (counts[m.kind] ?? 0) + 1;
    const bits = BODY_MARK_KINDS.filter((k) => counts[k])
      .map((k) => {
        const n = counts[k]!;
        const lab =
          k === "rayon" ? (n > 1 ? "rayones" : "rayón") : `${BODY_MARK_KIND_LABELS[k].toLowerCase()}${n > 1 ? "s" : ""}`;
        return `${n} ${lab}`;
      })
      .join(", ");
    parts.push(`${BODY_MARK_VIEW_LABELS[view]}: ${bits}`);
  }
  return parts.join(" · ");
}

export function formatBodyMarksDamagesSummary(marks: WorkshopBodyMark[] | undefined): string {
  if (!marks?.length) return "";
  const relevant = marks.filter(
    (m) =>
      m.kind === "golpe" ||
      m.kind === "abolladura" ||
      m.kind === "faltante" ||
      m.kind === "rotura",
  );
  if (!relevant.length) return "";
  return relevant
    .map((m) => {
      const base = `${BODY_MARK_VIEW_LABELS[m.view]} · ${BODY_MARK_KIND_LABELS[m.kind]}`;
      return m.note?.trim() ? `${base}: ${m.note.trim()}` : base;
    })
    .join(" · ");
}

export function formatInventoryLegacyBelongings(inventory: WorkshopInventory | undefined): string {
  if (!inventory) return "";
  const items = inventory.items.filter(Boolean);
  const missing = (inventory.missing ?? []).filter(Boolean);
  const notes = inventory.notes?.trim() || "";
  const parts: string[] = [];
  if (items.length) parts.push(items.join(", "));
  if (missing.length) parts.push(`Falta: ${missing.join(", ")}`);
  if (notes) parts.push(notes);
  return parts.join(" · ");
}

/** Conteos por tipo de marca (resumen croquis). */
export function bodyMarkCountsByKind(
  marks: WorkshopBodyMark[] | undefined,
): Partial<Record<BodyMarkKind, number>> {
  const counts: Partial<Record<BodyMarkKind, number>> = {};
  if (!marks?.length) return counts;
  for (const m of marks) {
    counts[m.kind] = (counts[m.kind] ?? 0) + 1;
  }
  return counts;
}

/** Genera resúmenes legados para PDF / historial / campos planos antiguos. */
export function withStructuredLegacySummaries(checklist: WorkshopChecklist): WorkshopChecklist {
  const next: WorkshopChecklist = {
    ...checklist,
    text: { ...checklist.text },
    intake: checklist.intake ? { ...checklist.intake } : {},
  };
  const tireLine = formatTiresLegacySummary(checklist.tires);
  if (tireLine) next.text.neumaticos = tireLine;

  const bodyLine = formatBodyMarksLegacySummary(checklist.body_marks);
  if (bodyLine) {
    next.intake = next.intake || {};
    next.intake.exterior = bodyLine;
  }

  const damageLine = formatBodyMarksDamagesSummary(checklist.body_marks);
  if (damageLine) {
    next.intake = next.intake || {};
    const free = next.intake.damages?.trim() || "";
    // Conservar texto libre de cristales/ópticas; anteponer marcas estructuradas.
    if (!free) next.intake.damages = damageLine;
    else if (!free.includes(damageLine.slice(0, 24))) {
      next.intake.damages = `${damageLine} · ${free}`;
    }
  }

  const belongLine = formatInventoryLegacyBelongings(checklist.inventory);
  if (belongLine) {
    next.intake = next.intake || {};
    if (!next.intake.belongings?.trim()) next.intake.belongings = belongLine;
  }

  return next;
}

export function parseWorkshopChecklist(raw: string | null | undefined): WorkshopChecklist | null {
  if (!raw?.trim()) return null;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!data || typeof data !== "object") return null;
    const parsed: WorkshopChecklist = {
      pct: data.pct && typeof data.pct === "object" ? (data.pct as WorkshopChecklist["pct"]) : {},
      bad: data.bad && typeof data.bad === "object" ? (data.bad as WorkshopChecklist["bad"]) : {},
      text: data.text && typeof data.text === "object" ? (data.text as WorkshopChecklist["text"]) : {},
      components:
        data.components && typeof data.components === "object"
          ? (data.components as WorkshopChecklist["components"])
          : {},
      toggles:
        data.toggles && typeof data.toggles === "object"
          ? (data.toggles as WorkshopChecklist["toggles"])
          : {},
      motivo: typeof data.motivo === "string" ? data.motivo : "",
    };
    // Conservar intake del wizard celular para no borrarlo al re-guardar en PC.
    if (data.intake && typeof data.intake === "object") {
      parsed.intake = data.intake as WorkshopIntakeExtras;
    }
    const tires = normalizeWorkshopTires(data.tires);
    if (tires) parsed.tires = tires;
    const marks = normalizeBodyMarks(data.body_marks);
    if (marks) parsed.body_marks = marks;
    const inventory = normalizeInventory(data.inventory);
    if (inventory) parsed.inventory = inventory;
    const findings = normalizeWorkshopFindings(data.findings);
    if (findings) parsed.findings = findings;

    // Conservar claves desconocidas (versiones futuras / extras).
    for (const [key, value] of Object.entries(data)) {
      if (KNOWN_CHECKLIST_KEYS.has(key)) continue;
      parsed[key] = value;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function serializeWorkshopChecklist(checklist: WorkshopChecklist): string {
  return JSON.stringify(withStructuredLegacySummaries(checklist));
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

export function tiresSummaryLines(tires: WorkshopTires | undefined): string[] {
  const line = formatTiresLegacySummary(tires);
  return line ? [`Neumáticos: ${line}`] : [];
}

export function bodyMarksSummaryLines(marks: WorkshopBodyMark[] | undefined): string[] {
  if (!marks?.length) return [];
  return [
    `Carrocería: ${marks.length} marca${marks.length === 1 ? "" : "s"} · ${formatBodyMarksLegacySummary(marks)}`,
  ];
}

export function inventorySummaryLines(inventory: WorkshopInventory | undefined): string[] {
  const line = formatInventoryLegacyBelongings(inventory);
  return line ? [`Inventario: ${line}`] : [];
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
    // Si hay neumáticos estructurados, el resumen detallado va aparte.
    if (key === "neumaticos" && checklist.tires && Object.keys(checklist.tires).length) continue;
    const value = checklist.text[key]?.trim();
    if (!value) continue;
    const bad = checklist.bad[key] ? " — en mal estado" : "";
    lines.push(`${CHECKLIST_TEXT_LABELS[key]}: ${formatTextValue(key, value)}${bad}`);
  }
  lines.push(...tiresSummaryLines(checklist.tires));
  lines.push(...bodyMarksSummaryLines(checklist.body_marks));
  lines.push(...inventorySummaryLines(checklist.inventory));
  const comps = listFlaggedComponentEntries(checklist.components).map((e) => e.label);
  if (comps.length) lines.push(`Componentes en mal estado: ${comps.join(", ")}`);
  lines.push(...formatFindingsSummaryLines(checklist.findings));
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

/** Quita de un bloque de notas las líneas que ya salen del resumen del checklist (evita duplicados largos). */
export function stripChecklistSummaryFromNotes(
  rawNotes: string | null | undefined,
  checklist: WorkshopChecklist | null | undefined,
  extraKnownLines: string[] = [],
): string {
  const text = (rawNotes ?? "").trim();
  if (!text) return "";
  const normalize = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();
  const known = new Set<string>();
  if (checklist) {
    for (const line of checklistSummaryLines(checklist)) {
      const k = normalize(line);
      if (k) known.add(k);
    }
  }
  for (const line of extraKnownLines) {
    for (const part of line.split(/\r?\n/)) {
      const k = normalize(part);
      if (k) known.add(k);
    }
  }
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const clean = raw.replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const k = clean.toLowerCase();
    if (known.has(k) || seen.has(k)) continue;
    seen.add(k);
    kept.push(clean);
  }
  return kept.join("\n");
}

export function newBodyMarkId(): string {
  return `bm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
