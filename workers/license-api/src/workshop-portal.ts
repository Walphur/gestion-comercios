import type { PortalEnv } from "./portal";
import { portalCorsOrigin, portalOptions, verifyLicenseDeviceToken } from "./portal";
import { modalityGate } from "./modality";
import { clientIp as resolveClientIp, timingSafeEqual } from "./security";

const MAX_WORKSHOP_PUSH_BYTES = 600_000;
const MAX_ORDERS_PER_VEHICLE = 60;
const MAX_INSPECTIONS_PER_VEHICLE = 25;
const MAX_ITEMS_PER_ORDER = 40;
const LOOKUP_RATE = 30;
const LOOKUP_WINDOW_MS = 60_000;

const lookupBuckets = new Map<string, { count: number; resetAt: number }>();

const ALLOWED_PCT_KEYS = new Set([
  "amortiguadores_del",
  "amortiguadores_tras",
  "discos_freno",
  "pastillas_freno",
  "discos_freno_tras",
  "pastillas_freno_tras",
]);

const ALLOWED_TEXT_KEYS = new Set([
  "resortes",
  "ruleman_del",
  "ruleman_tras",
  "fuelle_direccion",
  "aceite_motor",
  "aceite_transmision",
  "aceite_direccion",
  "abs",
  "llantas",
  "neumaticos",
]);

const ALLOWED_TOGGLE_KEYS = new Set(["presion_aceite", "luces_ext", "check_engine"]);

const ALLOWED_OBS_KEYS = new Set(["tren", "fluidos", "tablero", "general"]);

const ALLOWED_TIRE_POS = new Set(["fl", "fr", "rl", "rr", "spare"]);

function json(data: unknown, status = 200, origin?: string | null): Response {
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": portalCorsOrigin(origin) || "*",
    "access-control-allow-headers": "content-type, authorization",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "cache-control": "no-store",
  };
  return new Response(JSON.stringify(data), { status, headers });
}

function err(message: string, code: string, status = 400, origin?: string | null): Response {
  return json({ ok: false, error: code, message }, status, origin);
}

function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const cur = lookupBuckets.get(key);
  if (!cur || now >= cur.resetAt) {
    lookupBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (cur.count >= limit) return false;
  cur.count += 1;
  return true;
}

