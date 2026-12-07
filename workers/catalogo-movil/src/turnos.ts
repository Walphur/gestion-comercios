import type { Env } from "./index";

const OPEN_MIN = 9 * 60;
const CLOSE_MIN = 19 * 60;
const DURATION_MIN = 60;
const STEP_MIN = 30;
const HORIZON_DAYS = 21;
const BOOKABLE = new Set(["estetica", "clinica", "taller"]);
const SERVICE_UNITS = new Set(["servicio", "practica", "sesion"]);

const STATUSES = ["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"] as const;
type BookingStatus = (typeof STATUSES)[number];

const OCCUPIES = new Set<BookingStatus>(["scheduled", "confirmed", "in_progress", "completed"]);

type Shift = { openMin: number; closeMin: number; open: string; close: string };

type DayHoursRaw = { open?: unknown; close?: unknown; open2?: unknown; close2?: unknown };

type Hours = {
  days: number[];
  shifts: Shift[];
  byDay: Record<number, Shift[]>;
  open: string;
  close: string;
  source: "local" | "default";
};

type Agenda = {
  rubro?: string;
  hours?: {
    days?: number[];
    open?: string;
    close?: string;
    open2?: string;
    close2?: string;
    byDay?: Record<string, DayHoursRaw>;
  };
  resources?: { id?: number; name?: string; active?: number }[];
  services?: {
    sync_id?: string;
    name?: string;
    price?: number;
    duration_min?: number;
    resource_ids?: number[];
  }[];
  blocks?: {
    local_id?: number;
    resource_id?: number | null;
    resource_name?: string;
    starts_at?: string;
    ends_at?: string;
    status?: string;
    title?: string;
    customer_name?: string;
    customer_phone?: string;
    web_id?: string;
  }[];
  known?: { web_id?: string; local_id?: number; status?: string; known_seq?: number }[];
};

type Span = {
  id: string;
  resource_id: number | null;
  resource_name: string;
  starts_at: string;
  ends_at: string;
  status: string;
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "no-store",
    },
  });
}

function err(error: string, status = 400) {
  return json({ ok: false, error }, status);
}

function text(value: unknown, max = 180) {
  return String(value ?? "").trim().slice(0, max);
}

function num(value: unknown, fallback = 0) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function foldUnit(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function isStatus(value: string): value is BookingStatus {
  return (STATUSES as readonly string[]).includes(value);
}

function occupies(status: string) {
  return isStatus(status) && OCCUPIES.has(status);
}

function stampNow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "00";
  const date = `${get("year")}-${get("month")}-${get("day")}`;
  return { date, stamp: `${date} ${get("hour")}:${get("minute")}:${get("second")}` };
}

function addDays(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function addMinutes(starts: string, minutes: number) {
  const [date, time] = starts.split(" ");
  const [h, m] = (time || "00:00:00").split(":").map(Number);
  const total = (h || 0) * 60 + (m || 0) + minutes;
  return `${date} ${pad(Math.floor(total / 60))}:${pad(total % 60)}:00`;
}

function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart < bEnd && bStart < aEnd;
}

function sameResource(
  aId: number | null,
  aName: string,
  bId: number | null,
  bName: string,
) {
  if (aId && bId) return aId === bId;
  const left = aName.trim().toLowerCase();
  const right = bName.trim().toLowerCase();
  return left !== "" && left === right;
}

function bookable(rubro: string) {
  return BOOKABLE.has(rubro);
}

function weekday(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
}

function clockMinutes(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

function clockLabel(mins: number) {
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
}

function defaultHours(): Hours {
  return {
    days: [0, 1, 2, 3, 4, 5, 6],
    shifts: [{ openMin: OPEN_MIN, closeMin: CLOSE_MIN, open: "09:00", close: "19:00" }],
    byDay: {},
    open: "09:00",
    close: "19:00",
    source: "default",
  };
}

function shiftFrom(openRaw: unknown, closeRaw: unknown): Shift | null {
  const openMin = clockMinutes(String(openRaw ?? ""));
  const closeMin = clockMinutes(String(closeRaw ?? ""));
  if (openMin == null || closeMin == null || closeMin - openMin < DURATION_MIN) return null;
  return { openMin, closeMin, open: clockLabel(openMin), close: clockLabel(closeMin) };
}

function shiftsFromDay(raw: DayHoursRaw | undefined): Shift[] | null {
  if (!raw) return null;
  const first = shiftFrom(raw.open, raw.close);
  if (!first) return null;
  const shifts = [first];
  const second = shiftFrom(raw.open2, raw.close2);
  if (second && second.openMin >= first.closeMin) shifts.push(second);
  return shifts;
}

function parseHours(raw: string | null | undefined): Hours {
  if (!raw) return defaultHours();
  try {
    const data = JSON.parse(raw) as {
      days?: unknown;
      open?: unknown;
      close?: unknown;
      open2?: unknown;
      close2?: unknown;
      byDay?: Record<string, DayHoursRaw>;
    };
    const days = Array.isArray(data.days)
      ? [...new Set(data.days.map((day) => Number(day)).filter((day) => day >= 0 && day <= 6))]
      : [];
    const first = shiftFrom(data.open, data.close);
    if (!days.length || !first) return defaultHours();
    const shifts = [first];
    const second = shiftFrom(data.open2, data.close2);
    if (second && second.openMin >= first.closeMin) shifts.push(second);
    const byDay: Record<number, Shift[]> = {};
    if (data.byDay && typeof data.byDay === "object") {
      for (const [key, value] of Object.entries(data.byDay)) {
        const day = Number(key);
        if (day < 0 || day > 6) continue;
        const dayShifts = shiftsFromDay(value);
        if (dayShifts) byDay[day] = dayShifts;
      }
    }
    return { days, shifts, byDay, open: first.open, close: first.close, source: "local" };
  } catch {
    return defaultHours();
  }
}

function hoursPayload(raw: Agenda["hours"] | undefined) {
  if (!raw) return "";
  const parsed = parseHours(JSON.stringify(raw));
  if (parsed.source !== "local") return "";
  const body: {
    days: number[];
    open: string;
    close: string;
    open2?: string;
    close2?: string;
    byDay?: Record<string, { open: string; close: string; open2?: string; close2?: string }>;
  } = {
    days: parsed.days,
    open: parsed.shifts[0].open,
    close: parsed.shifts[0].close,
  };
  if (parsed.shifts[1]) {
    body.open2 = parsed.shifts[1].open;
    body.close2 = parsed.shifts[1].close;
  }
  const byDay: Record<string, { open: string; close: string; open2?: string; close2?: string }> = {};
  for (const [day, shifts] of Object.entries(parsed.byDay)) {
    if (!shifts.length) continue;
    const item: { open: string; close: string; open2?: string; close2?: string } = {
      open: shifts[0].open,
      close: shifts[0].close,
    };
    if (shifts[1]) {
      item.open2 = shifts[1].open;
      item.close2 = shifts[1].close;
    }
    byDay[day] = item;
  }
  if (Object.keys(byDay).length) body.byDay = byDay;
  return JSON.stringify(body);
}

function shiftsForDate(hours: Hours, date: string) {
  const day = weekday(date);
  return hours.byDay[day] ?? hours.shifts;
}

function serviceTiming(durationMin: number) {
  const mins = Math.round(durationMin);
  if (mins >= 5 && mins <= 480) return { duration: mins, step: mins };
  return { duration: DURATION_MIN, step: STEP_MIN };
}

function daySlots(date: string, hours: Hours, duration = DURATION_MIN, step = STEP_MIN) {
  const slots: { starts_at: string; ends_at: string }[] = [];
  if (!hours.days.includes(weekday(date))) return slots;
  const size = duration >= 5 ? duration : DURATION_MIN;
  const jump = step >= 5 ? step : STEP_MIN;
  for (const shift of shiftsForDate(hours, date)) {
    for (let mins = shift.openMin; mins + size <= shift.closeMin; mins += jump) {
      const starts_at = `${date} ${pad(Math.floor(mins / 60))}:${pad(mins % 60)}:00`;
      slots.push({ starts_at, ends_at: addMinutes(starts_at, size) });
    }
  }
  return slots;
}

function publicCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let code = "";
  for (const b of bytes) code += alphabet[b % alphabet.length];
  return code;
}

