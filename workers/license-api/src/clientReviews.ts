import { portalCorsOrigin, portalOptions } from "./portal";
import { clientIp as resolveClientIp, timingSafeEqual } from "./security";

type D1Database = {
  prepare(query: string): {
    bind(...args: unknown[]): {
      first<T>(): Promise<T | null>;
      run(): Promise<unknown>;
      all<T>(): Promise<{ results?: T[] }>;
    };
  };
};

type R2Bucket = {
  put(key: string, value: ArrayBuffer | ReadableStream | Blob, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string }; writeHttpMetadata(headers: Headers): void } | null>;
  delete(keys: string | string[]): Promise<void>;
};

export interface ClientReviewsEnv {
  DB: D1Database;
  PUBLIC_PREVIEWS: R2Bucket;
  LICENSE_ADMIN_SECRET?: string;
}

export interface ClientReviewRow {
  id: string;
  business_name: string;
  rubro_id: string | null;
  rubro_label: string | null;
  city: string | null;
  contact_name: string | null;
  rating: number;
  body: string;
  website_url: string | null;
  instagram_url: string | null;
  logo_r2_key: string | null;
  logo_white_r2_key: string | null;
  media_json: string;
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

type MediaItem = { type: "image" | "video"; r2_key: string; alt?: string };

const PREFIX = "client-reviews/";
const MAX_BODY = 4000;
const MAX_BUSINESS = 120;
const MAX_CITY = 80;
const MAX_CONTACT = 80;
const MAX_MEDIA_FILES = 6;
const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const IMAGE_MAX_BYTES = 6 * 1024 * 1024;
const VIDEO_MAX_BYTES = 25 * 1024 * 1024;
const SUBMIT_RATE = 8;
const SUBMIT_WINDOW_MS = 60 * 60 * 1000;

const submitBuckets = new Map<string, { count: number; resetAt: number }>();

const ALLOWED_IMAGE = new Set(["image/jpeg", "image/png", "image/webp", "image/svg+xml"]);
const ALLOWED_VIDEO = new Set(["video/mp4", "video/webm", "video/quicktime"]);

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

function nowIso(): string {
  return new Date().toISOString();
}

function newId(): string {
  return crypto.randomUUID();
}

function rateLimitSubmit(ip: string): boolean {
  const now = Date.now();
  const cur = submitBuckets.get(ip);
  if (!cur || now >= cur.resetAt) {
    submitBuckets.set(ip, { count: 1, resetAt: now + SUBMIT_WINDOW_MS });
    return true;
  }
  if (cur.count >= SUBMIT_RATE) return false;
  cur.count += 1;
  return true;
}

function requireAdmin(req: Request, env: ClientReviewsEnv): Response | null {
  const secret = (env.LICENSE_ADMIN_SECRET ?? "").trim();
  const auth = req.headers.get("authorization") ?? "";
  if (secret.length < 8 || !timingSafeEqual(auth, `Bearer ${secret}`)) {
    return err("No autorizado", "UNAUTHORIZED", 401);
  }
  return null;
}

function mediaUrl(req: Request, r2Key: string): string {
  const base = new URL(req.url);
  base.pathname = `/v1/client-reviews/media/${encodeR2KeyPath(r2Key)}`;
  base.search = "";
  return base.toString();
}

function encodeR2KeyPath(key: string): string {
  return key
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function decodeMediaPath(pathAfterPrefix: string): string | null {
  const trimmed = pathAfterPrefix.replace(/^\/+/, "");
  if (!trimmed.startsWith(PREFIX)) return null;
  try {
    return trimmed
      .split("/")
      .map((seg) => decodeURIComponent(seg))
      .join("/");
  } catch {
    return null;
  }
}

function normalizeWebsite(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v.slice(0, 500);
  if (/^www\./i.test(v)) return `https://${v}`.slice(0, 500);
  if (v.includes(".") && !v.includes(" ")) return `https://${v}`.slice(0, 500);
  return null;
}

function normalizeInstagram(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v.split("?")[0]!.slice(0, 500);
  const handle = v.replace(/^@/, "").replace(/.*instagram\.com\//i, "").replace(/\//g, "").trim();
  if (!handle || !/^[a-zA-Z0-9._]+$/.test(handle)) return null;
  return `https://www.instagram.com/${handle}/`;
}

function parseMediaJson(raw: string | null): MediaItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: MediaItem[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const o = item as Record<string, unknown>;
      const key = typeof o.r2_key === "string" ? o.r2_key : "";
      const type = o.type === "video" ? "video" : o.type === "image" ? "image" : null;
      if (!type || !key.startsWith(PREFIX)) continue;
      out.push({
        type,
        r2_key: key,
        alt: typeof o.alt === "string" ? o.alt.slice(0, 200) : undefined,
      });
    }
    return out;
  } catch {
    return [];
  }
}

function extForMime(mime: string): string {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/svg+xml") return "svg";
  if (mime === "video/mp4") return "mp4";
  if (mime === "video/webm") return "webm";
  if (mime === "video/quicktime") return "mov";
  return "bin";
}

async function readFileLimited(file: File, maxBytes: number): Promise<ArrayBuffer | { error: string }> {
  if (file.size > maxBytes) return { error: `Archivo demasiado grande (máx. ${Math.round(maxBytes / (1024 * 1024))} MB).` };
  const buf = await file.arrayBuffer();
  if (buf.byteLength > maxBytes) return { error: "Archivo demasiado grande." };
  return buf;
}

function publicReviewDto(req: Request, row: ClientReviewRow) {
  const media = parseMediaJson(row.media_json).map((m) => ({
    type: m.type,
    url: mediaUrl(req, m.r2_key),
    alt: m.alt ?? null,
  }));
  return {
    id: row.id,
    business_name: row.business_name,
    rubro_id: row.rubro_id,
    rubro_label: row.rubro_label,
    city: row.city,
    rating: row.rating,
    body: row.body,
    website_url: row.website_url,
    instagram_url: row.instagram_url,
    logo_url: row.logo_r2_key ? mediaUrl(req, row.logo_r2_key) : null,
    logo_original_url: row.logo_r2_key ? mediaUrl(req, row.logo_r2_key) : null,
    logo_white_url: row.logo_white_r2_key ? mediaUrl(req, row.logo_white_r2_key) : null,
    media,
  };
}

function logoOriginalKey(reviewId: string, ext: string): string {
  return `${PREFIX}${reviewId}/logo-original.${ext}`;
}

function logoWhiteKey(reviewId: string): string {
  return `${PREFIX}${reviewId}/logo-white.png`;
}

async function putLogoFile(
  env: ClientReviewsEnv,
  key: string,
  file: File,
  maxBytes: number,
): Promise<{ ok: true } | { error: string }> {
  const mime = (file.type || "").toLowerCase();
  if (!ALLOWED_IMAGE.has(mime)) {
    return { error: "El logo debe ser JPG, PNG, WebP o SVG." };
  }
  const buf = await readFileLimited(file, maxBytes);
  if ("error" in buf) return { error: buf.error };
  await env.PUBLIC_PREVIEWS.put(key, buf, { httpMetadata: { contentType: mime } });
  return { ok: true };
}

export function clientReviewsOptions(req: Request): Response {
  return portalOptions(req);
}

export async function handleClientReviewsPublic(req: Request, env: ClientReviewsEnv): Promise<Response> {
  const origin = req.headers.get("origin");
  let results: ClientReviewRow[] = [];
  try {
    const rows = await env.DB.prepare(
      `SELECT id, business_name, rubro_id, rubro_label, city, contact_name, rating, body,
              website_url, instagram_url, logo_r2_key, logo_white_r2_key, media_json, status, sort_order, created_at, updated_at
       FROM client_reviews
       WHERE status = 'approved'
       ORDER BY sort_order ASC, created_at DESC`,
    ).all<ClientReviewRow>();
    results = rows.results ?? [];
  } catch {
    return json({ ok: true, reviews: [] }, 200, origin);
  }

  const reviews = results.map((row) => publicReviewDto(req, row));
  return json(
    { ok: true, reviews },
    200,
    origin,
  );
}

export async function handleClientReviewsMedia(req: Request, env: ClientReviewsEnv, keyPath: string): Promise<Response> {
  const r2Key = decodeMediaPath(keyPath);
  if (!r2Key || !r2Key.startsWith(PREFIX)) {
    return new Response("No encontrado", { status: 404 });
  }
  const obj = await env.PUBLIC_PREVIEWS.get(r2Key);
  if (!obj) return new Response("No encontrado", { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  if (!headers.get("content-type")) {
    headers.set("content-type", r2Key.endsWith(".mp4") ? "video/mp4" : "application/octet-stream");
  }
  headers.set("cache-control", "public, max-age=86400, stale-while-revalidate=604800");
  headers.set("access-control-allow-origin", "*");
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-security-policy", "default-src 'none'; sandbox");
  return new Response(obj.body, { status: 200, headers });
}

export async function handleClientReviewsSubmit(req: Request, env: ClientReviewsEnv): Promise<Response> {
  const origin = req.headers.get("origin");
  const ip = resolveClientIp(req);
  if (!rateLimitSubmit(ip)) {
    return err("Demasiados envíos. Probá más tarde.", "RATE_LIMITED", 429, origin);
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return err("Formulario inválido.", "BAD_REQUEST", 400, origin);
  }

  const business_name = String(form.get("business_name") ?? "").trim().slice(0, MAX_BUSINESS);
  const rubro_id = String(form.get("rubro_id") ?? "").trim().slice(0, 40) || null;
  const rubro_label = String(form.get("rubro_label") ?? "").trim().slice(0, 80) || null;
  const city = String(form.get("city") ?? "").trim().slice(0, MAX_CITY) || null;
  const contact_name = String(form.get("contact_name") ?? "").trim().slice(0, MAX_CONTACT) || null;
  const bodyText = String(form.get("body") ?? "").trim().slice(0, MAX_BODY);
  const ratingRaw = Number(form.get("rating"));
  const rating = Number.isFinite(ratingRaw) ? Math.round(ratingRaw) : 0;

  const website_url = normalizeWebsite(String(form.get("website_url") ?? ""));
  const instagram_raw = String(form.get("instagram_url") ?? "");
  const instagram_url = normalizeInstagram(instagram_raw);

  if (!business_name) return err("Indicá el nombre de tu comercio.", "VALIDATION", 400, origin);
  if (bodyText.length < 20) return err("La reseña debe tener al menos 20 caracteres.", "VALIDATION", 400, origin);
  if (rating < 1 || rating > 5) return err("Elegí una calificación de 1 a 5 estrellas.", "VALIDATION", 400, origin);
  if (instagram_raw.trim() && !instagram_url) {
    return err("El enlace de Instagram no es válido.", "VALIDATION", 400, origin);
  }

  const reviewId = newId();
  const ts = nowIso();
  let logo_r2_key: string | null = null;
  const mediaItems: MediaItem[] = [];

  const logoFile = form.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    const mime = (logoFile.type || "").toLowerCase();
    if (!ALLOWED_IMAGE.has(mime)) {
      return err("El logo debe ser JPG, PNG, WebP o SVG.", "VALIDATION", 400, origin);
    }
    const buf = await readFileLimited(logoFile, LOGO_MAX_BYTES);
    if ("error" in buf) return err(buf.error, "VALIDATION", 400, origin);
    logo_r2_key = logoOriginalKey(reviewId, extForMime(mime));
    await env.PUBLIC_PREVIEWS.put(logo_r2_key, buf, { httpMetadata: { contentType: mime } });
  }

  const mediaFiles = form.getAll("media").filter((f): f is File => f instanceof File && f.size > 0);
  if (mediaFiles.length > MAX_MEDIA_FILES) {
    return err(`Podés subir hasta ${MAX_MEDIA_FILES} fotos o videos.`, "VALIDATION", 400, origin);
  }

  for (const file of mediaFiles) {
    const mime = (file.type || "").toLowerCase();
    let type: "image" | "video" | null = null;
    let max = IMAGE_MAX_BYTES;
    if (ALLOWED_IMAGE.has(mime)) type = "image";
    else if (ALLOWED_VIDEO.has(mime)) {
      type = "video";
      max = VIDEO_MAX_BYTES;
    } else {
      return err("Solo imágenes (JPG, PNG, WebP) o videos MP4/WebM.", "VALIDATION", 400, origin);
    }
    const buf = await readFileLimited(file, max);
    if ("error" in buf) return err(buf.error, "VALIDATION", 400, origin);
    const mediaId = newId();
    const key = `${PREFIX}${reviewId}/media/${mediaId}.${extForMime(mime)}`;
    await env.PUBLIC_PREVIEWS.put(key, buf, { httpMetadata: { contentType: mime } });
    mediaItems.push({ type, r2_key: key });
  }

  await env.DB.prepare(
    `INSERT INTO client_reviews (
      id, business_name, rubro_id, rubro_label, city, contact_name, rating, body,
      website_url, instagram_url, logo_r2_key, media_json, status, sort_order, created_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'pending', 0, ?13, ?13)`,
  )
    .bind(
      reviewId,
      business_name,
      rubro_id,
      rubro_label,
      city,
      contact_name,
      rating,
      bodyText,
      website_url,
      instagram_url,
      logo_r2_key,
      JSON.stringify(mediaItems),
      ts,
    )
    .run();

  return json(
    {
      ok: true,
      id: reviewId,
      message: "¡Gracias! Tu reseña está pendiente de moderación. La publicamos cuando la revisemos.",
    },
    201,
    origin,
  );
}

export async function handleAdminClientReviewsList(req: Request, env: ClientReviewsEnv): Promise<Response> {
  const deny = requireAdmin(req, env);
  if (deny) return deny;
  const url = new URL(req.url);
  const status = url.searchParams.get("status")?.trim() || "all";
  let query = `SELECT * FROM client_reviews`;
  const binds: unknown[] = [];
  if (status !== "all") {
    query += ` WHERE status = ?1`;
    binds.push(status);
  }
  query += ` ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, sort_order ASC, created_at DESC LIMIT 200`;
  const stmt = env.DB.prepare(query);
  const rows = await (binds.length ? stmt.bind(...binds) : stmt).all<ClientReviewRow>();
  const reviews = (rows.results ?? []).map((row) => ({
    ...row,
    media: parseMediaJson(row.media_json),
    logo_url: row.logo_r2_key ? mediaUrl(req, row.logo_r2_key) : null,
    logo_original_url: row.logo_r2_key ? mediaUrl(req, row.logo_r2_key) : null,
    logo_white_url: row.logo_white_r2_key ? mediaUrl(req, row.logo_white_r2_key) : null,
    media_urls: parseMediaJson(row.media_json).map((m) => ({
      ...m,
      url: mediaUrl(req, m.r2_key),
    })),
  }));
  return json({ ok: true, reviews });
}

async function getReviewRow(env: ClientReviewsEnv, id: string): Promise<ClientReviewRow | null> {
  return env.DB.prepare(`SELECT * FROM client_reviews WHERE id = ?1 LIMIT 1`).bind(id).first<ClientReviewRow>();
}

async function deleteReviewAssets(env: ClientReviewsEnv, row: ClientReviewRow): Promise<void> {
  const keys: string[] = [];
  if (row.logo_r2_key) keys.push(row.logo_r2_key);
  if (row.logo_white_r2_key) keys.push(row.logo_white_r2_key);
  for (const m of parseMediaJson(row.media_json)) keys.push(m.r2_key);
  if (keys.length) await env.PUBLIC_PREVIEWS.delete(keys);
}

/** Reemplaza logo original y/o logo blanco (barra walqo.pro). */
export async function handleAdminClientReviewsLogo(req: Request, env: ClientReviewsEnv): Promise<Response> {
  const deny = requireAdmin(req, env);
  if (deny) return deny;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return err("Formulario inválido", "BAD_REQUEST", 400);
  }

  const id = String(form.get("id") ?? "").trim();
  if (!id) return err("Falta id", "VALIDATION", 400);
  const row = await getReviewRow(env, id);
  if (!row) return err("Reseña no encontrada", "NOT_FOUND", 404);

  const originalFile = form.get("logo");
  const whiteFile = form.get("logo_white");
  const hasOriginal = originalFile instanceof File && originalFile.size > 0;
  const hasWhite = whiteFile instanceof File && whiteFile.size > 0;
  if (!hasOriginal && !hasWhite) {
    return err("Subí al menos un archivo (logo original o logo blanco).", "VALIDATION", 400);
  }

  let logo_r2_key = row.logo_r2_key;
  let logo_white_r2_key = row.logo_white_r2_key;

  if (hasOriginal && originalFile instanceof File) {
    const ext = extForMime((originalFile.type || "").toLowerCase());
    const key = logoOriginalKey(id, ext);
    const put = await putLogoFile(env, key, originalFile, LOGO_MAX_BYTES);
    if ("error" in put) return err(put.error, "VALIDATION", 400);
    if (row.logo_r2_key && row.logo_r2_key !== key) {
      await env.PUBLIC_PREVIEWS.delete(row.logo_r2_key);
    }
    logo_r2_key = key;
  }

  if (hasWhite && whiteFile instanceof File) {
    const mime = (whiteFile.type || "").toLowerCase();
    if (mime !== "image/png" && mime !== "image/webp") {
      return err("El logo de barra debe ser PNG o WebP con fondo transparente.", "VALIDATION", 400);
    }
    const key = logoWhiteKey(id);
    const put = await putLogoFile(env, key, whiteFile, LOGO_MAX_BYTES);
    if ("error" in put) return err(put.error, "VALIDATION", 400);
    if (row.logo_white_r2_key && row.logo_white_r2_key !== key) {
      await env.PUBLIC_PREVIEWS.delete(row.logo_white_r2_key);
    }
    logo_white_r2_key = key;
  }

  await env.DB.prepare(
    `UPDATE client_reviews SET logo_r2_key = ?1, logo_white_r2_key = ?2, updated_at = ?3 WHERE id = ?4`,
  )
    .bind(logo_r2_key, logo_white_r2_key, nowIso(), id)
    .run();

  return json({
    ok: true,
    id,
    logo_url: logo_r2_key ? mediaUrl(req, logo_r2_key) : null,
    logo_white_url: logo_white_r2_key ? mediaUrl(req, logo_white_r2_key) : null,
  });
}

export async function handleAdminClientReviewsModerate(
  req: Request,
  env: ClientReviewsEnv,
  action: "approve" | "hide" | "delete",
): Promise<Response> {
  const deny = requireAdmin(req, env);
  if (deny) return deny;
  let body: { id?: string; sort_order?: number };
  try {
    body = (await req.json()) as { id?: string; sort_order?: number };
  } catch {
    return err("JSON inválido", "BAD_REQUEST", 400);
  }
  const id = String(body.id ?? "").trim();
  if (!id) return err("Falta id", "VALIDATION", 400);
  const row = await getReviewRow(env, id);
  if (!row) return err("Reseña no encontrada", "NOT_FOUND", 404);

  if (action === "delete") {
    await deleteReviewAssets(env, row);
    await env.DB.prepare(`DELETE FROM client_reviews WHERE id = ?1`).bind(id).run();
    return json({ ok: true, deleted: id });
  }

  const status = action === "approve" ? "approved" : "hidden";
  const sort_order =
    action === "approve" && typeof body.sort_order === "number" && Number.isFinite(body.sort_order)
      ? Math.round(body.sort_order)
      : row.sort_order;
  const ts = nowIso();
  await env.DB.prepare(`UPDATE client_reviews SET status = ?1, sort_order = ?2, updated_at = ?3 WHERE id = ?4`)
    .bind(status, sort_order, ts, id)
    .run();
  return json({ ok: true, id, status, sort_order });
}

export async function handleAdminClientReviewsPatch(req: Request, env: ClientReviewsEnv): Promise<Response> {
  const deny = requireAdmin(req, env);
  if (deny) return deny;
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return err("JSON inválido", "BAD_REQUEST", 400);
  }
  const id = String(body.id ?? "").trim();
  if (!id) return err("Falta id", "VALIDATION", 400);
  const row = await getReviewRow(env, id);
  if (!row) return err("Reseña no encontrada", "NOT_FOUND", 404);