function normalizePlate(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function normalizeShareCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function slugify(raw: string): string {
  const base = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "taller";
}

function fromWalqoWeb(req: Request, env: PortalEnv): boolean {
  const secret = env.WEB_SERVICE_SECRET?.trim();
  const header = req.headers.get("x-walqo-web-secret") || "";
  return Boolean(secret) && timingSafeEqual(header, secret!);
}

/** Días durante los cuales el historial público muestra precios del trabajo. */
export const PORTAL_PRICE_VISIBLE_DAYS = 30;

export interface WorkshopPortalOrderItem {
  name: string;
  qty: number;
  is_labor: boolean;
  assignee?: string | null;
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

export interface WorkshopPortalPayload {
  business_name?: string;
  workshop_slug?: string;
  logo_data_url?: string;
  vehicles: WorkshopPortalVehicle[];
  pushed_at?: string;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendiente",
  in_progress: "En reparación",
  waiting_parts: "Espera repuestos",
  ready: "Listo para retirar",
  delivered: "Entregado",
  cancelled: "Cancelada",
};

function sanitizeText(raw: unknown, max: number): string | null {
  if (typeof raw !== "string") return null;
  const t = raw.trim();
  return t ? t.slice(0, max) : null;
}

function sanitizeLogoDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const s = raw.trim();
  if (!s.startsWith("data:image/")) return undefined;
  if (s.length > 140_000) return undefined;
  return s;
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

function portalOrderPricesVisible(date: string | null | undefined, now = Date.now()): boolean {
  const ms = parsePortalDateMs(date);
  if (ms === null) return false;
  return now - ms <= PORTAL_PRICE_VISIBLE_DAYS * 24 * 60 * 60 * 1000;
}

function sanitizeMoney(raw: unknown): number | undefined {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) return undefined;
  return Math.round(raw * 100) / 100;
}

function sanitizeItems(
  itemsRaw: unknown,
  max: number,
  includePrices: boolean,
): WorkshopPortalOrderItem[] {
  if (!Array.isArray(itemsRaw)) return [];
  const items: WorkshopPortalOrderItem[] = [];
  for (const it of itemsRaw.slice(0, max)) {
    if (!it || typeof it !== "object") continue;
    const ir = it as Record<string, unknown>;
    const name = typeof ir.name === "string" ? ir.name.trim().slice(0, 160) : "";
    if (!name) continue;
    const assignee = sanitizeText(ir.assignee, 80);
    const unitPrice = includePrices ? sanitizeMoney(ir.unit_price) : undefined;
    const lineTotal = includePrices ? sanitizeMoney(ir.line_total) : undefined;
    items.push({
      name,
      qty: typeof ir.qty === "number" && Number.isFinite(ir.qty) ? ir.qty : 1,
      is_labor: ir.is_labor === true || ir.is_labor === 1,
      ...(assignee ? { assignee } : {}),
      ...(unitPrice !== undefined ? { unit_price: unitPrice } : {}),
      ...(lineTotal !== undefined ? { line_total: lineTotal } : {}),
    });
  }
  return items;
}

function sanitizeChecklist(raw: unknown): WorkshopPortalChecklist | null {
  if (!raw || typeof raw !== "object") return null;
  const src = raw as Record<string, unknown>;
  const out: WorkshopPortalChecklist = {};
  let hasAny = false;

  if (src.pct && typeof src.pct === "object") {
    const pct: Record<string, number> = {};
    for (const [k, v] of Object.entries(src.pct as Record<string, unknown>)) {
      if (!ALLOWED_PCT_KEYS.has(k)) continue;
      const num =
        typeof v === "number"
          ? v
          : typeof v === "string" && v.trim()
            ? Number(v)
            : NaN;
      if (Number.isFinite(num)) {
        pct[k] = Math.max(0, Math.min(100, Math.round(num)));
      }
    }
    if (Object.keys(pct).length > 0) {
      out.pct = pct;
      hasAny = true;
    }
  }

  if (src.bad && typeof src.bad === "object") {
    const bad: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(src.bad as Record<string, unknown>)) {
      if (!ALLOWED_PCT_KEYS.has(k) && !ALLOWED_TEXT_KEYS.has(k)) continue;
      if (v === true) bad[k] = true;
    }
    if (Object.keys(bad).length > 0) {
      out.bad = bad;
      hasAny = true;
    }
  }

  if (src.text && typeof src.text === "object") {
    const text: Record<string, string> = {};
    for (const [k, v] of Object.entries(src.text as Record<string, unknown>)) {
      if (!ALLOWED_TEXT_KEYS.has(k)) continue;
      const clean = sanitizeText(v, 160);
      if (clean) text[k] = clean;
    }
    if (Object.keys(text).length > 0) {
      out.text = text;
      hasAny = true;
    }
  }

  if (src.toggles && typeof src.toggles === "object") {
    const toggles: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(src.toggles as Record<string, unknown>)) {
      if (!ALLOWED_TOGGLE_KEYS.has(k)) continue;
      if (typeof v === "boolean") toggles[k] = v;
    }
    if (Object.keys(toggles).length > 0) {
      out.toggles = toggles;
      hasAny = true;
    }
  }

  if (Array.isArray(src.components)) {
    const components = src.components
      .map((c) => sanitizeText(c, 80))
      .filter((c): c is string => Boolean(c))
      .slice(0, 40);
    if (components.length > 0) {
      out.components = components;
      hasAny = true;
    }
  }

  if (Array.isArray(src.findings)) {
    const findings = src.findings
      .map((f) => sanitizeText(f, 180))
      .filter((f): f is string => Boolean(f))
      .slice(0, 40);
    if (findings.length > 0) {
      out.findings = findings;
      hasAny = true;
    }
  }

  if (Array.isArray(src.tires)) {
    const tires: WorkshopPortalTireEntry[] = [];
    for (const item of src.tires.slice(0, 6)) {
      if (!item || typeof item !== "object") continue;
      const t = item as Record<string, unknown>;
      const pos = typeof t.pos === "string" && ALLOWED_TIRE_POS.has(t.pos) ? t.pos : null;
      const label = sanitizeText(t.label, 24);
      if (!pos || !label) continue;
      const pctRaw =
        typeof t.pct === "number"
          ? t.pct
          : typeof t.pct === "string" && t.pct.trim()
            ? Number(t.pct)
            : NaN;
      const pct = Number.isFinite(pctRaw)
        ? Math.max(0, Math.min(100, Math.round(pctRaw)))
        : 100;
      const faults = Array.isArray(t.faults)
        ? t.faults
            .map((f) => sanitizeText(f, 40))
            .filter((f): f is string => Boolean(f))
            .slice(0, 8)
        : [];
      const note = sanitizeText(t.note, 120);
      tires.push({
        pos,
        label,
        pct,
        ...(faults.length ? { faults } : {}),
        ...(note ? { note } : {}),
      });
    }
    if (tires.length > 0) {
      out.tires = tires;
      hasAny = true;
    }
  }

  const motivo = sanitizeText(src.motivo, 240);
  if (motivo) {
    out.motivo = motivo;
    hasAny = true;
  }

  if (typeof src.fuel_pct === "number" && Number.isFinite(src.fuel_pct)) {
    out.fuel_pct = Math.max(0, Math.min(100, Math.round(src.fuel_pct)));
    hasAny = true;
  }

  if (src.obs_public && typeof src.obs_public === "object") {
    const obs: Record<string, string> = {};
    for (const [k, v] of Object.entries(src.obs_public as Record<string, unknown>)) {
      if (!ALLOWED_OBS_KEYS.has(k)) continue;
      const clean = sanitizeText(v, 400);
      if (clean) obs[k] = clean;
    }
    if (Object.keys(obs).length > 0) {
      out.obs_public = obs;
      hasAny = true;
    }
  }

  if (Array.isArray(src.body_marks)) {
    const ALLOWED_VIEWS = new Set(["front", "rear", "top", "left", "right"]);
    const ALLOWED_KINDS = new Set(["rayon", "golpe", "abolladura", "faltante", "rotura", "otro"]);
    const marks: WorkshopPortalBodyMark[] = [];
    for (const item of src.body_marks.slice(0, 40)) {
      if (!item || typeof item !== "object") continue;
      const m = item as Record<string, unknown>;
      const view = typeof m.view === "string" && ALLOWED_VIEWS.has(m.view) ? (m.view as WorkshopPortalBodyMark["view"]) : null;
      const kind = typeof m.kind === "string" && ALLOWED_KINDS.has(m.kind) ? (m.kind as WorkshopPortalBodyMark["kind"]) : null;
      if (!view || !kind) continue;
      const x = typeof m.x === "number" && Number.isFinite(m.x) ? Math.max(0, Math.min(1, Math.round(m.x * 1000) / 1000)) : null;
      const y = typeof m.y === "number" && Number.isFinite(m.y) ? Math.max(0, Math.min(1, Math.round(m.y * 1000) / 1000)) : null;
      if (x === null || y === null) continue;
      const note = sanitizeText(m.note, 120);
      marks.push({ view, x, y, kind, ...(note ? { note } : {}) });
    }
    if (marks.length > 0) {
      out.body_marks = marks;
      hasAny = true;
    }
  }

  if (src.inventory && typeof src.inventory === "object") {
    const inv = src.inventory as Record<string, unknown>;
    const items = Array.isArray(inv.items)
      ? inv.items.map((s) => sanitizeText(s, 60)).filter((s): s is string => Boolean(s)).slice(0, 30)
      : [];
    const missing = Array.isArray(inv.missing)
      ? inv.missing.map((s) => sanitizeText(s, 60)).filter((s): s is string => Boolean(s)).slice(0, 30)
      : [];
    const notes = sanitizeText(inv.notes, 240);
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

function sanitizeWorkshopPayload(raw: unknown): WorkshopPortalPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const vehiclesRaw = Array.isArray(o.vehicles) ? o.vehicles : [];
  const vehicles: WorkshopPortalVehicle[] = [];

  for (const v of vehiclesRaw.slice(0, 5000)) {
    if (!v || typeof v !== "object") continue;
    const row = v as Record<string, unknown>;
    const plate = typeof row.plate === "string" ? row.plate.trim().slice(0, 16) : "";
    const plateNorm =
      typeof row.plate_norm === "string"
        ? normalizePlate(row.plate_norm)
        : normalizePlate(plate);
    const shareCode =
      typeof row.share_code === "string" ? normalizeShareCode(row.share_code) : "";
    if (!plateNorm || shareCode.length < 6 || shareCode.length > 16) continue;

    const ordersRaw = Array.isArray(row.orders) ? row.orders : [];
    const orders: WorkshopPortalOrder[] = [];
    for (const ord of ordersRaw.slice(0, MAX_ORDERS_PER_VEHICLE)) {
      if (!ord || typeof ord !== "object") continue;
      const or = ord as Record<string, unknown>;
      const status = typeof or.status === "string" ? or.status : "pending";
      if (status === "cancelled") continue;
      const performedBy = sanitizeText(or.performed_by, 140);
      const date = typeof or.date === "string" ? or.date.slice(0, 40) : "";
      const includePrices = portalOrderPricesVisible(date);
      const total = includePrices ? sanitizeMoney(or.total) : undefined;
      orders.push({
        order_number:
          typeof or.order_number === "string" ? or.order_number.slice(0, 32) : "—",
        date,
        title: typeof or.title === "string" ? or.title.slice(0, 200) : "Trabajo",
        status,
        odometer_km:
          typeof or.odometer_km === "number" && Number.isFinite(or.odometer_km)
            ? or.odometer_km
            : null,
        ...(performedBy ? { performed_by: performedBy } : {}),
        ...(total !== undefined ? { total } : {}),
        items: sanitizeItems(or.items, MAX_ITEMS_PER_ORDER, includePrices),
      });
    }
    orders.sort((a, b) => (a.date < b.date ? 1 : -1));

    const inspectionsRaw = Array.isArray(row.inspections) ? row.inspections : [];
    const inspections: WorkshopPortalInspection[] = [];
    for (const ins of inspectionsRaw.slice(0, MAX_INSPECTIONS_PER_VEHICLE)) {
      if (!ins || typeof ins !== "object") continue;
      const ir = ins as Record<string, unknown>;
      const number =
        typeof ir.inspection_number === "string" ? ir.inspection_number.slice(0, 32) : "";
      if (!number) continue;
      const checklist = sanitizeChecklist(ir.checklist);
      inspections.push({
        inspection_number: number,
        date: typeof ir.date === "string" ? ir.date.slice(0, 40) : "",
        order_number: sanitizeText(ir.order_number, 32),
        odometer_km:
          typeof ir.odometer_km === "number" && Number.isFinite(ir.odometer_km)
            ? ir.odometer_km
            : null,
        fuel_level: sanitizeText(ir.fuel_level, 120),
        exterior_condition: sanitizeText(ir.exterior_condition, 600),
        interior_condition: sanitizeText(ir.interior_condition, 600),
        customer_reported: sanitizeText(ir.customer_reported, 600),
        notes: sanitizeText(ir.notes, 600),
        received_by: sanitizeText(ir.received_by, 120),
        ...(checklist ? { checklist } : {}),
      });
    }
    inspections.sort((a, b) => (a.date < b.date ? 1 : -1));

    if (orders.length === 0 && inspections.length === 0) continue;

    vehicles.push({
      plate: plate || plateNorm,
      plate_norm: plateNorm,
      share_code: shareCode,
      brand: typeof row.brand === "string" ? row.brand.slice(0, 64) : null,
      model: typeof row.model === "string" ? row.model.slice(0, 64) : null,
      year:
        typeof row.year === "number" && Number.isFinite(row.year)
          ? Math.floor(row.year)
          : null,
      orders: orders.slice(0, MAX_ORDERS_PER_VEHICLE),
      inspections: inspections.slice(0, MAX_INSPECTIONS_PER_VEHICLE),
    });
  }

  const slug =
    typeof o.workshop_slug === "string" ? slugify(o.workshop_slug) : "taller";

  return {
    business_name:
      typeof o.business_name === "string" ? o.business_name.slice(0, 120) : undefined,
    workshop_slug: slug,
    logo_data_url: sanitizeLogoDataUrl(o.logo_data_url),
    vehicles,
    pushed_at: typeof o.pushed_at === "string" ? o.pushed_at.slice(0, 40) : undefined,
  };
}

