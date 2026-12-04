/**
 * Armado puro de ítems / meta desde un peritaje (sin DB).
 * Usado por createServiceOrderFromInspection y bridge celular.
 */

import { extractWorkshopFindings } from "./workshopFindings";
import {
  checklistSummaryLines,
  parseWorkshopChecklist,
} from "./workshopChecklist";
import {
  emptyWorkshopOrderWorkMeta,
  newWorkshopSyncId,
  type WorkshopOrderWorkMeta,
} from "./workshopWorkMeta";

/** Forma mínima de línea de OT (compatible con ServiceOrderItemInput). */
export type WorkshopBuiltOrderItem = {
  sync_id: string;
  product_id: null;
  variant_id: null;
  name: string;
  qty: number;
  unit_price: number;
  discount_pct: number;
  line_total: number;
  is_labor: true;
};

export type CreateOrderFromInspectionResult = {
  orderId: number;
  created: boolean;
  orderNumber?: string;
};

function laborLine(name: string, syncId: string): WorkshopBuiltOrderItem {
  return {
    sync_id: syncId,
    product_id: null,
    variant_id: null,
    name,
    qty: 1,
    unit_price: 0,
    discount_pct: 0,
    line_total: 0,
    is_labor: true,
  };
}

/** Arma ítems sugeridos desde un peritaje (motivo solicitado + hallazgos recomendados). */
export function buildItemsFromInspectionChecklist(
  checklistJson: string | null | undefined,
  customerReported: string | null | undefined,
  inspectionId: number | null,
): {
  items: WorkshopBuiltOrderItem[];
  workMeta: WorkshopOrderWorkMeta;
  title: string;
  summary: string;
} {
  const checklist = parseWorkshopChecklist(checklistJson);
  const motivo =
    (customerReported ?? "").trim() ||
    checklist?.motivo?.trim() ||
    "Diagnóstico / ingreso";
  const summary = checklist
    ? checklistSummaryLines(checklist).join("\n")
    : motivo;
  const findings = extractWorkshopFindings(checklist);
  const workMeta = emptyWorkshopOrderWorkMeta(inspectionId);
  const items: WorkshopBuiltOrderItem[] = [];

  const motivoSync = newWorkshopSyncId();
  items.push(laborLine(motivo.slice(0, 120), motivoSync));
  workMeta.items[motivoSync] = {
    auth: "requested",
    work_status: "pending",
    priority: "normal",
    source: "motivo",
  };

  for (const finding of findings) {
    const sid = newWorkshopSyncId();
    items.push(laborLine(finding.label.slice(0, 160), sid));
    workMeta.items[sid] = {
      auth: "recommended",
      work_status: "waiting_auth",
      priority: finding.priority,
      source: "finding",
      finding_key: finding.key,
    };
  }

  return {
    items,
    workMeta,
    title: motivo.slice(0, 120),
    summary,
  };
}

/**
 * Si el peritaje ya tiene OT vinculada, reutiliza esa (idempotencia).
 * Null = todavía no hay vínculo y hay que crear.
 */
export function reuseLinkedServiceOrderIfAny(
  inspection: { service_order_id: number | null },
  existing: { order_number?: string } | null,
): CreateOrderFromInspectionResult | null {
  if (inspection.service_order_id == null) return null;
  return {
    orderId: inspection.service_order_id,
    created: false,
    orderNumber: existing?.order_number,
  };
}
