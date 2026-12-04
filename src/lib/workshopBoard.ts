/**
 * Vista de tablero del taller (Etapa 5): campos de tarjeta y próxima acción
 * a partir de status OT + meta wq_work_v1 (sin inventar estados DB).
 */

import type { ServiceOrder, ServiceOrderStatus } from "../types";
import {
  WORKSHOP_LINE_STATUS_LABELS,
  splitWorkMetaFromNotes,
  type WorkshopLineWorkStatus,
  type WorkshopOrderWorkMeta,
} from "./workshopWorkMeta";

const LINE_ACTION_PRIORITY: Record<WorkshopLineWorkStatus, number> = {
  waiting_auth: 10,
  waiting_parts: 20,
  diagnosing: 30,
  pending: 40,
  repairing: 50,
  not_done: 90,
  done: 100,
};

const STATUS_NEXT_ACTION: Record<ServiceOrderStatus, string> = {
  pending: "Revisar e iniciar",
  in_progress: "Continuar reparación",
  waiting_parts: "Conseguir repuestos",
  ready: "Entregar al cliente",
  delivered: "Entregada",
  cancelled: "Cancelada",
};

export function parseWorkshopBoardMeta(
  notes: string | null | undefined,
): WorkshopOrderWorkMeta | null {
  return splitWorkMetaFromNotes(notes).meta;
}

/** Responsable: assignee en meta de líneas activas; si no, seller_name de la OT. */
export function deriveWorkshopAssignee(
  meta: WorkshopOrderWorkMeta | null | undefined,
  sellerName?: string | null,
): string | null {
  if (meta?.items) {
    const active: string[] = [];
    const any: string[] = [];
    for (const item of Object.values(meta.items)) {
      const name = (item.assignee ?? "").trim();
      if (!name) continue;
      any.push(name);
      if (item.work_status !== "done" && item.work_status !== "not_done") {
        active.push(name);
      }
    }
    if (active.length) return active[0]!;
    if (any.length) return any[0]!;
  }
  const seller = (sellerName ?? "").trim();
  return seller || null;
}

/** Próxima acción: prioriza work_status pendiente en meta; si no, etiqueta del status OT. */
export function deriveWorkshopNextAction(
  status: ServiceOrderStatus | string,
  meta: WorkshopOrderWorkMeta | null | undefined,
): string {
  if (status === "pending_sync") return "Esperar sincronización en la PC";
  if (meta?.items) {
    let best: WorkshopLineWorkStatus | null = null;
    let bestRank = Infinity;
    for (const item of Object.values(meta.items)) {
      const ws = item.work_status ?? "pending";
      if (ws === "done" || ws === "not_done") continue;
      const rank = LINE_ACTION_PRIORITY[ws] ?? 80;
      if (rank < bestRank) {
        bestRank = rank;
        best = ws;
      }
    }
    if (best) {
      if (best === "waiting_auth") return "Pedir autorización";
      if (best === "waiting_parts") return "Conseguir repuestos";
      if (best === "diagnosing") return "Completar diagnóstico";
      if (best === "repairing") return "Continuar reparación";
      if (best === "pending") return "Iniciar trabajo";
      return WORKSHOP_LINE_STATUS_LABELS[best];
    }
  }
  if (status in STATUS_NEXT_ACTION) {
    return STATUS_NEXT_ACTION[status as ServiceOrderStatus];
  }
  return String(status || "Sin acción");
}

function ymdFromDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Tiempo desde ingreso usando service_date (día) o created_at (datetime). */
export function formatTimeInShop(
  serviceDate: string | null | undefined,
  createdAt: string | null | undefined,
  now = new Date(),
): string {
  const entryYmd = boardEntryYmd(serviceDate, createdAt);
  if (!entryYmd) return "—";
  // Mismo día calendario = «Hoy» (service_date ancla a mediodía y no debe decir «Hace N h»).
  if (entryYmd === ymdFromDate(now)) return "Hoy";
  const raw = (serviceDate ?? "").trim() || (createdAt ?? "").trim();
  const parsed = parseBoardDate(raw);
  if (!parsed) return "—";
  const ms = now.getTime() - parsed.getTime();
  if (!Number.isFinite(ms) || ms < 0) return "Hoy";
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return mins <= 1 ? "Hace un momento" : `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return hours === 1 ? "Hace 1 h" : `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Desde ayer";
  if (days < 14) return `Hace ${days} días`;
  if (days < 45) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? "Hace 1 semana" : `Hace ${weeks} semanas`;
  }
  const months = Math.floor(days / 30);
  return months <= 1 ? "Hace 1 mes" : `Hace ${months} meses`;
}

function parseBoardDate(raw: string): Date | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T12:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const normalized = raw.includes("T") ? raw : raw.replace(" ", "T");
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function boardEntryYmd(
  serviceDate: string | null | undefined,
  createdAt: string | null | undefined,
): string {
  const sd = (serviceDate ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(sd)) return sd;
  const ca = (createdAt ?? "").trim();
  return ca.slice(0, 10);
}

export type WorkshopBoardCardModel = {
  plate: string;
  brandModel: string;
  customer: string;
  orderNumber: string;
  status: string;
  timeInShop: string;
  assignee: string | null;
  nextAction: string;
  title: string;
};

export function buildWorkshopBoardCard(
  o: ServiceOrder,
  now = new Date(),
): WorkshopBoardCardModel {
  const meta = parseWorkshopBoardMeta(o.notes);
  const plate = (o.vehicle_plate ?? "").trim();
  const brandModel = [o.vehicle_brand, o.vehicle_model].filter(Boolean).join(" ").trim();
  return {
    plate: plate || "Sin patente",
    brandModel: brandModel || (o.subject_notes?.trim() || "—"),
    customer: (o.customer_name ?? "").trim() || "Sin cliente",
    orderNumber: o.order_number,
    status: o.status,
    timeInShop: formatTimeInShop(o.service_date, o.created_at, now),
    assignee: deriveWorkshopAssignee(meta, o.seller_name),
    nextAction: deriveWorkshopNextAction(o.status, meta),
    title: o.title,
  };
}