async function assertLicenseModality(
  env: PortalEnv,
  licenseId: string,
  surface: "desktop" | "web",
  origin: string | null,
): Promise<Response | null> {
  let modalityRow: {
    modality?: string | null;
    billing_type?: string | null;
    plan?: string | null;
  } | null;
  try {
    modalityRow = await env.DB.prepare(
      `SELECT modality, billing_type, plan FROM licenses WHERE id = ?1`,
    )
      .bind(licenseId)
      .first();
  } catch {
    modalityRow = await env.DB.prepare(`SELECT billing_type, plan FROM licenses WHERE id = ?1`)
      .bind(licenseId)
      .first();
  }
  let rubro: string | null = null;
  try {
    const account = await env.DB.prepare(
      `SELECT rubro FROM accounts WHERE license_id = ?1 ORDER BY verified DESC, created_at ASC LIMIT 1`,
    )
      .bind(licenseId)
      .first<{ rubro: string | null }>();
    rubro = account?.rubro ?? null;
  } catch {
    rubro = null;
  }
  const blocked = modalityGate(modalityRow ?? {}, surface, rubro);
  if (blocked) return err(blocked.message, "wrong_modality", 403, origin);
  return null;
}

async function resolvePushLicense(
  env: PortalEnv,
  body: {
    token?: string | null;
    license_key?: string | null;
    machine_id?: string;
  },
  origin: string | null,
  web = false,
): Promise<{ licenseId: string } | Response> {
  if (web) {
    const key =
      typeof body.license_key === "string" ? body.license_key.trim().toUpperCase() : "";
    if (!key) {
      return err("Falta la licencia de la cuenta WalQo Web.", "bad_request", 400, origin);
    }
    const license = await env.DB.prepare(
      "SELECT id, revoked FROM licenses WHERE license_key = ?1",
    )
      .bind(key)
      .first<{ id: string; revoked: number }>();
    if (!license) return err("Licencia incorrecta", "invalid_key", 404, origin);
    if (license.revoked) return err("Licencia revocada", "revoked", 403, origin);
    const modalityErr = await assertLicenseModality(env, license.id, "web", origin);
    if (modalityErr) return modalityErr;
    return { licenseId: license.id };
  }

  const machineId = (body.machine_id || "").trim();
  if (machineId.length < 8) {
    return err("Faltan datos de dispositivo", "bad_request", 400, origin);
  }

  let licenseId: string | null = null;
  const deviceToken = typeof body.token === "string" ? body.token.trim() : "";
  if (deviceToken.startsWith("GC1.")) {
    const verified = await verifyLicenseDeviceToken(env, deviceToken);
    if (!verified) {
      return err("Token de licencia inválido o vencido", "invalid_token", 401, origin);
    }
    if (verified.machine_id !== machineId) {
      return err("El token no corresponde a esta PC", "machine_mismatch", 403, origin);
    }
    const license = await env.DB.prepare("SELECT id, revoked FROM licenses WHERE id = ?1")
      .bind(verified.lid)
      .first<{ id: string; revoked: number }>();
    if (!license) return err("Licencia incorrecta", "invalid_key", 404, origin);
    if (license.revoked) return err("Licencia revocada", "revoked", 403, origin);
    licenseId = license.id;
  } else {
    const key =
      typeof body.license_key === "string" ? body.license_key.trim().toUpperCase() : "";
    if (!key) {
      return err("Falta licencia activa en esta PC.", "bad_request", 400, origin);
    }
    const license = await env.DB.prepare(
      "SELECT id, revoked FROM licenses WHERE license_key = ?1",
    )
      .bind(key)
      .first<{ id: string; revoked: number }>();
    if (!license) return err("Licencia incorrecta", "invalid_key", 404, origin);
    if (license.revoked) return err("Licencia revocada", "revoked", 403, origin);
    licenseId = license.id;
  }

  const modalityErr = await assertLicenseModality(env, licenseId, "desktop", origin);
  if (modalityErr) return modalityErr;

  const activation = await env.DB.prepare(
    "SELECT id FROM activations WHERE license_id = ?1 AND machine_id = ?2",
  )
    .bind(licenseId, machineId)
    .first<{ id: string }>();
  if (!activation) {
    return err("Esta PC no está activada con esa licencia.", "not_activated", 403, origin);
  }

  return { licenseId };
}

