import { invoke } from "@tauri-apps/api/core";
import { createCustomer, findCustomerByDocument } from "../db/customers";
import { createServiceOrder } from "../db/serviceOrders";
import { createInspection, linkInspectionToServiceOrder } from "../db/vehicleInspections";
import { buildItemsFromInspectionChecklist } from "./workshopOrderFromInspection";
import {
  createVehicle,
  findVehicleByPlate,
  getVehicle,
  normalizePlate,
  updateVehicle,
} from "../db/vehicles";
import { composeWorkMetaNotes } from "./workshopWorkMeta";
import { resolveFuelState } from "./workshopFuel";

type WorkshopIngresoOp = {
  id: string;
  kind?: string;
  applied?: number;
  customer?: {
    first_name?: string;
    last_name?: string;
    phone?: string;
    document?: string;
  };
  vehicle?: {
    plate?: string;
    brand?: string;
    model?: string;
    year?: number | null;
    odometer_km?: number | null;
  };
  checklist_json?: string | null;
  received_by?: string | null;
};

type IntakeExtras = {
  fuel_level?: string;
  fuel_pct?: number | null;
  fuel_gauge?: "analog" | "digital";
  exterior?: string;
  interior?: string;
  belongings?: string;
  damages?: string;
  obs_tren?: string;
  obs_fluidos?: string;
  obs_tablero?: string;
  obs_general?: string;
  work_type?: string;
  intake_at?: string;
};

function readIntakeExtras(checklistJson: string | null | undefined): IntakeExtras {
  if (!checklistJson?.trim()) return {};
  try {
    const raw = JSON.parse(checklistJson) as { intake?: IntakeExtras };
    return raw?.intake && typeof raw.intake === "object" ? raw.intake : {};
  } catch {
    return {};
  }
}

let busy = false;
let started = false;

export function startPhoneWorkshopBridge() {
  if (started) return;
  started = true;
  const tick = () => {
    void drainWorkshopOps();
  };
  tick();
  // Más frecuente: el ingreso del celular queda en cola hasta que la PC lo tome.
  window.setInterval(tick, 5000);
}

