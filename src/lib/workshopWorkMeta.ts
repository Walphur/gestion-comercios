/**
 * Contrato de autorización / trabajos de taller (Etapa 4).
 *
 * Vive en `service_orders.notes` como trailer versionado (sin migración):
 *
 *   notas humanas…
 *
 *   ---wq_work_v1---
 *   {"v":1,"inspection_id":12,"items":{"<sync_id>":{...}}}
 *
 * Cada clave de `items` es el `sync_id` de `service_order_items`.
 * No confundir hallazgo de peritaje (`auth: recommended`) con autorización del cliente.
 */

export const WQ_WORK_MARKER = "---wq_work_v1---";

/** Autorización del cliente (distinto del estado de la OT cabecera). */
export type WorkshopAuthStatus =
  | "recommended"
  | "requested"
  | "authorized"
  | "rejected";

/** Estado operativo del trabajo (solo UI / meta; no altera status de la OT). */
export type WorkshopLineWorkStatus =
  | "pending"
  | "diagnosing"
  | "waiting_auth"
  | "waiting_parts"
  | "repairing"
  | "done"
  | "not_done";

export type WorkshopWorkSource =
  | "motivo"
  | "finding"
  | "diagnosis"
  | "extra"
  | "catalog";

export type WorkshopWorkPriority = "low" | "normal" | "high" | "urgent";

export interface WorkshopItemWorkMeta {
  auth: WorkshopAuthStatus;
  work_status?: WorkshopLineWorkStatus;
  priority?: WorkshopWorkPriority;
  assignee?: string | null;
  obs?: string | null;
  source?: WorkshopWorkSource;
  /** Clave estable del hallazgo (p.ej. pastillas_freno, comp:cazoletas). */
  finding_key?: string | null;
}

export interface WorkshopOrderWorkMeta {
  v: 1;
  inspection_id?: number | null;
  items: Record<string, WorkshopItemWorkMeta>;
}

export const WORKSHOP_AUTH_LABELS: Record<WorkshopAuthStatus, string> = {
  recommended: "Recomendado",
  requested: "Solicitado",
  authorized: "Autorizado",
  rejected: "Rechazado",
};

export const WORKSHOP_LINE_STATUS_LABELS: Record<WorkshopLineWorkStatus, string> = {
  pending: "Pendiente",
  diagnosing: "En diagnóstico",
  waiting_auth: "Esperando autorización",
  waiting_parts: "Esperando repuestos",
  repairing: "En reparación",
  done: "Terminado",
  not_done: "No realizado",
};

export function newWorkshopSyncId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

export function emptyWorkshopOrderWorkMeta(
  inspectionId?: number | null,
): WorkshopOrderWorkMeta {
  return { v: 1, inspection_id: inspectionId ?? null, items: {} };
}

export function isChargeableAuth(auth: WorkshopAuthStatus | undefined): boolean {
  return auth === "authorized" || auth === "requested";
}

/** Ítems recomendados/rechazados con importe no deben cobrarse como autorizados. */
export function listUnauthorizedBillableSyncIds(
  items: { sync_id?: string | null; line_total: number }[],
  meta: WorkshopOrderWorkMeta | null | undefined,
): string[] {
  if (!meta) return [];
  const out: string[] = [];
  for (const it of items) {
    const sid = it.sync_id?.trim();
    if (!sid || !(it.line_total > 0)) continue;
    const auth = meta.items[sid]?.auth;
    if (auth === "recommended" || auth === "rejected") out.push(sid);
  }
  return out;
}

export function splitWorkMetaFromNotes(raw: string | null | undefined): {
  notes: string;
  meta: WorkshopOrderWorkMeta | null;
} {
  const text = raw ?? "";
  const idx = text.indexOf(WQ_WORK_MARKER);
  if (idx < 0) return { notes: text, meta: null };
  const notes = text.slice(0, idx).replace(/\s+$/, "");
  const jsonPart = text.slice(idx + WQ_WORK_MARKER.length).trim();
  try {
    const parsed = JSON.parse(jsonPart) as WorkshopOrderWorkMeta;
    if (!parsed || parsed.v !== 1 || typeof parsed.items !== "object" || !parsed.items) {
      return { notes: text, meta: null };
    }
    return { notes, meta: parsed };
  } catch {
    return { notes: text, meta: null };
  }
}

export function composeWorkMetaNotes(
  humanNotes: string | null | undefined,
  meta: WorkshopOrderWorkMeta | null | undefined,
): string | null {
  const human = (humanNotes ?? "").replace(/\s+$/, "");
  if (!meta || !meta.items || Object.keys(meta.items).length === 0) {
    return human || null;
  }
  const payload: WorkshopOrderWorkMeta = {
    v: 1,
    inspection_id: meta.inspection_id ?? null,
    items: meta.items,
  };
  const block = `${WQ_WORK_MARKER}\n${JSON.stringify(payload)}`;
  return human ? `${human}\n\n${block}` : block;
}

export function upsertItemWorkMeta(
  meta: WorkshopOrderWorkMeta,
  syncId: string,
  patch: Partial<WorkshopItemWorkMeta> & Pick<WorkshopItemWorkMeta, "auth">,
): WorkshopOrderWorkMeta {
  const prev = meta.items[syncId];
  return {
    ...meta,
    items: {
      ...meta.items,
      [syncId]: {
        auth: patch.auth,
        work_status: patch.work_status ?? prev?.work_status ?? "pending",
        priority: patch.priority ?? prev?.priority ?? "normal",
        assignee: patch.assignee !== undefined ? patch.assignee : (prev?.assignee ?? null),
        obs: patch.obs !== undefined ? patch.obs : (prev?.obs ?? null),
        source: patch.source ?? prev?.source ?? "extra",
        finding_key:
          patch.finding_key !== undefined ? patch.finding_key : (prev?.finding_key ?? null),
      },
    },
  };
}