export function workshopPortalOptions(req: Request): Response {
  return portalOptions(req);
}

export async function handleWorkshopPortalPush(req: Request, env: PortalEnv): Promise<Response> {
  const origin = req.headers.get("origin");
  const web = fromWalqoWeb(req, env);
  const ip = resolveClientIp(req, env);
  if (!rateLimit(`workshop-push:${ip}`, 40, 60_000)) {
    return err("Demasiadas subidas. Esperá un momento.", "rate_limited", 429, origin);
  }

  const text = await req.text();
  if (text.length > MAX_WORKSHOP_PUSH_BYTES) {
    return err("Payload demasiado grande", "too_large", 413, origin);
  }

  let body: {
    token?: string | null;
    license_key?: string | null;
    machine_id?: string;
    snapshot?: unknown;
  };
  try {
    body = JSON.parse(text);
  } catch {
    return err("JSON inválido", "bad_json", 400, origin);
  }

  const resolved = await resolvePushLicense(env, body, origin, web);
  if (resolved instanceof Response) return resolved;

  const snapshot = sanitizeWorkshopPayload(body.snapshot ?? body);
  if (!snapshot) return err("Snapshot inválido", "bad_snapshot", 400, origin);
  if (!snapshot.pushed_at) snapshot.pushed_at = new Date().toISOString();

  const slug = snapshot.workshop_slug || "taller";
  const updatedAt = new Date().toISOString();
  const payloadJson = JSON.stringify(snapshot);

  await env.DB.prepare(
    `INSERT INTO workshop_portal_snapshots (license_id, workshop_slug, payload, business_name, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(license_id) DO UPDATE SET
       workshop_slug = excluded.workshop_slug,
       payload = excluded.payload,
       business_name = excluded.business_name,
       updated_at = excluded.updated_at`,
  )
    .bind(
      resolved.licenseId,
      slug,
      payloadJson,
      snapshot.business_name ?? null,
      updatedAt,
    )
    .run();

  return json({ ok: true, workshop_slug: slug, updated_at: updatedAt }, 200, origin);
}