export async function columnExists(env: Env, table: string, column: string) {
  const info = await env.DB.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
  return (info.results ?? []).some((row) => row.name === column);
}

export async function ensureTurnosSchema(env: Env) {
  if (!(await columnExists(env, "tenants", "public_code"))) {
    await env.DB.prepare("ALTER TABLE tenants ADD COLUMN public_code TEXT").run();
  }
  if (!(await columnExists(env, "tenants", "rubro"))) {
    await env.DB.prepare("ALTER TABLE tenants ADD COLUMN rubro TEXT NOT NULL DEFAULT ''").run();
  }
  if (!(await columnExists(env, "tenants", "peritaje_sections"))) {
    await env.DB.prepare("ALTER TABLE tenants ADD COLUMN peritaje_sections TEXT").run();
  }
  if (!(await columnExists(env, "tenants", "booking_hours"))) {
    await env.DB.prepare("ALTER TABLE tenants ADD COLUMN booking_hours TEXT").run();
  }
  if (!(await columnExists(env, "tenants", "public_slug"))) {
    await env.DB.prepare("ALTER TABLE tenants ADD COLUMN public_slug TEXT").run();
  }
  await env.DB.prepare(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_tenants_public_slug ON tenants(public_slug)`,
  ).run();
  await env.DB.prepare(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_tenants_public_code ON tenants(public_code)`,
  ).run();
  if (!(await columnExists(env, "tenants", "owner_key"))) {
    await env.DB.prepare("ALTER TABLE tenants ADD COLUMN owner_key TEXT").run();
  }
  await env.DB.prepare(
    `CREATE INDEX IF NOT EXISTS idx_tenants_owner_key ON tenants(owner_key)`,
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS public_links (
      ref TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS booking_services (
      tenant_id TEXT NOT NULL,
      sync_id TEXT NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 0,
      resource_ids TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (tenant_id, sync_id)
    )`,
  ).run();
  if (!(await columnExists(env, "booking_services", "name"))) {
    await env.DB.prepare("ALTER TABLE booking_services ADD COLUMN name TEXT NOT NULL DEFAULT ''").run();
  }
  if (!(await columnExists(env, "booking_services", "price"))) {
    await env.DB.prepare("ALTER TABLE booking_services ADD COLUMN price REAL").run();
  }
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS booking_resources (
      tenant_id TEXT NOT NULL,
      resource_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (tenant_id, resource_id)
    )`,
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS booking_blocks (
      tenant_id TEXT NOT NULL,
      local_id INTEGER NOT NULL,
      resource_id INTEGER,
      resource_name TEXT NOT NULL DEFAULT '',
      starts_at TEXT NOT NULL,
      ends_at TEXT NOT NULL,
      status TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      customer_name TEXT NOT NULL DEFAULT '',
      customer_phone TEXT NOT NULL DEFAULT '',
      web_id TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (tenant_id, local_id)
    )`,
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS web_bookings (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      resource_id INTEGER,
      resource_name TEXT NOT NULL DEFAULT '',
      service_sync_id TEXT NOT NULL DEFAULT '',
      service_name TEXT NOT NULL,
      service_price REAL NOT NULL DEFAULT 0,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      starts_at TEXT NOT NULL,
      ends_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      status_seq INTEGER NOT NULL DEFAULT 1,
      origin TEXT NOT NULL DEFAULT 'web',
      local_id INTEGER,
      acked_seq INTEGER NOT NULL DEFAULT 0,
      details_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
  ).run();
  await env.DB.prepare(
    `CREATE INDEX IF NOT EXISTS idx_web_bookings_tenant ON web_bookings (tenant_id, starts_at)`,
  ).run();
  if (!(await columnExists(env, "web_bookings", "details_json"))) {
    await env.DB.prepare("ALTER TABLE web_bookings ADD COLUMN details_json TEXT").run();
  }
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS booking_status_ops (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      local_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      acked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
  ).run();
  await env.DB.prepare(
    `CREATE INDEX IF NOT EXISTS idx_booking_status_ops ON booking_status_ops (tenant_id, acked)`,
  ).run();
}

const RESERVED_SLUGS = new Set([
  "turnos", "carta", "app", "taller", "legal", "tools", "marketing", "oauth", "assets", "branding",
  "guias", "precios", "celular", "funciones", "recursos", "walqo", "admin", "descargas", "plantillas",
  "como-funciona", "gestion-de-stock", "sistema-punto-de-venta", "software-para-comercios",
  "software-gestion-comercial", "software-para-kioscos", "software-para-almacenes",
]);

const SLUG_TAKEN = "Ese nombre de enlace ya lo usa otro comercio. Elegí otro.";
/** A sibling tenant synced within this window is another PC of the same business, not an abandoned link. */
const SIBLING_ACTIVE_MS = 10 * 60 * 1000;

type SlugResult = { slug: string; taken: string };

function slugRef(slug: string) {
  return "s:" + slug.toLowerCase();
}

function codeRef(code: string) {
  return "c:" + code.toUpperCase();
}

export function cleanOwnerKey(value: unknown) {
  const key = text(value, 80).toLowerCase();
  return /^[0-9a-f]{32,64}$/.test(key) ? key : "";
}

export async function rememberOwnerKey(env: Env, tenantId: string, ownerKey: string) {
  if (!ownerKey) return;
  await env.DB.prepare(
    "UPDATE tenants SET owner_key = ?1 WHERE id = ?2 AND COALESCE(owner_key, '') <> ?1",
  )
    .bind(ownerKey, tenantId)
    .run();
}

async function ownerOf(env: Env, tenantId: string) {
  const row = await env.DB.prepare("SELECT COALESCE(owner_key, '') AS owner_key FROM tenants WHERE id = ?1")
    .bind(tenantId)
    .first<{ owner_key: string }>();
  return row?.owner_key || "";
}

/** Same tenant, or another tenant of the same business (same owner key). */
async function sameBusiness(env: Env, tenantId: string, ownerKey: string, otherId: string) {
  if (otherId === tenantId) return true;
  if (!ownerKey) return false;
  return (await ownerOf(env, otherId)) === ownerKey;
}

async function slugHolder(env: Env, slug: string) {
  const row = await env.DB.prepare(
    "SELECT id FROM tenants WHERE lower(public_slug) = lower(?1) LIMIT 1",
  )
    .bind(slug)
    .first<{ id: string }>();
  if (row) return { id: row.id, alias: false };
  const link = await env.DB.prepare("SELECT tenant_id FROM public_links WHERE ref = ?1")
    .bind(slugRef(slug))
    .first<{ tenant_id: string }>();
  return link ? { id: link.tenant_id, alias: true } : null;
}

async function slugFreeFor(env: Env, tenantId: string, ownerKey: string, slug: string) {
  if (RESERVED_SLUGS.has(slug.toLowerCase())) return false;
  const holder = await slugHolder(env, slug);
  if (!holder) return true;
  return sameBusiness(env, tenantId, ownerKey, holder.id);
}

/** Moves the public slug, code and old links of an abandoned tenant to the tenant now in use. */
async function adoptTenantLinks(env: Env, fromId: string, toId: string) {
  const from = await env.DB.prepare(
    "SELECT public_slug, public_code FROM tenants WHERE id = ?1",
  )
    .bind(fromId)
    .first<{ public_slug: string | null; public_code: string | null }>();
  if (!from) return;
  const ts = new Date().toISOString();
  await env.DB.prepare("UPDATE public_links SET tenant_id = ?1 WHERE tenant_id = ?2")
    .bind(toId, fromId)
    .run();
  if (from.public_code) {
    await env.DB.prepare(
      `INSERT INTO public_links (ref, tenant_id, created_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(ref) DO UPDATE SET tenant_id = excluded.tenant_id`,
    )
      .bind(codeRef(from.public_code), toId, ts)
      .run();
  }
  await env.DB.prepare("UPDATE tenants SET public_slug = NULL, public_code = NULL WHERE id = ?1")
    .bind(fromId)
    .run();
  if (from.public_slug) {
    const target = await env.DB.prepare("SELECT public_slug FROM tenants WHERE id = ?1")
      .bind(toId)
      .first<{ public_slug: string | null }>();
    if (target?.public_slug && target.public_slug.toLowerCase() !== from.public_slug.toLowerCase()) {
      await env.DB.prepare(
        `INSERT INTO public_links (ref, tenant_id, created_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(ref) DO UPDATE SET tenant_id = excluded.tenant_id`,
      )
        .bind(slugRef(target.public_slug), toId, ts)
        .run();
    }
    await env.DB.prepare("UPDATE tenants SET public_slug = ?1 WHERE id = ?2")
      .bind(from.public_slug, toId)
      .run();
    await env.DB.prepare("DELETE FROM public_links WHERE ref = ?1")
      .bind(slugRef(from.public_slug))
      .run();
  }
}

function slugFromName(name: string) {
  const words = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  let slug = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join("");
  if (!/^[A-Za-z]/.test(slug)) slug = "Local" + slug;
  slug = slug.slice(0, 24);
  if (slug.length < 3) slug = "Local";
  if (RESERVED_SLUGS.has(slug.toLowerCase())) slug = slug + "Local";
  return slug;
}

/**
 * The slug belongs to the business: a new tenant of the same owner inherits it from an abandoned one.
 * A name already used by another business is never numbered silently; `taken` asks the PC to pick one.
 */
export async function ensurePublicSlug(env: Env, tenantId: string): Promise<SlugResult> {
  const current = await env.DB.prepare(
    "SELECT business_name, public_slug, COALESCE(owner_key, '') AS owner_key FROM tenants WHERE id = ?1",
  )
    .bind(tenantId)
    .first<{ business_name: string | null; public_slug: string | null; owner_key: string }>();
  if (!current) return { slug: "", taken: "" };
  if (current.public_slug) return { slug: current.public_slug, taken: "" };
  if (current.owner_key) {
    const sibling = await env.DB.prepare(
      `SELECT id, public_slug, updated_at FROM tenants
       WHERE owner_key = ?1 AND id <> ?2 AND public_slug IS NOT NULL AND public_slug <> ''
       ORDER BY updated_at DESC LIMIT 1`,
    )
      .bind(current.owner_key, tenantId)
      .first<{ id: string; public_slug: string; updated_at: string }>();
    if (sibling) {
      const lastSeen = Date.parse(sibling.updated_at || "");
      if (Number.isFinite(lastSeen) && Date.now() - lastSeen < SIBLING_ACTIVE_MS) {
        return { slug: sibling.public_slug, taken: "" };
      }
      await adoptTenantLinks(env, sibling.id, tenantId);
      const adopted = await env.DB.prepare("SELECT public_slug FROM tenants WHERE id = ?1")
        .bind(tenantId)
        .first<{ public_slug: string | null }>();
      if (adopted?.public_slug) return { slug: adopted.public_slug, taken: "" };
    }
  }
  const base = slugFromName(current.business_name || "Local");
  if (!(await slugFreeFor(env, tenantId, current.owner_key, base))) {
    return { slug: "", taken: base };
  }
  try {
    await env.DB.prepare("UPDATE tenants SET public_slug = ?1 WHERE id = ?2 AND public_slug IS NULL")
      .bind(base, tenantId)
      .run();
    await env.DB.prepare("DELETE FROM public_links WHERE ref = ?1").bind(slugRef(base)).run();
  } catch {
    return { slug: "", taken: base };
  }
  const saved = await env.DB.prepare("SELECT public_slug FROM tenants WHERE id = ?1")
    .bind(tenantId)
    .first<{ public_slug: string | null }>();
  return saved?.public_slug ? { slug: saved.public_slug, taken: "" } : { slug: "", taken: base };
}

/** The business picks its own link name. The previous one keeps opening the same agenda. */
export async function setPublicSlug(env: Env, tenantId: string, raw: unknown) {
  const slug = text(raw, 40);
  if (!/^[A-Za-z][A-Za-z0-9]{2,29}$/.test(slug)) {
    return {
      ok: false as const,
      error: "Usá de 3 a 30 letras o números, sin espacios ni acentos, empezando con una letra.",
    };
  }
  if (RESERVED_SLUGS.has(slug.toLowerCase())) {
    return { ok: false as const, error: "Ese nombre está reservado. Elegí otro." };
  }
  const current = await env.DB.prepare(
    "SELECT public_slug, COALESCE(owner_key, '') AS owner_key FROM tenants WHERE id = ?1",
  )
    .bind(tenantId)
    .first<{ public_slug: string | null; owner_key: string }>();
  if (!current) return { ok: false as const, error: "La compu no está vinculada." };
  if (current.public_slug === slug) return { ok: true as const, public_slug: slug };
  const holder = await slugHolder(env, slug);
  if (holder && !(await sameBusiness(env, tenantId, current.owner_key, holder.id))) {
    return { ok: false as const, error: SLUG_TAKEN };
  }
  if (holder && !holder.alias && holder.id !== tenantId) {
    await adoptTenantLinks(env, holder.id, tenantId);
  }
  const ts = new Date().toISOString();
  const previous = (
    await env.DB.prepare("SELECT public_slug FROM tenants WHERE id = ?1")
      .bind(tenantId)
      .first<{ public_slug: string | null }>()
  )?.public_slug;
  if (previous && previous.toLowerCase() !== slug.toLowerCase()) {
    await env.DB.prepare(
      `INSERT INTO public_links (ref, tenant_id, created_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(ref) DO UPDATE SET tenant_id = excluded.tenant_id`,
    )
      .bind(slugRef(previous), tenantId, ts)
      .run();
  }
  try {
    await env.DB.prepare("UPDATE tenants SET public_slug = ?1, updated_at = ?2 WHERE id = ?3")
      .bind(slug, ts, tenantId)
      .run();
  } catch {
    return { ok: false as const, error: SLUG_TAKEN };
  }
  await env.DB.prepare("DELETE FROM public_links WHERE ref = ?1").bind(slugRef(slug)).run();
  return { ok: true as const, public_slug: slug };
}

type PublicTenant = { id: string; business_name: string; rubro: string };

async function publicTenantById(env: Env, id: string) {
  return env.DB.prepare(
    "SELECT id, business_name, COALESCE(rubro, '') AS rubro FROM tenants WHERE id = ?1",
  )
    .bind(id)
    .first<PublicTenant>();
}

async function tenantByLink(env: Env, ref: string) {
  const link = await env.DB.prepare("SELECT tenant_id FROM public_links WHERE ref = ?1")
    .bind(ref)
    .first<{ tenant_id: string }>();
  return link ? publicTenantById(env, link.tenant_id) : null;
}

async function tenantByPublicCode(env: Env, code: string) {
  const raw = text(code, 32);
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length >= 6) {
    const byCode = await env.DB.prepare(
      "SELECT id, business_name, COALESCE(rubro, '') AS rubro FROM tenants WHERE public_code = ?1",
    )
      .bind(clean)
      .first<PublicTenant>();
    if (byCode) return byCode;
  }
  const slug = raw.replace(/[^A-Za-z0-9]/g, "");
  if (slug.length < 3) return null;
  const bySlug = await env.DB.prepare(
    "SELECT id, business_name, COALESCE(rubro, '') AS rubro FROM tenants WHERE lower(public_slug) = lower(?1)",
  )
    .bind(slug)
    .first<PublicTenant>();
  if (bySlug) return bySlug;
  const bySlugLink = await tenantByLink(env, slugRef(slug));
  if (bySlugLink) return bySlugLink;
  return clean.length >= 6 ? tenantByLink(env, codeRef(clean)) : null;
}

export async function ensurePublicCode(env: Env, tenantId: string, rubro: string) {
  if (!bookable(rubro)) return "";
  const current = await env.DB.prepare("SELECT public_code FROM tenants WHERE id = ?1")
    .bind(tenantId)
    .first<{ public_code: string | null }>();
  if (current?.public_code) return current.public_code;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = publicCode();
    try {
      await env.DB.prepare(
        `UPDATE tenants SET public_code = ?1, updated_at = ?2
         WHERE id = ?3 AND (public_code IS NULL OR public_code = '')`,
      )
        .bind(code, new Date().toISOString(), tenantId)
        .run();
    } catch {
      continue;
    }
    const saved = await env.DB.prepare("SELECT public_code FROM tenants WHERE id = ?1")
      .bind(tenantId)
      .first<{ public_code: string | null }>();
    if (saved?.public_code) return saved.public_code;
  }
  return "";
}

async function spansFor(env: Env, tenantId: string, from: string, to: string) {
  const bookings = await env.DB.prepare(
    `SELECT id, resource_id, resource_name, starts_at, ends_at, status
     FROM web_bookings
     WHERE tenant_id = ?1 AND starts_at < ?2 AND ends_at > ?3`,
  )
    .bind(tenantId, to, from)
    .all<Span>();
  const blocks = await env.DB.prepare(
    `SELECT web_id AS id, resource_id, resource_name, starts_at, ends_at, status
     FROM booking_blocks
     WHERE tenant_id = ?1 AND starts_at < ?2 AND ends_at > ?3`,
  )
    .bind(tenantId, to, from)
    .all<Span>();
  const webIds = new Set((bookings.results ?? []).map((row) => row.id));
  const spans = [...(bookings.results ?? [])];
  for (const block of blocks.results ?? []) {
    if (block.id && webIds.has(block.id)) continue;
    spans.push(block);
  }
  return spans.filter((span) => occupies(span.status));
}

function taken(
  spans: Span[],
  resourceId: number | null,
  resourceName: string,
  starts: string,
  ends: string,
  ignoreId = "",
) {
  return spans.some(
    (span) =>
      span.id !== ignoreId &&
      sameResource(resourceId, resourceName, span.resource_id, span.resource_name) &&
      rangesOverlap(starts, ends, span.starts_at, span.ends_at),
  );
}

function resourceIdList(raw: string) {
  return raw
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);
}

type ServiceRow = {
  sync_id: string;
  name: string;
  price: number;
  duration_min: number;
  resource_ids: string;
};

/**
 * The agenda lists the bookable services with name and price on every sync, so the web does not
 * wait for the product upload. Older PCs only send the id: those rows need the uploaded product.
 */
async function servicesFor(env: Env, tenantId: string) {
  const listed = await env.DB.prepare(
    `SELECT b.sync_id,
            COALESCE(NULLIF(b.name, ''), p.name) AS name,
            COALESCE(b.price, p.price, 0) AS price,
            b.duration_min, b.resource_ids
     FROM booking_services b
     LEFT JOIN products p ON p.tenant_id = b.tenant_id AND p.sync_id = b.sync_id
     WHERE b.tenant_id = ?1 AND COALESCE(p.active, 1) = 1`,
  )
    .bind(tenantId)
    .all<ServiceRow & { name: string | null }>();
  const rows = new Map<string, ServiceRow>();
  for (const row of listed.results ?? []) {
    if (row.name) rows.set(row.sync_id, row as ServiceRow);
  }
  const uploaded = await env.DB.prepare(
    `SELECT p.sync_id, p.name, p.price, p.unit,
            COALESCE(b.duration_min, 0) AS duration_min,
            COALESCE(b.resource_ids, '') AS resource_ids
     FROM products p
     LEFT JOIN booking_services b ON b.tenant_id = p.tenant_id AND b.sync_id = p.sync_id
     WHERE p.tenant_id = ?1 AND p.active = 1
     ORDER BY p.name COLLATE NOCASE LIMIT 200`,
  )
    .bind(tenantId)
    .all<ServiceRow & { unit: string }>();
  for (const row of uploaded.results ?? []) {
    if (!rows.has(row.sync_id) && SERVICE_UNITS.has(foldUnit(row.unit))) rows.set(row.sync_id, row);
  }
  return [...rows.values()]
    .sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }))
    .slice(0, 80)
    .map((row) => ({
      sync_id: row.sync_id,
      name: row.name,
      price: Number(row.price) || 0,
      duration_min: Math.round(Number(row.duration_min) || 0),
      resource_ids: resourceIdList(row.resource_ids || ""),
    }));
}

async function resourcesFor(env: Env, tenantId: string) {
  const rows = await env.DB.prepare(
    `SELECT resource_id, name FROM booking_resources
     WHERE tenant_id = ?1 AND active = 1
     ORDER BY name COLLATE NOCASE`,
  )
    .bind(tenantId)
    .all<{ resource_id: number; name: string }>();
  return (rows.results ?? []).map((row) => ({ id: row.resource_id, name: row.name }));
}

async function hoursFor(env: Env, tenantId: string) {
  const row = await env.DB.prepare("SELECT booking_hours FROM tenants WHERE id = ?1")
    .bind(tenantId)
    .first<{ booking_hours: string | null }>();
  return parseHours(row?.booking_hours);
}

export async function handlePublicTurnosGet(url: URL, env: Env) {
  const tenant = await tenantByPublicCode(env, url.searchParams.get("t") || "");
  if (!tenant) return err("Ese enlace no corresponde a un local.", 404);
  if (!bookable(tenant.rubro)) {
    return err("Este local no toma turnos por la web.", 404);
  }
  const now = stampNow();
  const horizon = addDays(now.date, HORIZON_DAYS);
  const requested = text(url.searchParams.get("date"), 10);
  const date = validDate(requested) && requested >= now.date && requested <= horizon ? requested : now.date;
  const resourceParam = text(url.searchParams.get("resource"), 12);
  const anyResource = resourceParam === "any";
  const resourceId = anyResource ? 0 : num(resourceParam, 0);
  const services = await servicesFor(env, tenant.id);
  const service = services.find((item) => item.sync_id === text(url.searchParams.get("service"), 64)) ?? null;
  const timing = serviceTiming(service?.duration_min || 0);
  const resources = await resourcesFor(env, tenant.id);
  const allowed = service && service.resource_ids.length
    ? resources.filter((item) => service.resource_ids.includes(item.id))
    : resources;
  const resource = allowed.find((item) => item.id === resourceId) ?? null;
  const hours = await hoursFor(env, tenant.id);
  const spans = resource || anyResource
    ? await spansFor(env, tenant.id, `${now.date} 00:00:00`, `${addDays(horizon, 1)} 00:00:00`)
    : [];
  const openDates: string[] = [];
  let slots: { starts_at: string; ends_at: string; resource_id?: number }[] = [];
  const owners = anyResource ? [...allowed].sort((a, b) => a.id - b.id) : resource ? [resource] : [];
  if (owners.length) {
    for (let cursor = now.date; cursor <= horizon; cursor = addDays(cursor, 1)) {
      const free = daySlots(cursor, hours, timing.duration, timing.step).flatMap((slot) => {
        if (cursor === now.date && slot.starts_at <= now.stamp) return [];
        const owner = owners.find(
          (item) => !taken(spans, item.id, item.name, slot.starts_at, slot.ends_at),
        );
        if (!owner) return [];
        return [{ ...slot, resource_id: owner.id }];
      });
      if (!free.length) continue;
      openDates.push(cursor);
      if (cursor === date) slots = free;
    }
  }
  return json({
    ok: true,
    business_name: tenant.business_name || "El local",
    rubro: tenant.rubro,
    date,
    today: now.date,
    horizon,
    open: hours.open,
    close: hours.close,
    hours: {
      days: hours.days,
      open: hours.open,
      close: hours.close,
      shifts: hours.shifts.map((shift) => ({ open: shift.open, close: shift.close })),
      byDay: Object.fromEntries(
        Object.entries(hours.byDay).map(([day, shifts]) => [
          day,
          shifts.map((shift) => ({ open: shift.open, close: shift.close })),
        ]),
      ),
      source: hours.source,
    },
    duration_min: timing.duration,
    needs_resource: resources.length > 0,
    services,
    resources,
    open_dates: openDates,
    slots,
  });
}

const VEHICLE_KINDS = new Set(["auto", "camioneta", "suv", "utilitario", "moto", "otro"]);
const GENDERS = new Set(["femenino", "masculino", "otro", "no_responde"]);

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function emailOrEmpty(value: unknown): string | null {
  const email = text(value, 80).trim();
  if (!email) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function documentOrEmpty(value: unknown, required: boolean): string | null {
  const digits = text(value, 20).replace(/\D/g, "");
  if (!digits) return required ? null : "";
  if (digits.length < 7 || digits.length > 11) return null;
  return digits;
}

/** Valida los datos del rubro y descarta lo que ese rubro no usa. */
function readBookingDetails(rubro: string, raw: unknown): { error: string } | { json: string } {
  const body = asRecord(raw);
  const email = emailOrEmpty(body.email);
  if (email == null) return { error: "Revisá el correo." };
  const details: Record<string, unknown> = {};
  if (email) details.email = email;

  if (rubro === "taller") {
    const document = documentOrEmpty(body.document, true);
    if (!document) return { error: "Revisá el DNI." };
    const vehicle = asRecord(body.vehicle);
    const kind = text(vehicle.kind, 20);
    if (!VEHICLE_KINDS.has(kind)) return { error: "Elegí el tipo de vehículo." };
    const brand = text(vehicle.brand, 40);
    const model = text(vehicle.model, 40);
    if (brand.length < 2 || model.length < 1) return { error: "Completá marca y modelo." };
    const year = num(vehicle.year, 0);
    const maxYear = new Date().getFullYear() + 1;
    if (year < 1950 || year > maxYear) return { error: "Revisá el año del vehículo." };
    const plate = text(vehicle.plate, 12).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (plate.length < 5 || plate.length > 10) return { error: "Revisá la patente." };
    const km = num(vehicle.km, -1);
    if (km < 0 || km > 2_000_000) return { error: "Revisá el kilometraje." };
    const reason = text(body.reason, 200);
    details.document = document;
    if (reason) details.reason = reason;
    details.vehicle = {
      kind,
      brand,
      model,
      year,
      plate,
      km,
      notes: text(vehicle.notes, 200),
    };
    return { json: JSON.stringify(details) };
  }

  if (rubro === "clinica") {
    const document = documentOrEmpty(body.document, true);
    if (!document) return { error: "Revisá el DNI." };
    const birth = text(body.birth_date, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) return { error: "Revisá la fecha de nacimiento." };
    const born = new Date(`${birth}T12:00:00`);
    if (Number.isNaN(born.getTime()) || born.getFullYear() < 1900 || born > new Date()) {
      return { error: "Revisá la fecha de nacimiento." };
    }
    const gender = text(body.gender, 20);
    if (gender && !GENDERS.has(gender)) return { error: "Elegí un género de la lista." };
    details.document = document;
    details.birth_date = birth;
    if (gender) details.gender = gender;
    const insurance = text(body.insurance, 80);
    const affiliate = text(body.affiliate, 40);
    if (insurance) details.insurance = insurance;
    if (affiliate) details.affiliate = affiliate;
    return { json: JSON.stringify(details) };
  }

  return { json: JSON.stringify(details) };
}

export async function handlePublicTurnosPost(request: Request, env: Env) {
  const body = (await request.json().catch(() => ({}))) as {
    t?: string;
    service_sync_id?: string;
    resource_id?: number;
    starts_at?: string;
    customer_name?: string;
    customer_phone?: string;
    details?: unknown;
  };
  const tenant = await tenantByPublicCode(env, body.t || "");
  if (!tenant) return err("Ese enlace no corresponde a un local.", 404);
  if (!bookable(tenant.rubro)) return err("Este local no toma turnos por la web.", 404);
  const name = text(body.customer_name, 80);
  const phone = text(body.customer_phone, 40);
  const digits = phone.replace(/\D/g, "");
  if (name.length < 2) return err("Dejá tu nombre.");
  if (digits.length < 8) return err("Dejá un teléfono válido.");
  const details = readBookingDetails(tenant.rubro, body.details);
  if ("error" in details) return err(details.error);
  const serviceId = text(body.service_sync_id, 64);
  const service = (await servicesFor(env, tenant.id)).find((item) => item.sync_id === serviceId);
  if (!service) return err("Elegí un servicio del local.");
  const timing = serviceTiming(service.duration_min);
  const resourceId = num(body.resource_id, 0);
  const resource = (await resourcesFor(env, tenant.id)).find((item) => item.id === resourceId);
  if (!resource) return err("Elegí un profesional.");
  if (service.resource_ids.length && !service.resource_ids.includes(resource.id)) {
    return err("Ese profesional no hace este servicio.");
  }
  const starts = text(body.starts_at, 19);
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(starts)) return err("Elegí un horario.");
  const date = starts.slice(0, 10);
  const now = stampNow();
  if (!validDate(date) || date < now.date || date > addDays(now.date, HORIZON_DAYS)) {
    return err("Ese día no está disponible.");
  }
  const hours = await hoursFor(env, tenant.id);
  const offered = daySlots(date, hours, timing.duration, timing.step).find((slot) => slot.starts_at === starts);
  if (!offered) return err("Ese horario no está en la agenda.");
  if (date === now.date && starts <= now.stamp) return err("Ese horario ya pasó.");
  const spans = await spansFor(env, tenant.id, offered.starts_at, offered.ends_at);
  if (taken(spans, resource.id, resource.name, offered.starts_at, offered.ends_at)) {
    return err("Ese horario ya está tomado. Elegí otro.");
  }
  const id = crypto.randomUUID().replace(/-/g, "");
  const ts = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO web_bookings (
      id, tenant_id, resource_id, resource_name, service_sync_id, service_name, service_price,
      customer_name, customer_phone, starts_at, ends_at, status, status_seq, origin,
      local_id, acked_seq, details_json, created_at, updated_at
    ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,'scheduled',1,'web',NULL,0,?12,?13,?13)`,
  )
    .bind(
      id,
      tenant.id,
      resource.id,
      resource.name,
      service.sync_id,
      service.name,
      service.price,
      name,
      phone,
      offered.starts_at,
      offered.ends_at,
      details.json,
      ts,
    )
    .run();
  const rivals = await env.DB.prepare(
    `SELECT id, created_at, resource_id, resource_name, starts_at, ends_at, status
     FROM web_bookings
     WHERE tenant_id = ?1 AND starts_at < ?2 AND ends_at > ?3`,
  )
    .bind(tenant.id, offered.ends_at, offered.starts_at)
    .all<Span & { created_at: string }>();
  const overlapping = (rivals.results ?? [])
    .filter(
      (span) =>
        occupies(span.status) &&
        sameResource(resource.id, resource.name, span.resource_id, span.resource_name) &&
        rangesOverlap(offered.starts_at, offered.ends_at, span.starts_at, span.ends_at),
    )
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  if (overlapping[0] && overlapping[0].id !== id) {
    await env.DB.prepare("DELETE FROM web_bookings WHERE id = ?1 AND tenant_id = ?2")
      .bind(id, tenant.id)
      .run();
    return err("Ese horario acaba de ocuparse. Elegí otro.");
  }
  return json({
    ok: true,
    id,
    status: "scheduled",
    business_name: tenant.business_name || "El local",
    service_name: service.name,
    service_price: service.price,
    resource_name: resource.name,
    customer_name: name,
    starts_at: offered.starts_at,
    ends_at: offered.ends_at,
  });
}

function bookingPayload(row: {
  id: string;
  local_id: number | null;
  resource_id: number | null;
  resource_name: string;
  service_name: string;
  service_price: number;
  customer_name: string;
  customer_phone: string;
  starts_at: string;
  ends_at: string;
  status: string;
  status_seq: number;
  origin: string;
  details_json?: string | null;
}) {
  let details: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(row.details_json || "{}") as unknown;
    if (parsed && typeof parsed === "object") details = parsed as Record<string, unknown>;
  } catch {
    details = {};
  }
  return {
    id: row.id,
    local_id: row.local_id,
    resource_id: row.resource_id,
    resource_name: row.resource_name,
    service_name: row.service_name,
    service_price: Number(row.service_price) || 0,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    status_seq: row.status_seq,
    origin: row.origin,
    details,
  };
}

async function pendingForDesktop(env: Env, tenantId: string) {
  const bookings = await env.DB.prepare(
    `SELECT id, local_id, resource_id, resource_name, service_name, service_price,
            customer_name, customer_phone, starts_at, ends_at, status, status_seq, origin,
            details_json
     FROM web_bookings
     WHERE tenant_id = ?1 AND status_seq > acked_seq
     ORDER BY created_at LIMIT 40`,
  )
    .bind(tenantId)
    .all<{
      id: string;
      local_id: number | null;
      resource_id: number | null;
      resource_name: string;
      service_name: string;
      service_price: number;
      customer_name: string;
      customer_phone: string;
      starts_at: string;
      ends_at: string;
      status: string;
      status_seq: number;
      origin: string;
      details_json: string | null;
    }>();
  const ops = await env.DB.prepare(
    `SELECT id, local_id, status FROM booking_status_ops
     WHERE tenant_id = ?1 AND acked = 0 ORDER BY created_at LIMIT 40`,
  )
    .bind(tenantId)
    .all<{ id: string; local_id: number; status: string }>();
  return {
    web_bookings: (bookings.results ?? []).map(bookingPayload),
    booking_status_ops: ops.results ?? [],
  };
}

export async function applyAgenda(
  env: Env,
  tenantId: string,
  agenda: Agenda | undefined,
  ownerKey = "",
) {
  await rememberOwnerKey(env, tenantId, ownerKey);
  const rubro = text(agenda?.rubro, 40);
  if (rubro) {
    await env.DB.prepare("UPDATE tenants SET rubro = ?1, updated_at = ?2 WHERE id = ?3")
      .bind(rubro, new Date().toISOString(), tenantId)
      .run();
  }
  const stored = await env.DB.prepare("SELECT COALESCE(rubro, '') AS rubro FROM tenants WHERE id = ?1")
    .bind(tenantId)
    .first<{ rubro: string }>();
  const activeRubro = rubro || stored?.rubro || "";
  if (bookable(activeRubro) && agenda) {
    const hoursJson = hoursPayload(agenda.hours);
    if (hoursJson) {
      await env.DB.prepare("UPDATE tenants SET booking_hours = ?1, updated_at = ?2 WHERE id = ?3")
        .bind(hoursJson, new Date().toISOString(), tenantId)
        .run();
    }
    if (Array.isArray(agenda.services)) {
      await env.DB.prepare("DELETE FROM booking_services WHERE tenant_id = ?1").bind(tenantId).run();
      for (const service of agenda.services.slice(0, 80)) {
        const syncId = text(service.sync_id, 64);
        if (!syncId) continue;
        const ids = Array.isArray(service.resource_ids)
          ? service.resource_ids.map((id) => num(id, 0)).filter((id) => id > 0)
          : [];
        const price = num(service.price, Number.NaN);
        await env.DB.prepare(
          `INSERT INTO booking_services (tenant_id, sync_id, duration_min, resource_ids, name, price)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
        )
          .bind(
            tenantId,
            syncId,
            Math.max(0, Math.round(num(service.duration_min, 0))),
            ids.join(","),
            text(service.name, 180),
            Number.isFinite(price) && price >= 0 ? price : null,
          )
          .run();
      }
    }
    if (Array.isArray(agenda.resources)) {
    await env.DB.prepare("DELETE FROM booking_resources WHERE tenant_id = ?1").bind(tenantId).run();
    for (const resource of agenda.resources.slice(0, 80)) {
      const id = num(resource.id, 0);
      const name = text(resource.name, 80);
      if (!id || !name) continue;
      await env.DB.prepare(
        `INSERT INTO booking_resources (tenant_id, resource_id, name, active)
         VALUES (?1, ?2, ?3, ?4)`,
      )
        .bind(tenantId, id, name, num(resource.active, 1) ? 1 : 0)
        .run();
    }
    }
    const pendingOps = await env.DB.prepare(
      `SELECT local_id, status FROM booking_status_ops
       WHERE tenant_id = ?1 AND acked = 0`,
    )
      .bind(tenantId)
      .all<{ local_id: number; status: string }>();
    const override = new Map<number, string>();
    for (const op of pendingOps.results ?? []) {
      if (isStatus(op.status)) override.set(op.local_id, op.status);
    }
    if (Array.isArray(agenda.blocks)) {
    await env.DB.prepare("DELETE FROM booking_blocks WHERE tenant_id = ?1").bind(tenantId).run();
    for (const block of agenda.blocks.slice(0, 300)) {
      const localId = num(block.local_id, 0);
      const starts = text(block.starts_at, 19);
      const ends = text(block.ends_at, 19);
      const status = override.get(localId) || text(block.status, 20);
      if (!localId || !starts || !ends || !isStatus(status)) continue;
      await env.DB.prepare(
        `INSERT INTO booking_blocks (
          tenant_id, local_id, resource_id, resource_name, starts_at, ends_at, status,
          title, customer_name, customer_phone, web_id
        ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)`,
      )
        .bind(
          tenantId,
          localId,
          num(block.resource_id, 0) || null,
          text(block.resource_name, 80),
          starts,
          ends,
          status,
          text(block.title, 120),
          text(block.customer_name, 80),
          text(block.customer_phone, 40),
          text(block.web_id, 64),
        )
        .run();
    }
    }
    if (Array.isArray(agenda.known)) {
    for (const known of agenda.known.slice(0, 300)) {
      const webId = text(known.web_id, 64);
      if (!webId) continue;
      const row = await env.DB.prepare(
        "SELECT status, status_seq, local_id FROM web_bookings WHERE tenant_id = ?1 AND id = ?2",
      )
        .bind(tenantId, webId)
        .first<{ status: string; status_seq: number; local_id: number | null }>();
      if (!row) continue;
      const localId = num(known.local_id, 0);
      if (localId && !row.local_id) {
        await env.DB.prepare(
          "UPDATE web_bookings SET local_id = ?1 WHERE tenant_id = ?2 AND id = ?3",
        )
          .bind(localId, tenantId, webId)
          .run();
      }
      const next = text(known.status, 20);
      if (num(known.known_seq, -1) === row.status_seq && isStatus(next) && next !== row.status) {
        const seq = row.status_seq + 1;
        await env.DB.prepare(
          `UPDATE web_bookings
           SET status = ?1, status_seq = ?2, acked_seq = ?2, updated_at = ?3
           WHERE tenant_id = ?4 AND id = ?5 AND status_seq = ?6`,
        )
          .bind(next, seq, new Date().toISOString(), tenantId, webId, row.status_seq)
          .run();
      }
    }
    }
  }
  const public_code = await ensurePublicCode(env, tenantId, activeRubro);
  const slug = await ensurePublicSlug(env, tenantId);
  const pending = await pendingForDesktop(env, tenantId);
  return { public_code, public_slug: slug.slug, slug_taken: slug.taken, ...pending };
}

export async function ackTurnos(
  env: Env,
  tenantId: string,
  body: {
    booking_results?: { id?: string; local_id?: number; status_seq?: number; ok?: boolean }[];
    status_op_ids?: string[];
  },
) {
  for (const result of body.booking_results ?? []) {
    const id = text(result.id, 64);
    if (!id || result.ok === false) continue;
    const localId = num(result.local_id, 0);
    const seq = num(result.status_seq, 0);
    if (localId) {
      await env.DB.prepare(
        `UPDATE web_bookings SET local_id = ?1
         WHERE tenant_id = ?2 AND id = ?3 AND local_id IS NULL`,
      )
        .bind(localId, tenantId, id)
        .run();
    }
    if (seq > 0) {
      await env.DB.prepare(
        `UPDATE web_bookings SET acked_seq = status_seq
         WHERE tenant_id = ?1 AND id = ?2 AND status_seq = ?3`,
      )
        .bind(tenantId, id, seq)
        .run();
    }
  }
  for (const raw of body.status_op_ids ?? []) {
    const id = text(raw, 64);
    if (!id) continue;
    await env.DB.prepare(
      "UPDATE booking_status_ops SET acked = 1 WHERE tenant_id = ?1 AND id = ?2",
    )
      .bind(tenantId, id)
      .run();
  }
}

export async function handlePhoneTurnosGet(url: URL, env: Env, tenantId: string) {
  const tenant = await env.DB.prepare("SELECT COALESCE(rubro, '') AS rubro FROM tenants WHERE id = ?1")
    .bind(tenantId)
    .first<{ rubro: string }>();
  if (!bookable(tenant?.rubro || "")) {
    return json({ ok: true, enabled: false, items: [] });
  }
  const now = stampNow();
  const requested = text(url.searchParams.get("date"), 10);
  const date = validDate(requested) ? requested : now.date;
  const from = `${date} 00:00:00`;
  const to = `${date} 23:59:59`;
  const bookings = await env.DB.prepare(
    `SELECT id, local_id, resource_name, service_name, customer_name, customer_phone,
            starts_at, ends_at, status, origin
     FROM web_bookings
     WHERE tenant_id = ?1 AND starts_at >= ?2 AND starts_at <= ?3
     ORDER BY starts_at`,
  )
    .bind(tenantId, from, to)
    .all<{
      id: string;
      local_id: number | null;
      resource_name: string;
      service_name: string;
      customer_name: string;
      customer_phone: string;
      starts_at: string;
      ends_at: string;
      status: string;
      origin: string;
    }>();
  const blocks = await env.DB.prepare(
    `SELECT local_id, resource_name, title, customer_name, customer_phone, starts_at, ends_at, status, web_id
     FROM booking_blocks
     WHERE tenant_id = ?1 AND starts_at >= ?2 AND starts_at <= ?3
     ORDER BY starts_at`,
  )
    .bind(tenantId, from, to)
    .all<{
      local_id: number;
      resource_name: string;
      title: string;
      customer_name: string;
      customer_phone: string;
      starts_at: string;
      ends_at: string;
      status: string;
      web_id: string;
    }>();
  const webIds = new Set((bookings.results ?? []).map((row) => row.id));
  const items = (bookings.results ?? []).map((row) => ({
    id: row.id,
    kind: "web" as "web" | "local",
    origin: row.origin || "web",
    title: row.service_name,
    resource_name: row.resource_name,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
  }));
  for (const block of blocks.results ?? []) {
    if (block.web_id && webIds.has(block.web_id)) continue;
    items.push({
      id: String(block.local_id),
      kind: "local",
      origin: "local",
      title: block.title || "Turno",
      resource_name: block.resource_name,
      customer_name: block.customer_name,
      customer_phone: block.customer_phone,
      starts_at: block.starts_at,
      ends_at: block.ends_at,
      status: block.status,
    });
  }
  items.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return json({ ok: true, enabled: true, date, items });
}

export async function handlePhoneTurnosStatus(request: Request, env: Env, tenantId: string) {
  const tenant = await env.DB.prepare("SELECT COALESCE(rubro, '') AS rubro FROM tenants WHERE id = ?1")
    .bind(tenantId)
    .first<{ rubro: string }>();
  if (!bookable(tenant?.rubro || "")) return err("Los turnos por la web son para estética, clínica y taller.");
  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    kind?: string;
    status?: string;
  };
  const status = text(body.status, 20);
  if (!isStatus(status)) return err("Ese estado no existe.");
  const kind = text(body.kind, 10);
  const id = text(body.id, 64);
  const ts = new Date().toISOString();
  if (kind === "web") {
    const row = await env.DB.prepare(
      "SELECT status, status_seq FROM web_bookings WHERE tenant_id = ?1 AND id = ?2",
    )
      .bind(tenantId, id)
      .first<{ status: string; status_seq: number }>();
    if (!row) return err("Ese turno no está.", 404);
    if (row.status !== status) {
      await env.DB.prepare(
        `UPDATE web_bookings SET status = ?1, status_seq = status_seq + 1, updated_at = ?2
         WHERE tenant_id = ?3 AND id = ?4 AND status_seq = ?5`,
      )
        .bind(status, ts, tenantId, id, row.status_seq)
        .run();
    }
    return json({ ok: true });
  }
  if (kind === "local") {
    const localId = num(id, 0);
    if (!localId) return err("Ese turno no está.", 404);
    const block = await env.DB.prepare(
      "SELECT local_id FROM booking_blocks WHERE tenant_id = ?1 AND local_id = ?2",
    )
      .bind(tenantId, localId)
      .first<{ local_id: number }>();
    if (!block) return err("Ese turno todavía no llegó de la compu.", 404);
    await env.DB.prepare(
      "UPDATE booking_blocks SET status = ?1 WHERE tenant_id = ?2 AND local_id = ?3",
    )
      .bind(status, tenantId, localId)
      .run();
    const web = await env.DB.prepare(
      "SELECT id, status_seq, status FROM web_bookings WHERE tenant_id = ?1 AND local_id = ?2",
    )
      .bind(tenantId, localId)
      .first<{ id: string; status_seq: number; status: string }>();
    if (web) {
      if (web.status !== status) {
        await env.DB.prepare(
          `UPDATE web_bookings SET status = ?1, status_seq = status_seq + 1, updated_at = ?2
           WHERE tenant_id = ?3 AND id = ?4 AND status_seq = ?5`,
        )
          .bind(status, ts, tenantId, web.id, web.status_seq)
          .run();
      }
      return json({ ok: true });
    }
    await env.DB.prepare(
      `INSERT INTO booking_status_ops (id, tenant_id, local_id, status, acked, created_at)
       VALUES (?1, ?2, ?3, ?4, 0, ?5)`,
    )
      .bind(crypto.randomUUID().replace(/-/g, ""), tenantId, localId, status, ts)
      .run();
    return json({ ok: true });
  }
  return err("Ese turno no está.", 404);
}
