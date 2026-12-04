/** Órdenes / peritaje desde la app del celular (rubro taller). */

type Env = { DB: D1Database };

function nowIso() {
  return new Date().toISOString();
}

function text(value: unknown, max: number) {
  return String(value ?? "")
    .trim()
    .slice(0, max);
}

function num(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function err(message: string, status = 400) {
  return json({ ok: false, error: message, message }, status);
}

export async function ensureTallerSchema(env: Env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS phone_workshop_ops (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      payload TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      error TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    )`,
  ).run();
  await env.DB.prepare(
    `CREATE INDEX IF NOT EXISTS idx_phone_workshop_ops_open
     ON phone_workshop_ops (tenant_id, status)`,
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS workshop_snapshot (
      tenant_id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
  ).run();
}

export async function applyWorkshopSnapshot(
  env: Env,
  tenantId: string,
  workshop: unknown,
) {
  if (!workshop || typeof workshop !== "object") return;
  await env.DB.prepare(
    `INSERT INTO workshop_snapshot (tenant_id, payload, updated_at)
     VALUES (?1, ?2, ?3)
     ON CONFLICT(tenant_id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at`,
  )
    .bind(tenantId, JSON.stringify(workshop), nowIso())
    .run();
}

export async function pendingWorkshopOps(env: Env, tenantId: string) {
  const rows = await env.DB.prepare(
    `SELECT id, payload FROM phone_workshop_ops
     WHERE tenant_id=?1 AND status='pending' ORDER BY created_at LIMIT 20`,
  )
    .bind(tenantId)
    .all<{ id: string; payload: string }>();
  const ops = [];
  for (const row of rows.results ?? []) {
    try {
      ops.push(JSON.parse(row.payload));
    } catch {
      /* ignore */
    }
  }
  return ops;
}

export async function ackWorkshopOps(
  env: Env,
  tenantId: string,
  results: { id?: string; ok?: boolean; error?: string }[] | undefined,
) {
  for (const result of results ?? []) {
    const id = text(result.id, 64);
    if (!id) continue;
    if (result.ok) {
      await env.DB.prepare(
        "UPDATE phone_workshop_ops SET status='done', error='' WHERE tenant_id=?1 AND id=?2",
      )
        .bind(tenantId, id)
        .run();
    } else {
      await env.DB.prepare(
        `UPDATE phone_workshop_ops SET status='error', error=?1
         WHERE tenant_id=?2 AND id=?3 AND status='pending'`,
      )
        .bind(text(result.error, 180) || "No se pudo guardar el ingreso.", tenantId, id)
        .run();
    }
  }
}

async function readSnapshot(env: Env, tenantId: string) {
  const empty = {
    board: [] as Record<string, unknown>[],
    history: [] as Record<string, unknown>[],
    clients: [] as Record<string, unknown>[],
  };
  const row = await env.DB.prepare(
    "SELECT payload FROM workshop_snapshot WHERE tenant_id=?1",
  )
    .bind(tenantId)
    .first<{ payload: string }>();
  if (!row?.payload) return empty;
  try {
    const data = JSON.parse(row.payload) as {
      board?: Record<string, unknown>[];
      history?: Record<string, unknown>[];
      clients?: Record<string, unknown>[];
    };
    return {
      board: Array.isArray(data.board) ? data.board : [],
      history: Array.isArray(data.history) ? data.history : [],
      clients: Array.isArray(data.clients) ? data.clients : [],
    };
  } catch {
    return empty;
  }
}

function normalizePlate(plate: string) {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function normalizeDocument(value: string) {
  return String(value || "").replace(/\D/g, "");
}

function mapSnapshotVehicle(raw: Record<string, unknown>) {
  return {
    vehicle_id: raw.vehicle_id ?? raw.id ?? null,
    plate: String(raw.plate || ""),
    brand: String(raw.brand || ""),
    model: String(raw.model || ""),
    year: raw.year == null || raw.year === "" ? null : Number(raw.year),
    odometer_km:
      raw.odometer_km == null || raw.odometer_km === "" ? null : Number(raw.odometer_km),
    notes: raw.notes ? String(raw.notes) : null,
  };
}

function documentMatches(stored: unknown, digits: string) {
  const left = normalizeDocument(String(stored || ""));
  return left.length >= 7 && left === digits;
}

export async function handleTallerTablero(_request: Request, env: Env, tenantId: string) {
  const snap = await readSnapshot(env, tenantId);
  const pending = await env.DB.prepare(
    `SELECT payload, created_at, status, error FROM phone_workshop_ops
     WHERE tenant_id=?1 AND status IN ('pending', 'error')
     ORDER BY created_at DESC LIMIT 40`,
  )
    .bind(tenantId)
    .all<{ payload: string; created_at: string; status: string; error: string }>();
  const optimistic: Record<string, unknown>[] = [];
  for (const row of pending.results ?? []) {
    try {
      const op = JSON.parse(row.payload) as {
        id?: string;
        vehicle?: { plate?: string; brand?: string; model?: string };
        customer?: { first_name?: string; last_name?: string };
        checklist_json?: string;
        received_by?: string;
        created_at?: string;
      };
      let motivo = "Ingreso pendiente de la PC";
      try {
        const checklist = op.checklist_json ? JSON.parse(op.checklist_json) : null;
        if (checklist?.motivo) motivo = String(checklist.motivo);
      } catch {
        /* ignore */
      }
      const createdAt = row.created_at || op.created_at || "";
      const isError = row.status === "error";
      optimistic.push({
        id: op.id || "",
        order_number: "—",
        title: motivo,
        status: isError ? "sync_error" : "pending_sync",
        status_label: isError ? "Error al sincronizar" : "Esperando PC",
        plate: op.vehicle?.plate || "",
        brand: op.vehicle?.brand || "",
        model: op.vehicle?.model || "",
        customer_name: [op.customer?.first_name, op.customer?.last_name].filter(Boolean).join(" "),
        service_date: createdAt ? String(createdAt).slice(0, 10) : null,
        created_at: createdAt,
        assignee: text(op.received_by, 80) || "",
        next_action: isError
          ? text(row.error, 120) || "Revisá WalQo en la PC y reintentá"
          : "Dejá WalQo abierto en la PC",
        pending: true,
        sync_error: isError ? text(row.error, 180) : "",
      });
    } catch {
      /* ignore */
    }
  }
  return json({
    ok: true,
    board: [...optimistic, ...snap.board],
    total: optimistic.length + snap.board.length,
    pending_count: optimistic.filter((r) => r.status === "pending_sync").length,
  });
}

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Esperando revisión",
  in_progress: "En reparación",
  waiting_parts: "Espera repuestos",
  ready: "Listo para entrega",
  delivered: "Entregada",
  cancelled: "Cancelada",
};

function mapHistorialOrder(raw: Record<string, unknown>) {
  const status = String(raw.status || "");
  return {
    id: raw.id ?? null,
    order_number: String(raw.order_number || ""),
    title: String(raw.title || ""),
    status,
    status_label: String(raw.status_label || ORDER_STATUS_LABEL[status] || status || "—"),
    total: typeof raw.total === "number" ? raw.total : Number(raw.total) || 0,
    created_at: String(raw.created_at || ""),
    updated_at: raw.updated_at != null ? String(raw.updated_at) : null,
    odometer_km: raw.odometer_km == null || raw.odometer_km === "" ? null : Number(raw.odometer_km),
    service_date: raw.service_date ? String(raw.service_date) : null,
    subject_notes: raw.subject_notes ? String(raw.subject_notes) : null,
    notes: raw.notes ? String(raw.notes) : null,
  };
}

function mapHistorialInspection(raw: Record<string, unknown>) {
  return {
    id: raw.id ?? null,
    inspection_number: String(raw.inspection_number || ""),
    odometer_km: raw.odometer_km == null || raw.odometer_km === "" ? null : Number(raw.odometer_km),
    customer_reported: raw.customer_reported ? String(raw.customer_reported) : null,
    created_at: String(raw.created_at || ""),
    checklist_json: raw.checklist_json ?? null,
    service_order_id: raw.service_order_id == null ? null : Number(raw.service_order_id),
    order_number: raw.order_number ? String(raw.order_number) : null,
    notes: raw.notes ? String(raw.notes) : null,
    fuel_level: raw.fuel_level ? String(raw.fuel_level) : null,
    exterior_condition: raw.exterior_condition ? String(raw.exterior_condition) : null,
    interior_condition: raw.interior_condition ? String(raw.interior_condition) : null,
    received_by: raw.received_by ? String(raw.received_by) : null,
  };
}

export async function handleTallerHistorial(request: Request, env: Env, tenantId: string) {
  const url = new URL(request.url);
  const plate = normalizePlate(url.searchParams.get("patente") || "");
  if (plate.length < 5) return err("Ingresá una patente.");
  const snap = await readSnapshot(env, tenantId);
  const match = snap.history.find((row) => normalizePlate(String(row.plate || "")) === plate) as
    | Record<string, unknown>
    | undefined;
  if (!match) {
    return json({
      ok: true,
      found: false,
      plate,
      message: "No hay historial para esa patente en la compu todavía.",
      vehicle: null,
      customer: null,
      inspections: [],
      orders: [],
      repairs: [],
    });
  }
  const ordersRaw = Array.isArray(match.orders) ? (match.orders as Record<string, unknown>[]) : [];
  const inspectionsRaw = Array.isArray(match.inspections)
    ? (match.inspections as Record<string, unknown>[])
    : [];
  const orders = ordersRaw.map(mapHistorialOrder);
  const inspections = inspectionsRaw.map(mapHistorialInspection);
  const repairs = orders.filter((o) => o.status === "delivered");
  const customerName = String(match.customer_name || "");
  const customerPhone = match.customer_phone ? String(match.customer_phone) : null;
  const customerDocument = match.customer_document ? String(match.customer_document) : null;
  const vehiclePayload = {
    vehicle_id: match.vehicle_id ?? null,
    plate: String(match.plate || plate),
    brand: String(match.brand || ""),
    model: String(match.model || ""),
    year: match.year == null || match.year === "" ? null : Number(match.year),
    notes: match.notes ? String(match.notes) : null,
    odometer_km: match.odometer_km == null || match.odometer_km === "" ? null : Number(match.odometer_km),
    customer_id: match.customer_id == null ? null : Number(match.customer_id),
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_document: customerDocument,
    orders,
    inspections,
  };
  return json({
    ok: true,
    found: true,
    plate,
    vehicle: vehiclePayload,
    customer: {
      id: vehiclePayload.customer_id,
      name: customerName,
      phone: customerPhone,
      document: customerDocument,
    },
    inspections,
    orders,
    repairs,
  });
}

export async function handleTallerCliente(request: Request, env: Env, tenantId: string) {
  const url = new URL(request.url);
  const dni = normalizeDocument(url.searchParams.get("dni") || "");
  if (dni.length < 7) return err("Ingresá un DNI válido.");
  const snap = await readSnapshot(env, tenantId);

  let client = snap.clients.find((row) => documentMatches(row.document, dni)) as
    | Record<string, unknown>
    | undefined;

  if (!client) {
    const histMatch = snap.history.find((row) =>
      documentMatches(row.customer_document, dni),
    ) as Record<string, unknown> | undefined;
    if (histMatch) {
      const sameOwner = snap.history.filter(
        (row) =>
          histMatch.customer_id != null &&
          row.customer_id != null &&
          Number(row.customer_id) === Number(histMatch.customer_id),
      ) as Record<string, unknown>[];
      const vehiclesFromHist =
        sameOwner.length > 0
          ? sameOwner
          : snap.history.filter((row) => documentMatches(row.customer_document, dni));
      client = {
        id: histMatch.customer_id ?? null,
        name: String(histMatch.customer_name || ""),
        phone: histMatch.customer_phone ? String(histMatch.customer_phone) : null,
        document: histMatch.customer_document
          ? String(histMatch.customer_document)
          : dni,
        vehicles: vehiclesFromHist.map((row) => mapSnapshotVehicle(row)),
      };
    }
  }

  if (!client) {
    return json({
      ok: true,
      found: false,
      dni,
      message: "No hay cliente con ese DNI en la PC todavía.",
      customer: null,
      vehicles: [],
    });
  }

  const vehiclesRaw = Array.isArray(client.vehicles)
    ? (client.vehicles as Record<string, unknown>[])
    : [];
  const vehicles = vehiclesRaw.map((row) => mapSnapshotVehicle(row)).filter((v) => v.plate);
  const phone = client.phone ? String(client.phone) : null;
  const document = client.document ? String(client.document) : dni;
  return json({
    ok: true,
    found: true,
    dni,
    customer: {
      id: client.id == null || client.id === "" ? null : Number(client.id),
      name: String(client.name || ""),
      phone,
      document,
    },
    vehicles,
  });
}

export async function handleTallerIngreso(request: Request, env: Env, tenantId: string) {
  const body = (await request.json().catch(() => ({}))) as {
    customer?: { first_name?: string; last_name?: string; phone?: string; document?: string };
    vehicle?: {
      plate?: string;
      brand?: string;
      model?: string;
      year?: number | null;
      odometer_km?: number | null;
    };
    checklist?: unknown;
    received_by?: string;
  };
  const plate = normalizePlate(body.vehicle?.plate || "");
  if (plate.length < 5) return err("Indicá la patente del vehículo.");
  const first = text(body.customer?.first_name, 80);
  const last = text(body.customer?.last_name, 80);
  if (!first && !last) return err("Indicá el nombre del cliente.");
  const documentRaw = text(body.customer?.document, 32);
  const document = normalizeDocument(documentRaw) || documentRaw;

  const checklistJson = body.checklist != null ? JSON.stringify(body.checklist) : null;
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "")
      : `w${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
  const yearRaw = body.vehicle?.year;
  const year =
    yearRaw == null || yearRaw === ("" as unknown)
      ? null
      : Math.max(1900, Math.min(2100, Math.floor(num(yearRaw))));

  const payload = {
    id,
    kind: "ingreso",
    customer: {
      first_name: first,
      last_name: last,
      phone: text(body.customer?.phone, 40),
      document,
    },
    vehicle: {
      plate: text(body.vehicle?.plate, 20).toUpperCase(),
      brand: text(body.vehicle?.brand, 60),
      model: text(body.vehicle?.model, 60),
      year,
      odometer_km:
        body.vehicle?.odometer_km == null || body.vehicle.odometer_km === ("" as unknown)
          ? null
          : Math.max(0, Math.floor(num(body.vehicle.odometer_km))),
    },
    checklist_json: checklistJson,
    received_by: text(body.received_by, 80) || "App celular",
    created_at: nowIso(),
  };

  await env.DB.prepare(
    `INSERT INTO phone_workshop_ops (id, tenant_id, payload, status, error, created_at)
     VALUES (?1, ?2, ?3, 'pending', '', ?4)`,
  )
    .bind(id, tenantId, JSON.stringify(payload), nowIso())
    .run();

  return json({ ok: true, id, status: "pending" });
}