  const website =
    body.website_url !== undefined ? normalizeWebsite(String(body.website_url ?? "")) : row.website_url;
  const instaRaw = body.instagram_url !== undefined ? String(body.instagram_url ?? "") : null;
  const instagram =
    instaRaw !== null
      ? instaRaw.trim()
        ? normalizeInstagram(instaRaw)
        : null
      : row.instagram_url;
  if (instaRaw !== null && instaRaw.trim() && !instagram) {
    return err("Instagram inválido", "VALIDATION", 400);
  }

  const sort_order =
    typeof body.sort_order === "number" && Number.isFinite(body.sort_order)
      ? Math.round(body.sort_order)
      : row.sort_order;
  const business_name =
    typeof body.business_name === "string" && body.business_name.trim()
      ? body.business_name.trim().slice(0, MAX_BUSINESS)
      : row.business_name;

  await env.DB.prepare(
    `UPDATE client_reviews SET business_name = ?1, website_url = ?2, instagram_url = ?3, sort_order = ?4, updated_at = ?5 WHERE id = ?6`,
  )
    .bind(business_name, website, instagram, sort_order, nowIso(), id)
    .run();

  return json({ ok: true, id });
}

export async function handleAdminClientReviewsReorder(req: Request, env: ClientReviewsEnv): Promise<Response> {
  const deny = requireAdmin(req, env);
  if (deny) return deny;
  let body: { items?: { id: string; sort_order: number }[] };
  try {
    body = (await req.json()) as { items?: { id: string; sort_order: number }[] };
  } catch {
    return err("JSON inválido", "BAD_REQUEST", 400);
  }
  const items = Array.isArray(body.items) ? body.items.slice(0, 200) : [];
  const ts = nowIso();
  for (const item of items) {
    if (!item?.id) continue;
    const order = Number.isFinite(item.sort_order) ? Math.round(item.sort_order) : 0;
    await env.DB.prepare(`UPDATE client_reviews SET sort_order = ?1, updated_at = ?2 WHERE id = ?3`)
      .bind(order, ts, item.id)
      .run();
  }
  return json({ ok: true, updated: items.length });
}