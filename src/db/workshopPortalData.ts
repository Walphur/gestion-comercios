import { getDb } from "./index";
import { backfillVehicleShareCodes } from "./vehicles";
import { normalizeShareCode } from "../lib/vehicleShareCode";
import { splitWorkMetaFromNotes } from "../lib/workshopWorkMeta";
import {
  CHECKLIST_PCT_KEYS,
  CHECKLIST_TEXT_LABELS,
  CHECKLIST_TOGGLE_LABELS,
  TIRE_FAULT_SHORT_LABELS,
  TIRE_POSITIONS,
  TIRE_POSITION_LABELS,
  clampChecklistPct,
  formatFindingsSummaryLines,
  listFlaggedComponentEntries,
  parseWorkshopChecklist,
  stripChecklistSummaryFromNotes,
  type ChecklistTextKey,
  type ChecklistToggleKey,
} from "../lib/workshopChecklist";

/** Días durante los cuales el historial público muestra precios del trabajo. */
export const PORTAL_PRICE_VISIBLE_DAYS = 30;

export interface WorkshopPortalOrderItem {
  name: string;
  qty: number;
  is_labor: boolean;
  assignee?: string | null;
  /** Solo se publica si el trabajo tiene menos de `PORTAL_PRICE_VISIBLE_DAYS`. */
  unit_price?: number;
  line_total?: number;
}

export interface WorkshopPortalOrder {
  order_number: string;
  date: string;
  title: string;
  status: string;
  odometer_km?: number | null;
  performed_by?: string | null;
  /** Solo se publica si el trabajo tiene menos de `PORTAL_PRICE_VISIBLE_DAYS`. */
  total?: number;
  items: WorkshopPortalOrderItem[];
}

export interface WorkshopPortalTireEntry {
  pos: string;
  label: string;
  pct: number;
  faults?: string[];
  note?: string;
}

export interface WorkshopPortalBodyMark {
  view: "front" | "rear" | "top" | "left" | "right";
  x: number;
  y: number;
  kind: "rayon" | "golpe" | "abolladura" | "faltante" | "rotura" | "otro";
  note?: string;
}

export interface WorkshopPortalInventory {
  items?: string[];
  missing?: string[];
  notes?: string;
}

export interface WorkshopPortalChecklist {
  pct?: Record<string, number>;
  bad?: Record<string, boolean>;
  text?: Record<string, string>;
  toggles?: Record<string, boolean>;
  components?: string[];
  findings?: string[];
  tires?: WorkshopPortalTireEntry[];
  body_marks?: WorkshopPortalBodyMark[];
  inventory?: WorkshopPortalInventory;
  motivo?: string;
  fuel_pct?: number;
  obs_public?: Record<string, string>;
}

export interface WorkshopPortalInspection {
  inspection_number: string;
  date: string;
  order_number?: string | null;
  odometer_km?: number | null;
  fuel_level?: string | null;
  exterior_condition?: string | null;
  interior_condition?: string | null;
  customer_reported?: string | null;
  notes?: string | null;
  received_by?: string | null;
  checklist?: WorkshopPortalChecklist | null;
}

export interface WorkshopPortalVehicle {
  plate: string;
  plate_norm: string;
  share_code: string;
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  orders: WorkshopPortalOrder[];
  inspections: WorkshopPortalInspection[];
}

