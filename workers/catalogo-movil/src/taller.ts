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
  const row = await env.DB.prepare(
    "SELECT payload FROM workshop_snapshot WHERE tenant_id=?1",
  )
    .bind(tenantId)
    .first<{ payload: string }>();
  if (!row?.payload) return { board: [] as Record<string, unknown>[], history: [] as Record<string, unknown>[] };
  try {
    const data = JSON.parse(row.payload) as {
      board?: Record<string, unknown>[];
      history?: Record<string, unknown>[];
    };
    return {
      board: Array.isArray(data.board) ? data.board : [],
      history: Array.isArray(data.history) ? data.history : [],
    };
  } catch {
    return { board: [], history: [] };
  }
}

function normalizePlate(plate: string) {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export async function handleTallerTablero(_request: Request, env: Env, tenantId: string) {
  const snap = await readSnapshot(env, tenantId);
  const pending = await env.DB.prepare(
    `SELECT payload FROM phone_workshop_ops
     WHERE tenant_id=?1 AND status='pending' ORDER BY created_at DESC LIMIT 30`,
  )
    .bind(tenantId)
    .all<{ payload: string }>();
  const optimistic: Record<string, unknown>[] = [];
  for (const row of pending.results ?? []) {
    try {
      const op = JSON.parse(row.payload) as {
        id?: string;
        vehicle?: { plate?: string; brand?: string; model?: string };
        customer?: { first_name?: string; last_name?: string };
        checklist_json?: string;
      };
      let motivo = "Ingreso pendiente de la PC";
      try {
        const checklist = op.checklist_json ? JSON.parse(op.checklist_json) : null;
        if (checklist?.motivo) motivo = String(checklist.motivo);
      } catch {
        /* ignore */
      }
      optimistic.push({
        id: op.id || "",
        order_number: "—",
        title: motivo,
        status: "pending_sync",
        status_label: "Esperando PC",
        plate: op.vehicle?.plate || "",
        brand: op.vehicle?.brand || "",
        model: op.vehicle?.model || "",
        customer_name: [op.customer?.first_name, op.customer?.last_name].filter(Boolean).join(" "),
        pending: true,
      });
    } catch {
      /* ignore */
    }
  }
  return json({
    ok: true,
    board: [...optimistic, ...snap.board],
    total: optimistic.length + snap.board.length,
  });
}

export async function handleTallerHistorial(request: Request, env: Env, tenantId: string) {
  const url = new URL(request.url);
  const plate = normalizePlate(url.searchParams.get("patente") || "");
  if (plate.length < 5) return err("Ingresá una patente.");
  const snap = await readSnapshot(env, tenantId);
  const match = snap.history.find((row) => normalizePlate(String(row.plate || "")) === plate);
  if (!match) {
    return json({
      ok: true,
      found: false,
      plate,
      message: "No hay historial para esa patente en la compu todavía.",
      vehicle: null,
    });
  }
  return json({ ok: true, found: true, plate, vehicle: match });
}

export async function handleTallerIngreso(request: Request, env: Env, tenantId: string) {
  const body = (await request.json().catch(() => ({}))) as {
    customer?: { first_name?: string; last_name?: string; phone?: string };
    vehicle?: { plate?: string; brand?: string; model?: string; odometer_km?: number | null };
    checklist?: unknown;
    received_by?: string;
  };
  const plate = normalizePlate(body.vehicle?.plate || "");
  if (plate.length < 5) return err("Indicá la patente del vehículo.");
  const first = text(body.customer?.first_name, 80);
  const last = text(body.customer?.last_name, 80);
  if (!first && !last) return err("Indicá el nombre del cliente.");

  const checklistJson = body.checklist != null ? JSON.stringify(body.checklist) : null;
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "")
      : `w${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;

  const payload = {
    id,
    kind: "ingreso",
    customer: {
      first_name: first,
      last_name: last,
      phone: text(body.customer?.phone, 40),
    },
    vehicle: {
      plate: text(body.vehicle?.plate, 20).toUpperCase(),
      brand: text(body.vehicle?.brand, 60),
      model: text(body.vehicle?.model, 60),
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