async function drainWorkshopOps() {
  if (busy) return;
  busy = true;
  try {
    // Traer cola del worker antes de aplicar (si el vínculo está activo).
    try {
      await invoke("catalog_mobile_sync_now");
    } catch {
      /* sin vínculo o sync en curso */
    }
    const ops = await invoke<WorkshopIngresoOp[]>("catalog_mobile_take_workshop_ops");
    for (const op of ops ?? []) {
      try {
        if (!op.applied) {
          await applyWorkshopIngreso(op);
          await invoke("catalog_mobile_mark_workshop_op", { id: op.id });
        }
        await invoke("catalog_mobile_finish_workshop_op", {
          id: op.id,
          ok: true,
          error: null,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await invoke("catalog_mobile_finish_workshop_op", {
          id: op.id,
          ok: false,
          error: message.slice(0, 180),
        });
      }
    }
  } catch {
    /* Desktop sin vínculo o fuera de Tauri. */
  } finally {
    busy = false;
  }
}

async function applyWorkshopIngreso(op: WorkshopIngresoOp) {
  const plateRaw = op.vehicle?.plate?.trim() || "";
  const plate = normalizePlate(plateRaw);
  if (plate.length < 5) throw new Error("Indicá una patente válida.");

  const first = (op.customer?.first_name || "").trim();
  const last = (op.customer?.last_name || "").trim();
  const phone = (op.customer?.phone || "").trim();
  const document = (op.customer?.document || "").trim();
  const name = [first, last].filter(Boolean).join(" ").trim() || "Cliente taller";
  const brand = (op.vehicle?.brand || "").trim();
  const model = (op.vehicle?.model || "").trim();
  const year =
    op.vehicle?.year != null && Number.isFinite(Number(op.vehicle.year))
      ? Math.max(1900, Math.min(2100, Math.floor(Number(op.vehicle.year))))
      : null;
  const odometer =
    op.vehicle?.odometer_km != null && Number.isFinite(Number(op.vehicle.odometer_km))
      ? Math.max(0, Math.floor(Number(op.vehicle.odometer_km)))
      : null;

  const intake = readIntakeExtras(op.checklist_json);
  let customerReported = "";
  let bodyMarksExterior = "";
  try {
    const raw = op.checklist_json
      ? (JSON.parse(op.checklist_json) as {
          motivo?: string;
          body_marks?: Array<{ view?: string; kind?: string }>;
        })
      : null;
    customerReported = typeof raw?.motivo === "string" ? raw.motivo.trim() : "";
    // Preferir resumen del croquis si hay marcas estructuradas.
    if (Array.isArray(raw?.body_marks) && raw.body_marks.length) {
      const viewLabel: Record<string, string> = {
        front: "Frente",
        top: "Superior",
        rear: "Atrás",
        left: "Izquierda",
        right: "Derecha",
      };
      const counts = new Map<string, number>();
      for (const m of raw.body_marks) {
        const view = viewLabel[String(m.view || "")] || String(m.view || "—");
        counts.set(view, (counts.get(view) || 0) + 1);
      }
      bodyMarksExterior = Array.from(counts.entries())
        .map(([view, n]) => `${view}: ${n} marca${n === 1 ? "" : "s"}`)
        .join(" · ");
    }
  } catch {
    customerReported = "";
  }

  let vehicle = await findVehicleByPlate(plate);
  let customerId = vehicle?.customer_id ?? null;
  if (customerId == null && document) {
    const byDoc = await findCustomerByDocument(document);
    if (byDoc) customerId = byDoc.id;
  }
  if (customerId == null) {
    customerId = await createCustomer({
      name,
      phone: phone || undefined,
      document: document || undefined,
      credit_limit: 0,
    });
  }

  if (!vehicle) {
    const vehicleId = await createVehicle({
      customer_id: customerId,
      plate: plateRaw.toUpperCase(),
      brand: brand || null,
      model: model || null,
      year,
      odometer_km: odometer,
    });
    vehicle = await getVehicle(vehicleId);
  } else {
    await updateVehicle(vehicle.id, {
      customer_id: customerId,
      plate: vehicle.plate,
      brand: brand || vehicle.brand || null,
      model: model || vehicle.model || null,
      year: year ?? vehicle.year ?? null,
      kind: vehicle.kind ?? null,
      odometer_km: odometer ?? vehicle.odometer_km ?? null,
      notes: vehicle.notes ?? null,
    });
    vehicle = await getVehicle(vehicle.id);
  }

  if (!vehicle) throw new Error("No se pudo guardar el vehículo.");

  const built = buildItemsFromInspectionChecklist(
    op.checklist_json,
    customerReported || null,
    null,
  );
  const extraObs = [
    intake.obs_tren,
    intake.obs_fluidos,
    intake.obs_tablero,
    intake.damages,
    intake.obs_general,
  ]
    .map((s) => s?.trim())
    .filter(Boolean) as string[];
  // Solo guardar observaciones manuales cortas; el checklist estructurado ya queda en checklist_json y en el QR.
  const humanNotes = extraObs.join("\n") || null;

  const exterior =
    [bodyMarksExterior || intake.exterior, intake.damages].filter(Boolean).join(" · ") || null;

  const inspectionId = await createInspection({
    vehicle_id: vehicle.id,
    customer_id: customerId,
    odometer_km: odometer,
    fuel_level: (() => {
      const resolved = resolveFuelState({
        fuel_pct: intake.fuel_pct,
        fuel_level: intake.fuel_level,
        fuel_gauge: intake.fuel_gauge,
      });
      return resolved.level || null;
    })(),
    exterior_condition: exterior,
    interior_condition: intake.interior?.trim() || null,
    belongings: intake.belongings?.trim() || null,
    customer_reported: built.title,
    notes: humanNotes,
    received_by: op.received_by?.trim() || "App celular",
    service_order_id: null,
    checklist_json: op.checklist_json?.trim() || null,
  });

  built.workMeta.inspection_id = inspectionId;
  const notesWithInspection = composeWorkMetaNotes(humanNotes, built.workMeta);

  const orderId = await createServiceOrder({
    customer_id: customerId,
    vehicle_id: vehicle.id,
    odometer_km: odometer,
    title: built.title,
    subject_notes: null,
    discount_pct: 0,
    notes: notesWithInspection,
    items: built.items,
  });

  await linkInspectionToServiceOrder(inspectionId, orderId);
}