export async function handleWorkshopPortalInfo(req: Request, env: PortalEnv): Promise<Response> {
  const origin = req.headers.get("origin");
  const url = new URL(req.url);
  const rawSlug = (url.searchParams.get("slug") || url.searchParams.get("t") || "").trim();
  const slug = rawSlug ? slugify(rawSlug) : "";
  if (!slug) return err("Falta el código del taller", "bad_request", 400, origin);

  const row = await env.DB.prepare(
    `SELECT business_name, updated_at, payload FROM workshop_portal_snapshots WHERE workshop_slug = ?1`,
  )
    .bind(slug)
    .first<{ business_name: string | null; updated_at: string; payload: string }>();

  if (!row) {
    return err("Taller no encontrado o sin datos publicados aún.", "not_found", 404, origin);
  }

  let logoDataUrl: string | undefined;
  try {
    const payload = JSON.parse(row.payload) as WorkshopPortalPayload;
    logoDataUrl = sanitizeLogoDataUrl(payload.logo_data_url);
  } catch {
    /* sin logo */
  }

  return json(
    {
      ok: true,
      business_name: row.business_name || "Taller",
      updated_at: row.updated_at,
      logo_data_url: logoDataUrl,
    },
    200,
    origin,
  );
}

const GENERIC_NOT_FOUND_MESSAGE =
  "No encontramos un historial con esa patente y código. Revisá los datos e intentá de nuevo.";