function normalizePlate(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

interface VehicleRow {
  id: number;
  plate: string;
  share_code: string | null;
  brand: string | null;
  model: string | null;
  year: number | null;
}

interface OrderRow {
  id: number;
  order_number: string;
  title: string;
  status: string;
  odometer_km: number | null;
  service_date: string | null;
  created_at: string;
  vehicle_id: number;
  notes: string | null;
  seller_name: string | null;
}

interface InspectionRow {
  id: number;
  inspection_number: string;
  created_at: string;
  vehicle_id: number;
  odometer_km: number | null;
  fuel_level: string | null;
  exterior_condition: string | null;
  interior_condition: string | null;
  customer_reported: string | null;
  notes: string | null;
  received_by: string | null;
  service_order_id: number | null;
  order_number: string | null;
  checklist_json: string | null;
}

interface ItemRow {
  parent_id: number;
  sync_id: string | null;
  name: string;
  qty: number;
  unit_price: number;
  line_total: number;
  is_labor?: number;
}

function parsePortalDateMs(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized =
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T12:00:00Z`
      : /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(trimmed) &&
          !/[zZ]|[+-]\d{2}:?\d{2}$/.test(trimmed)
        ? `${trimmed.replace(" ", "T")}Z`
        : trimmed;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

/** True si la fecha del trabajo está dentro de la ventana de precios públicos. */
export function portalOrderPricesVisible(
  date: string | null | undefined,
  now: number = Date.now(),
): boolean {
  const ms = parsePortalDateMs(date);
  if (ms === null) return false;
  return now - ms <= PORTAL_PRICE_VISIBLE_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Extrae únicamente el detalle técnico público del peritaje.
 * Excluye croquis de carrocería (body_marks), inventario personal (belongings/inventory),
 * precios y cualquier campo interno.
 */
function extractPublicChecklist(rawJson: string | null | undefined): WorkshopPortalChecklist | null {
  const cl = parseWorkshopChecklist(rawJson);
  if (!cl) return null;

  const out: WorkshopPortalChecklist = {};
  let hasAny = false;

  const pct: Record<string, number> = {};
  for (const key of CHECKLIST_PCT_KEYS) {
    const raw = cl.pct[key] as unknown;
    const num =
      typeof raw === "number"
        ? raw
        : typeof raw === "string" && raw.trim()
          ? Number(raw)
          : NaN;
    if (Number.isFinite(num)) {
      pct[key] = clampChecklistPct(num);
    }
  }
  if (Object.keys(pct).length > 0) {
    out.pct = pct;
    hasAny = true;
  }

  const bad: Record<string, boolean> = {};
  for (const key of [
    ...CHECKLIST_PCT_KEYS,
    ...(Object.keys(CHECKLIST_TEXT_LABELS) as ChecklistTextKey[]),
  ]) {
    if (cl.bad[key] === true) bad[key] = true;
  }
  if (Object.keys(bad).length > 0) {
    out.bad = bad;
    hasAny = true;
  }

  const text: Record<string, string> = {};
  for (const key of Object.keys(CHECKLIST_TEXT_LABELS) as ChecklistTextKey[]) {
    const val = cl.text[key]?.trim();
    if (val) text[key] = val.slice(0, 160);
  }
  if (Object.keys(text).length > 0) {
    out.text = text;
    hasAny = true;
  }

  const toggles: Record<string, boolean> = {};
  for (const key of Object.keys(CHECKLIST_TOGGLE_LABELS) as ChecklistToggleKey[]) {
    if (typeof cl.toggles[key] === "boolean") {
      toggles[key] = cl.toggles[key]!;
    }
  }
  if (Object.keys(toggles).length > 0) {
    out.toggles = toggles;
    hasAny = true;
  }

  const components = listFlaggedComponentEntries(cl.components).map((e) => e.label);
  if (components.length > 0) {
    out.components = components.slice(0, 40);
    hasAny = true;
  }

  const findings = formatFindingsSummaryLines(cl.findings);
  if (findings.length > 0) {
    out.findings = findings.slice(0, 40);
    hasAny = true;
  }

  if (cl.tires) {
    const tires: WorkshopPortalTireEntry[] = [];
    for (const pos of TIRE_POSITIONS) {
      const entry = cl.tires[pos];
      if (!entry) continue;
      const faults = entry.faults
        .map((f) => TIRE_FAULT_SHORT_LABELS[f])
        .filter(Boolean);
      tires.push({
        pos,
        label: TIRE_POSITION_LABELS[pos],
        pct: entry.pct,
        ...(faults.length ? { faults } : {}),
        ...(entry.note?.trim() ? { note: entry.note.trim().slice(0, 120) } : {}),
      });
    }
    if (tires.length > 0) {
      out.tires = tires;
      hasAny = true;
    }
  }

  if (cl.motivo?.trim()) {
    out.motivo = cl.motivo.trim().slice(0, 240);
    hasAny = true;
  }

  if (typeof cl.intake?.fuel_pct === "number" && Number.isFinite(cl.intake.fuel_pct)) {
    out.fuel_pct = clampChecklistPct(cl.intake.fuel_pct);
    hasAny = true;
  }

  const obsPublic: Record<string, string> = {};
  if (cl.intake?.obs_tren?.trim()) obsPublic.tren = cl.intake.obs_tren.trim().slice(0, 300);
  if (cl.intake?.obs_fluidos?.trim()) obsPublic.fluidos = cl.intake.obs_fluidos.trim().slice(0, 300);
  if (cl.intake?.obs_tablero?.trim()) obsPublic.tablero = cl.intake.obs_tablero.trim().slice(0, 300);
  if (cl.intake?.obs_general?.trim()) obsPublic.general = cl.intake.obs_general.trim().slice(0, 400);
  if (Object.keys(obsPublic).length > 0) {
    out.obs_public = obsPublic;
    hasAny = true;
  }

  if (Array.isArray(cl.body_marks) && cl.body_marks.length > 0) {
    const marks: WorkshopPortalBodyMark[] = [];
    for (const m of cl.body_marks.slice(0, 40)) {
      if (!m || typeof m.x !== "number" || typeof m.y !== "number") continue;
      marks.push({
        view: m.view,
        x: Math.max(0, Math.min(1, Math.round(m.x * 1000) / 1000)),
        y: Math.max(0, Math.min(1, Math.round(m.y * 1000) / 1000)),
        kind: m.kind,
        ...(m.note?.trim() ? { note: m.note.trim().slice(0, 120) } : {}),
      });
    }
    if (marks.length > 0) {
      out.body_marks = marks;
      hasAny = true;
    }
  }

  if (cl.inventory) {
    const items = (cl.inventory.items ?? [])
      .map((s) => s.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 30);
    const missing = (cl.inventory.missing ?? [])
      .map((s) => s.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 30);
    const notes = cl.inventory.notes?.trim().slice(0, 240) || "";
    if (items.length > 0 || missing.length > 0 || notes) {
      out.inventory = {
        ...(items.length ? { items } : {}),
        ...(missing.length ? { missing } : {}),
        ...(notes ? { notes } : {}),
      };
      hasAny = true;
    }
  }

  return hasAny ? out : null;
}

function ensureVehicle(
  map: Map<number, WorkshopPortalVehicle>,
  row: VehicleRow,
): WorkshopPortalVehicle | null {
  const plateNorm = normalizePlate(row.plate);
  const shareCode = normalizeShareCode(row.share_code);
  if (!plateNorm || shareCode.length < 6) return null;
  let vehicle = map.get(row.id);
  if (!vehicle) {
    vehicle = {
      plate: row.plate.trim(),
      plate_norm: plateNorm,
      share_code: shareCode,
      brand: row.brand,
      model: row.model,
      year: row.year,
      orders: [],
      inspections: [],
    };
    map.set(row.id, vehicle);
  }
  return vehicle;
}

/** Arma el snapshot técnico sanitizado para subir al portal web del cliente del taller. */
export async function buildWorkshopPortalVehicles(): Promise<WorkshopPortalVehicle[]> {
  await backfillVehicleShareCodes();
  const db = await getDb();
  const vehicles = await db.select<VehicleRow[]>(
    `SELECT DISTINCT v.id, v.plate, v.share_code, v.brand, v.model, v.year
     FROM vehicles v
     WHERE v.id IN (
       SELECT vehicle_id FROM service_orders
         WHERE vehicle_id IS NOT NULL AND status != 'cancelled'
       UNION
       SELECT vehicle_id FROM vehicle_inspections
         WHERE vehicle_id IS NOT NULL
     )
       AND v.plate IS NOT NULL AND TRIM(v.plate) != ''`,
  );
  if (vehicles.length === 0) return [];

  const vehicleIds = vehicles.map((v) => v.id);
  const placeholders = vehicleIds.map((_, i) => `$${i + 1}`).join(",");

  const [orders, inspections, orderItems] = await Promise.all([
    db.select<OrderRow[]>(
      `SELECT o.id, o.order_number, o.title, o.status, o.odometer_km, o.service_date,
              o.created_at, o.vehicle_id, o.notes, u.display_name AS seller_name
       FROM service_orders o
       LEFT JOIN users u ON u.id = o.user_id
       WHERE o.vehicle_id IN (${placeholders}) AND o.status != 'cancelled'
       ORDER BY o.id DESC
       LIMIT 3000`,
      vehicleIds,
    ),
    db.select<InspectionRow[]>(
      `SELECT i.id, i.inspection_number, i.created_at, i.vehicle_id, i.odometer_km,
              i.fuel_level, i.exterior_condition, i.interior_condition,
              i.customer_reported, i.notes, i.received_by, i.service_order_id,
              i.checklist_json, o.order_number
       FROM vehicle_inspections i
       LEFT JOIN service_orders o ON o.id = i.service_order_id
       WHERE i.vehicle_id IN (${placeholders})
       ORDER BY i.id DESC
       LIMIT 1500`,
      vehicleIds,
    ),
    db.select<ItemRow[]>(
      `SELECT order_id AS parent_id, sync_id, name, qty, unit_price, line_total, is_labor
       FROM service_order_items
       WHERE order_id IN (
         SELECT id FROM service_orders
         WHERE vehicle_id IN (${placeholders}) AND status != 'cancelled'
       )
       ORDER BY sort_order, id`,
      vehicleIds,
    ),
  ]);

  const rawItemsByOrderId = new Map<number, ItemRow[]>();
  for (const it of orderItems) {
    const list = rawItemsByOrderId.get(it.parent_id) ?? [];
    list.push(it);
    rawItemsByOrderId.set(it.parent_id, list);
  }

  const byVehicle = new Map<number, WorkshopPortalVehicle>();
  for (const v of vehicles) ensureVehicle(byVehicle, v);

  for (const o of orders) {
    const vehicle = byVehicle.get(o.vehicle_id);
    if (!vehicle || vehicle.orders.length >= 60) continue;

    // Extrae solo asignaciones (quién hizo el trabajo); nunca publica notas internas.
    const { meta } = splitWorkMetaFromNotes(o.notes);
    const assignees = new Set<string>();
    const items: WorkshopPortalOrderItem[] = [];
    const orderDate = o.service_date ?? o.created_at;
    const showPrices = portalOrderPricesVisible(orderDate);
    let orderTotal = 0;

    for (const it of rawItemsByOrderId.get(o.id) ?? []) {
      const sid = it.sync_id?.trim() || "";
      const itemMeta = sid ? meta?.items[sid] : undefined;
      if (itemMeta?.auth === "rejected") continue;
      const assignee = itemMeta?.assignee?.trim() || null;
      if (assignee) assignees.add(assignee);
      const unitPrice = Number(it.unit_price) || 0;
      const lineTotal = Number(it.line_total) || 0;
      orderTotal += lineTotal;
      items.push({
        name: it.name,
        qty: it.qty,
        is_labor: it.is_labor === 1,
        ...(assignee ? { assignee } : {}),
        ...(showPrices
          ? {
              unit_price: Math.round(unitPrice * 100) / 100,
              line_total: Math.round(lineTotal * 100) / 100,
            }
          : {}),
      });
    }

    const performedBy =
      assignees.size > 0
        ? Array.from(assignees).slice(0, 5).join(", ")
        : o.seller_name?.trim() || null;

    vehicle.orders.push({
      order_number: o.order_number,
      date: orderDate,
      title: o.title,
      status: o.status,
      odometer_km: o.odometer_km,
      ...(performedBy ? { performed_by: performedBy } : {}),
      ...(showPrices ? { total: Math.round(orderTotal * 100) / 100 } : {}),
      items,
    });
  }

  for (const ins of inspections) {
    const vehicle = byVehicle.get(ins.vehicle_id);
    if (!vehicle || vehicle.inspections.length >= 25) continue;
    const parsedChecklist = parseWorkshopChecklist(ins.checklist_json);
    const checklist = extractPublicChecklist(ins.checklist_json);
    const obsValues = checklist?.obs_public ? Object.values(checklist.obs_public) : [];
    const cleanNotes =
      stripChecklistSummaryFromNotes(ins.notes, parsedChecklist, obsValues) || null;
    vehicle.inspections.push({
      inspection_number: ins.inspection_number,
      date: ins.created_at,
      order_number: ins.order_number,
      odometer_km: ins.odometer_km,
      fuel_level: ins.fuel_level,
      exterior_condition: ins.exterior_condition,
      interior_condition: ins.interior_condition,
      customer_reported: ins.customer_reported,
      notes: cleanNotes,
      received_by: ins.received_by,
      ...(checklist ? { checklist } : {}),
    });
  }

  return Array.from(byVehicle.values()).filter(
    (v) => v.orders.length > 0 || v.inspections.length > 0,
  );
}

export function workshopSlugify(raw: string): string {
  const base = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "taller";
}
