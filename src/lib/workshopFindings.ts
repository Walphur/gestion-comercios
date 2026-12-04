import {
  CHECKLIST_COMPONENT_FLAGS,
  CHECKLIST_COMPONENT_LABELS,
  CHECKLIST_OIL_KEYS,
  CHECKLIST_PCT_KEYS,
  CHECKLIST_PCT_LABELS,
  CHECKLIST_TEXT_LABELS,
  CHECKLIST_TOGGLE_LABELS,
  clampChecklistPct,
  oilLevelLabel,
  type ChecklistTextKey,
  type ChecklistToggleKey,
  type WorkshopChecklist,
} from "./workshopChecklist";
import type { WorkshopWorkPriority } from "./workshopWorkMeta";

export interface WorkshopFinding {
  key: string;
  label: string;
  priority: WorkshopWorkPriority;
}

function conditionTone(value: string | undefined): "ok" | "warn" | "bad" | "mute" {
  if (!value) return "mute";
  if (value === "OK" || value === "nuevo" || value === "claro") return "ok";
  if (value === "Revisar" || value === "medio" || value === "Testigo") return "warn";
  return "bad";
}

/**
 * Hallazgos del peritaje que sugieren trabajo (no son autorización del cliente).
 * Excluye lo OK / no revisado.
 */
export function extractWorkshopFindings(
  checklist: WorkshopChecklist | null | undefined,
): WorkshopFinding[] {
  if (!checklist) return [];
  const out: WorkshopFinding[] = [];

  for (const key of CHECKLIST_PCT_KEYS) {
    const pct = checklist.pct[key];
    if (pct == null) continue;
    const value = clampChecklistPct(pct);
    const flagged = !!checklist.bad[key];
    if (!flagged && value >= 75) continue;
    const priority: WorkshopWorkPriority =
      flagged || value <= 25 ? "urgent" : value < 50 ? "high" : "normal";
    out.push({
      key: `pct:${key}`,
      label: `${CHECKLIST_PCT_LABELS[key]} (${value}%${flagged ? ", mal estado" : ""})`,
      priority,
    });
  }

  for (const key of Object.keys(CHECKLIST_TEXT_LABELS) as ChecklistTextKey[]) {
    const raw = checklist.text[key]?.trim();
    if (!raw) continue;
    const tone = conditionTone(raw);
    if (tone === "ok" || tone === "mute") continue;
    const shown = (CHECKLIST_OIL_KEYS as readonly string[]).includes(key)
      ? oilLevelLabel(raw) || raw
      : raw;
    out.push({
      key: `text:${key}`,
      label: `${CHECKLIST_TEXT_LABELS[key]}: ${shown}`,
      priority: tone === "bad" ? "high" : "normal",
    });
  }

  for (const flag of CHECKLIST_COMPONENT_FLAGS) {
    if (!checklist.components[flag]) continue;
    out.push({
      key: `comp:${flag}`,
      label: CHECKLIST_COMPONENT_LABELS[flag],
      priority: "high",
    });
  }

  for (const key of Object.keys(CHECKLIST_TOGGLE_LABELS) as ChecklistToggleKey[]) {
    if (checklist.toggles[key] !== true) continue;
    out.push({
      key: `toggle:${key}`,
      label: `${CHECKLIST_TOGGLE_LABELS[key]} (falla)`,
      priority: "urgent",
    });
  }

  return out;
}

export function findingAlreadyOnOrder(
  findingKey: string,
  metaItems: Record<string, { finding_key?: string | null }>,
): boolean {
  return Object.values(metaItems).some((m) => m.finding_key === findingKey);
}