export async function handleWorkshopPortalLookup(req: Request, env: PortalEnv): Promise<Response> {
  const origin = req.headers.get("origin");
  const ip = resolveClientIp(req, env);
  if (!rateLimit(`workshop-lookup:${ip}`, LOOKUP_RATE, LOOKUP_WINDOW_MS)) {
    return err("Demasiados intentos. Esperá un minuto.", "rate_limited", 429, origin);
  }

  const url = new URL(req.url);
  const rawSlug = (url.searchParams.get("slug") || url.searchParams.get("t") || "").trim();
  const slug = rawSlug ? slugify(rawSlug) : "";
  const rawPlate = (
    url.searchParams.get("p") ||
    url.searchParams.get("patente") ||
    url.searchParams.get("plate") ||
    ""
  ).trim();
  const rawCode = (
    url.searchParams.get("k") ||
    url.searchParams.get("codigo") ||
    url.searchParams.get("code") ||
    ""
  ).trim();

  if (!slug) return err("Falta el código del taller", "bad_request", 400, origin);

  const plateNorm = normalizePlate(rawPlate);
  const codeNorm = normalizeShareCode(rawCode);
  if (!plateNorm || !codeNorm) {
    return err("Ingresá la patente y el código de acceso.", "bad_request", 400, origin);
  }

  const row = await env.DB.prepare(
    `SELECT payload, business_name, updated_at FROM workshop_portal_snapshots WHERE workshop_slug = ?1`,
  )
    .bind(slug)
    .first<{ payload: string; business_name: string | null; updated_at: string }>();

  if (!row) {
    // Error genérico: no revela detalles del taller ni de patentes.
    return json(
      {
        ok: true,
        found: false,
        message: GENERIC_NOT_FOUND_MESSAGE,
        vehicles: [],
      },
      200,
      origin,
    );
  }

  let payload: WorkshopPortalPayload;
  try {
    payload = JSON.parse(row.payload) as WorkshopPortalPayload;
  } catch {
    return err("Datos del taller corruptos", "server_error", 500, origin);
  }

  const matches: WorkshopPortalVehicle[] = [];
  let compared = false;

  for (const v of payload.vehicles || []) {
    if (v.plate_norm !== plateNorm) continue;
    const storedCode =
      typeof v.share_code === "string" ? normalizeShareCode(v.share_code) : "";
    if (!storedCode) continue;
    compared = true;
    if (timingSafeEqual(storedCode, codeNorm)) {
      matches.push(v);
    }
  }

  // Comparación dummy para evitar diferencia de tiempo cuando la patente no existe.
  if (!compared) {
    timingSafeEqual(codeNorm, "00000000");
  }

  if (matches.length === 0) {
    return json(
      {
        ok: true,
        found: false,
        message: GENERIC_NOT_FOUND_MESSAGE,
        business_name: row.business_name || payload.business_name || "Taller",
        logo_data_url: sanitizeLogoDataUrl(payload.logo_data_url),
        updated_at: row.updated_at,
        vehicles: [],
      },
      200,
      origin,
    );
  }

  const vehicles = matches.map((v) => ({
    plate: v.plate,
    brand: v.brand ?? null,
    model: v.model ?? null,
    year: v.year ?? null,
    orders: (v.orders || []).map((o) => {
      const includePrices = portalOrderPricesVisible(o.date);
      return {
        order_number: o.order_number,
        date: o.date,
        title: o.title,
        status: o.status,
        status_label: STATUS_LABELS[o.status] || o.status,
        odometer_km: o.odometer_km ?? null,
        ...(o.performed_by ? { performed_by: o.performed_by } : {}),
        ...(includePrices && typeof o.total === "number" ? { total: o.total } : {}),
        items: (o.items || []).map((it) => ({
          name: it.name,
          qty: it.qty,
          is_labor: Boolean(it.is_labor),
          ...(it.assignee ? { assignee: it.assignee } : {}),
          ...(includePrices && typeof it.unit_price === "number"
            ? { unit_price: it.unit_price }
            : {}),
          ...(includePrices && typeof it.line_total === "number"
            ? { line_total: it.line_total }
            : {}),
        })),
      };
    }),
    inspections: (v.inspections || []).map((ins) => ({
      inspection_number: ins.inspection_number,
      date: ins.date,
      order_number: ins.order_number ?? null,
      odometer_km: ins.odometer_km ?? null,
      fuel_level: ins.fuel_level ?? null,
      exterior_condition: ins.exterior_condition ?? null,
      interior_condition: ins.interior_condition ?? null,
      customer_reported: ins.customer_reported ?? null,
      notes: ins.notes ?? null,
      received_by: ins.received_by ?? null,
      ...(ins.checklist ? { checklist: sanitizeChecklist(ins.checklist) } : {}),
    })),
  }));

  return json(
    {
      ok: true,
      found: true,
      business_name: row.business_name || payload.business_name || "Taller",
      logo_data_url: sanitizeLogoDataUrl(payload.logo_data_url),
      updated_at: row.updated_at,
      vehicles,
    },
    200,
    origin,
  );
}

export { slugify as workshopSlugify };
