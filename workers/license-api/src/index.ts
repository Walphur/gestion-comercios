import {
  findWebAccount,
  handleAuthForgot,
  handleAuthLogin,
  handleAuthRegister,
  handleAuthResend,
  handleAuthReset,
  handleAuthVerify,
} from "./auth";
import {
  handlePortalDashboard,
  handlePortalLogin,
  handlePortalLogout,
  handlePortalMe,
  handlePortalPush,
  handlePortalInterpret,
  portalOptions,
} from "./portal";
import {
  auditAdmin,
  clientIp,
  hitLimit,
  isLimited,
  pruneSecurityTables,
  RATE_LIMIT_MESSAGE,
  timingSafeEqual,
} from "./security";
import { isTrialPromo, trialExpiresAtSec, trialLengthDays, trialPromoAt } from "./trialPromo";
import {
  handleWorkshopPortalInfo,
  handleWorkshopPortalLookup,
  handleWorkshopPortalPush,
  workshopPortalOptions,
} from "./workshop-portal";
import {
  clientReviewsOptions,
  handleAdminClientReviewsList,
  handleAdminClientReviewsModerate,
  handleAdminClientReviewsPatch,
  handleAdminClientReviewsReorder,
  handleAdminClientReviewsLogo,
  handleClientReviewsMedia,
  handleClientReviewsPublic,
  handleClientReviewsSubmit,
} from "./clientReviews";
import {
  handleMenuPortalInfo,
  handleMenuPortalMpCredentials,
  handleMenuPortalMpWebhook,
  handleMenuPortalOrderCreate,
  handleMenuPortalOrderStatus,
  handleMenuPortalOrdersPull,
  handleMenuPortalOrdersUpdate,
  handleMenuPortalPhoto,
  handleMenuPortalPhotos,
  handleMenuPortalPush,
  handleMenuPortalTableRequest,
  handleMenuPortalTableStatus,
  handleMenuPortalTablesSync,
  menuPortalOptions,
} from "./menu-portal";
import {
  handleMenuPortalWaitersManage,
  handleMenuPortalWaitersSync,
  handleWaiterCommand,
  handleWaiterMenu,
  handleWaiterState,
} from "./menu-portal-waiters";
import {
  findActiveSeller,
  normalizeSellerCode,
  referralForLicense,
  saveSeller,
  sellerCodesByLicense,
  sellerPublicName,
  sellerReport,
  signupSellerFromWeb,
} from "./sellers";
import {
  handleMlLog,
  handleMlNotify,
  handleMlSeed,
  handleMlTest,
  handleMlToken,
  pollMercadoLibre,
  type CreateLicense,
  type MlEnv,
} from "./mercadolibre";

import { handleMpOAuthToken, handleTnOAuthToken } from "./oauthProxy";
import {
  previewRenewal,
  resolveRenewalExpiry,
  type PeriodUnit,
} from "./billingCalendar";
import {
  effectiveModality,
  isPermanentPaid,
  modalityGate,
  parseModality,
  surfaceFromMachineId,
  type WalqoModality,
} from "./modality";

type D1Database = any;

export interface Env {
  DB: D1Database;
  PUBLIC_PREVIEWS: {
    get(key: string): Promise<{ body: ReadableStream; writeHttpMetadata(headers: Headers): void; httpMetadata?: { contentType?: string } } | null>;
    put(key: string, value: ArrayBuffer | ReadableStream | Blob, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
    delete(keys: string | string[]): Promise<void>;
  };
  LICENSE_PRIVATE_KEY_B64: string;
  LICENSE_ADMIN_SECRET: string;
  LICENSE_PUBLIC_KEY_HEX: string;
  /** HMAC para PBS1 portal→bi-ia (opcional hasta configurar secret). */
  PORTAL_BI_SERVICE_SECRET?: string;
  /** Base URL gestion-bi-ia (opcional). */
  PORTAL_BI_IA_URL?: string;
  /** Service binding a gestion-bi-ia. */
  BI_IA?: { fetch: typeof fetch };
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  ALLOW_DEV_OTP?: string;
  GITHUB_TOKEN?: string;
  /** Tienda web: clave AES para el token de Mercado Pago del comercio y secreto de webhooks (opcional). */
  MP_TOKEN_KEY?: string;
  MP_WEBHOOK_SECRET?: string;
  /** Mercado Libre (posventa y preguntas): ver src/mercadolibre.ts. */
  ML_CLIENT_ID?: string;
  ML_CLIENT_SECRET?: string;
  ML_REFRESH_TOKEN?: string;
  ML_SELLER_ID?: string;
  ML_SYNC_SECRET?: string;
  ML_AUTO_ORDERS?: string;
  ML_AUTO_ANSWERS?: string;
  ML_ORDERS_SINCE?: string;
  /** Secreto compartido con workers/walqo-web para /v1/web/account. */
  WEB_SERVICE_SECRET?: string;
  /** Apps de WalQo en Mercado Pago y Tienda Nube: la PC hace el intercambio OAuth por acá (src/oauthProxy.ts). */
  MP_CLIENT_ID?: string;
  MP_CLIENT_SECRET?: string;
  TN_CLIENT_ID?: string;
  TN_CLIENT_SECRET?: string;
}

type Plan = "basic" | "pro" | "free";

interface LicenseRow {
  id: string;
  license_key: string;
  plan: Plan;
  max_devices: number;
  buyer_note: string | null;
  created_at: string;
  revoked: number;
  billing_type: string;
  expires_at: string | null;
  client_name?: string | null;
  client_phone?: string | null;
  amount_ars?: number | null;
  last_paid_at?: string | null;
  updated_at?: string | null;
  /** Saldo del período abierto. null = todavía no hay pagos parciales: se infiere. */
  balance_ars?: number | null;
  /** Tope de productos (schema-migration-v23). null = el del plan, -1 = sin tope. */
  max_products?: number | null;
  /** 1 = catálogo de ~200.000 productos habilitado (Permanente). */
  catalog_super?: number | null;
  /** Día 1–31 del ciclo de facturación (schema-migration-v29). */
  billing_anchor_day?: number | null;
  seller_code?: string | null;
  seller_linked_at?: string | null;
  /** Modalidad activa (schema-migration-v30). null = sin enforcement. */
  modality?: "desktop" | "web" | null;
  modality_source?: string | null;
  modality_set_at?: string | null;
}

type PaymentStatus = "current" | "pending" | "partial" | "overdue" | "none";

interface LicenseListItem extends LicenseRow {
  activations: number;
  status: "active" | "expiring" | "expired" | "revoked" | "perpetual";
  days_left: number | null;
  payment_status: PaymentStatus;
  /** Saldo a cobrar ahora. 0 si el período vigente ya está cubierto. */
  balance_ars: number | null;
  /** Importe que acepta el próximo registro de pago. */
  amount_due_ars: number;
}

interface ActivationRow {
  id: string;
  license_id: string;
  machine_id: string;
  device_name: string | null;
  activated_at: string;
}

interface TrialRow {
  id: string;
  machine_id: string;
  started_at: string;
  app_version: string | null;
  modality?: string | null;
  rubro?: string | null;
  acquisition_source?: string | null;
  acquisition_medium?: string | null;
  acquisition_campaign?: string | null;
  acquisition_content?: string | null;
  acquisition_term?: string | null;
  landing_page?: string | null;
  referrer?: string | null;
  first_touch_at?: string | null;
  account_id?: string | null;
}

interface AppEventRow {
  id: string;
  machine_id: string | null;
  account_id: string | null;
  event_name: string;
  dedup_key: string | null;
  modality: string | null;
  rubro: string | null;
  app_version: string | null;
  properties: string | null;
  created_at: string;
}

interface TrialListItem extends TrialRow {
  converted: number;
}

interface LicensePayload {
  v: number;
  lid: string;
  plan: Plan;
  max_devices: number;
  machine_id: string;
  pro: boolean;
  iat: number;
  key_mask: string;
  exp?: number;
  billing?: string;
  /** Solo si el panel puso un tope: -1 = sin tope. La app vieja lo ignora. */
  max_products?: number;
  /** Solo si está habilitado el catálogo de 200 mil. */
  catalog_super?: boolean;
}

const TOKEN_PREFIX = "GC1";

/** Máximo que acepta el panel para «Productos máximos» (-1 = sin tope). */
const MAX_PRODUCTS_LIMIT = 10_000_000;

/** Campos opcionales del token: van solo si la licencia los tiene, así los tokens viejos no cambian. */
function licenseExtras(license: LicenseRow): Pick<LicensePayload, "max_products" | "catalog_super"> {
  const extras: Pick<LicensePayload, "max_products" | "catalog_super"> = {};
  if (license.max_products != null) extras.max_products = license.max_products;
  if (license.catalog_super) extras.catalog_super = true;
  return extras;
}

/** null/"" = el del plan, -1 (o «sin tope») = sin tope, N = hasta N productos. undefined = no vino. */
function parseMaxProducts(raw: unknown): { value: number | null | undefined } | { error: string } {
  if (raw === undefined) return { value: undefined };
  if (raw === null || (typeof raw === "string" && raw.trim() === "")) return { value: null };
  const n = typeof raw === "number" ? raw : Number(String(raw).replace(/\./g, "").trim());
  if (n === -1) return { value: -1 };
  if (!Number.isInteger(n) || n < 1 || n > MAX_PRODUCTS_LIMIT) {
    return { error: `Productos máximos: un número entre 1 y ${MAX_PRODUCTS_LIMIT.toLocaleString("es-AR")}, o «Sin tope».` };
  }
  return { value: n };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
    },
  });
}

function err(message: string, code: string, status = 400): Response {
  return json({ ok: false, error: code, message }, status);
}

function maskKey(key: string): string {
  const parts = key.split("-");
  if (parts.length >= 2) {
    return `${parts[0]}-****-${parts[parts.length - 1]}`;
  }
  return `****${key.slice(-4)}`;
}

function b64url(data: ArrayBuffer | Uint8Array | string): string {
  let bytes: Uint8Array;
  if (typeof data === "string") {
    bytes = new TextEncoder().encode(data);
  } else if (data instanceof Uint8Array) {
    bytes = data;
  } else {
    bytes = new Uint8Array(data);
  }
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlDecode(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function importPrivateKey(b64: string): Promise<CryptoKey> {
  const der = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("pkcs8", der, { name: "Ed25519" }, false, ["sign"]);
}

async function signToken(env: Env, payload: LicensePayload): Promise<string> {
  const payloadJson = JSON.stringify(payload);
  const payloadPart = b64url(payloadJson);
  const signed = `${TOKEN_PREFIX}.${payloadPart}`;
  const key = await importPrivateKey(env.LICENSE_PRIVATE_KEY_B64);
  const sig = await crypto.subtle.sign("Ed25519", key, new TextEncoder().encode(signed));
  return `${signed}.${b64url(sig)}`;
}

async function verifyToken(env: Env, token: string): Promise<LicensePayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) return null;
  const signed = `${parts[0]}.${parts[1]}`;
  try {
    const payloadBytes = b64urlDecode(parts[1]);
    const sigBytes = b64urlDecode(parts[2]);
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as LicensePayload;
    const pubRaw = hexToBytes(env.LICENSE_PUBLIC_KEY_HEX);
    const pubKey = await crypto.subtle.importKey(
      "raw",
      pubRaw,
      { name: "Ed25519" },
      false,
      ["verify"],
    );
    const ok = await crypto.subtle.verify(
      "Ed25519",
      pubKey,
      sigBytes,
      new TextEncoder().encode(signed),
    );
    return ok ? payload : null;
  } catch {
    return null;
  }
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomKey(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const chunk = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => alphabet[b % alphabet.length]).join("");
  return `GC-${chunk()}-${chunk()}-${chunk()}`;
}

function uuid(): string {
  return crypto.randomUUID();
}

async function findLicense(env: Env, key: string): Promise<LicenseRow | null> {
  const k = key.trim().toUpperCase();
  try {
    return await env.DB.prepare(
      `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
              billing_type, expires_at, client_name, client_phone, amount_ars,
              last_paid_at, updated_at, balance_ars, max_products, catalog_super,
              billing_anchor_day, seller_code, seller_linked_at,
              modality, modality_source, modality_set_at
       FROM licenses WHERE license_key = ?1`,
    )
      .bind(k)
      .first<LicenseRow>();
  } catch {
    try {
      return await env.DB.prepare(
        `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
                billing_type, expires_at, client_name, client_phone, amount_ars,
                last_paid_at, updated_at, balance_ars, max_products, catalog_super,
                billing_anchor_day, seller_code, seller_linked_at
         FROM licenses WHERE license_key = ?1`,
      )
        .bind(k)
        .first<LicenseRow>();
    } catch {
      try {
        return await env.DB.prepare(
          `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
                  billing_type, expires_at, client_name, client_phone, amount_ars,
                  last_paid_at, updated_at, balance_ars, max_products, catalog_super,
                  seller_code
           FROM licenses WHERE license_key = ?1`,
        )
          .bind(k)
          .first<LicenseRow>();
      } catch {
        return await env.DB.prepare(
          `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
                  billing_type, expires_at, client_name, client_phone, amount_ars,
                  last_paid_at, updated_at, balance_ars, max_products, catalog_super
           FROM licenses WHERE license_key = ?1`,
        )
          .bind(k)
          .first<LicenseRow>();
      }
    }
  }
}

async function setLicenseModality(
  env: Env,
  licenseId: string,
  modality: WalqoModality | null,
  source: string,
): Promise<void> {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `UPDATE licenses SET modality = ?1, modality_source = ?2, modality_set_at = ?3, updated_at = ?3
     WHERE id = ?4`,
  )
    .bind(modality, modality == null ? null : source, now, licenseId)
    .run();
}

/** Pagando el año de una vez: 12 meses por el precio de 10. */
const ANNUAL_PAID_MONTHS = 10;
const QUARTER_PAID_MONTHS = 2.7;

function defaultAmount(plan: Plan, billing?: string): number {
  if (plan === "free") return 0;
  if (billing === "perpetual") return 12_000;
  if (plan === "pro") return 60_000;
  return 35_000;
}

function defaultDevices(plan: Plan, billing: string): number {
  if (billing === "perpetual") return 1;
  if (plan === "pro") return 3;
  return 2;
}

function licenseStatus(row: LicenseRow): LicenseListItem["status"] {
  if (row.revoked) return "revoked";
  if (row.billing_type !== "monthly" || !row.expires_at) return "perpetual";
  const ms = new Date(row.expires_at).getTime() - Date.now();
  if (ms < 0) return "expired";
  if (ms <= 7 * 86_400_000) return "expiring";
  return "active";
}

function daysLeft(row: LicenseRow): number | null {
  if (!row.expires_at) return null;
  return Math.ceil((new Date(row.expires_at).getTime() - Date.now()) / 86_400_000);
}

function monthlyFee(row: LicenseRow): number {
  if (row.plan === "free") return 0;
  if (row.amount_ars != null && row.amount_ars >= 0) return row.amount_ars;
  return defaultAmount(row.plan, row.billing_type === "monthly" ? "monthly" : "perpetual");
}

function isMonthlyPlan(row: LicenseRow): boolean {
  return row.billing_type === "monthly" && row.plan !== "free";
}

function periodExpired(row: LicenseRow): boolean {
  return !!row.expires_at && new Date(row.expires_at).getTime() < Date.now();
}

/** null en la base = período vigente cubierto, o un mes entero si ya venció. */
function resolvedBalance(row: LicenseRow): number {
  if (!isMonthlyPlan(row)) return 0;
  if (row.balance_ars != null && row.balance_ars >= 0) return row.balance_ars;
  if (periodExpired(row)) return monthlyFee(row);
  return 0;
}

function paymentStatusOf(row: LicenseRow): PaymentStatus {
  if (!isMonthlyPlan(row) || !row.expires_at) return "none";
  const fee = monthlyFee(row);
  const balance = resolvedBalance(row);
  if (periodExpired(row)) {
    if (balance <= 0) return "current";
    if (fee > 0 && balance < fee) return "partial";
    return "overdue";
  }
  if (balance <= 0) return "current";
  if (fee > 0 && balance < fee) return "partial";
  return "pending";
}

function amountDue(row: LicenseRow): number {
  if (!isMonthlyPlan(row)) return 0;
  const balance = resolvedBalance(row);
  if (balance > 0) return balance;
  return monthlyFee(row);
}

function artMonthRange(now = new Date()): { start: string; end: string; label: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const start = new Date(Date.UTC(year, month - 1, 1, 3, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 3, 0, 0));
  const label = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    month: "long",
    year: "numeric",
  }).format(now);
  return { start: start.toISOString(), end: end.toISOString(), label };
}

async function enrichLicense(env: Env, row: LicenseRow): Promise<LicenseListItem> {
  const activations = await countActivations(env, row.id);
  return {
    ...row,
    activations,
    status: licenseStatus(row),
    days_left: daysLeft(row),
    balance_ars: resolvedBalance(row),
    payment_status: paymentStatusOf(row),
    amount_due_ars: amountDue(row),
  };
}

function requireAdmin(req: Request, env: Env): Response | null {
  const secret = (env.LICENSE_ADMIN_SECRET ?? "").trim();
  const auth = req.headers.get("authorization") ?? "";
  // Sin secreto configurado el panel queda cerrado (nunca abierto con «Bearer » vacío).
  if (secret.length < 8 || !timingSafeEqual(auth, `Bearer ${secret}`)) {
    return err("No autorizado", "UNAUTHORIZED", 401);
  }
  return null;
}

function licenseExpired(license: LicenseRow): boolean {
  if (!license.expires_at) return false;
  return new Date(license.expires_at).getTime() < Date.now();
}

function expiryUnix(license: LicenseRow): number {
  if (!license.expires_at) return 0;
  return Math.floor(new Date(license.expires_at).getTime() / 1000);
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

/** Parse YYYY-MM-DD or ISO → UTC Date at start of that calendar day (UTC). */
function parsePeriodStart(raw: string): Date | null {
  const s = raw.trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(`${s}T00:00:00.000Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function addDaysFromDate(base: Date, days: number): string {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

/**
 * Resolve monthly expires_at from optional expires_at / period_start / days|months.
 * Prefer explicit expires_at; else period_start + duration; else fromNow + duration.
 */
function resolveMonthlyExpiry(opts: {
  expires_at?: string | null;
  period_start?: string | null;
  days?: number;
  months?: number;
  fromNow?: boolean;
}): { expiresAt: string; periodStart: string | null } | { error: string } {
  const months = opts.months ?? 1;
  const days = opts.days ?? months * 30;

  if (opts.expires_at != null && String(opts.expires_at).trim() !== "") {
    const exp = parsePeriodStart(String(opts.expires_at));
    if (!exp) return { error: "expires_at inválida" };
    // If only a date was given, treat as end-of-day UTC for that date.
    const raw = String(opts.expires_at).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      exp.setUTCHours(23, 59, 59, 999);
    }
    return { expiresAt: exp.toISOString(), periodStart: null };
  }

  if (opts.period_start != null && String(opts.period_start).trim() !== "") {
    const start = parsePeriodStart(String(opts.period_start));
    if (!start) return { error: "period_start inválida" };
    return {
      expiresAt: addDaysFromDate(start, days),
      periodStart: start.toISOString(),
    };
  }

  if (opts.fromNow === false) {
    return { error: "Falta period_start o expires_at" };
  }
  return { expiresAt: addDaysIso(days), periodStart: null };
}

async function countActivations(env: Env, licenseId: string): Promise<number> {
  const row = await env.DB.prepare(
    "SELECT COUNT(*) as c FROM activations WHERE license_id = ?1",
  )
    .bind(licenseId)
    .first<{ c: number }>();
  return row?.c ?? 0;
}

type GithubDownloads = {
  total: number | null;
  releases_with_installer: number | null;
  /** ok = conteo real. error = GitHub no respondió: total null, no es cero descargas. */
  status: "ok" | "error";
  error?: string;
  fetched_at: string | null;
  /** Acumulado por versión, no descargas de ese día. */
  by_version: Array<{ tag: string; downloads: number; published_at: string | null }>;
};

const GITHUB_CACHE_URL = "https://walqo.internal/github-setup-downloads-v1";

async function fetchGithubDownloads(env: Env): Promise<GithubDownloads> {
  try {
    const hit = await caches.default.match(new Request(GITHUB_CACHE_URL));
    if (hit) return (await hit.json()) as GithubDownloads;
  } catch {
    /* el caché no está en todos los entornos */
  }
  const fresh = await pullGithubDownloads(env);
  if (fresh.status === "ok") {
    try {
      await caches.default.put(
        new Request(GITHUB_CACHE_URL),
        new Response(JSON.stringify(fresh), {
          headers: { "Cache-Control": "public, max-age=21600" },
        }),
      );
    } catch {
      /* seguir sin caché */
    }
  }
  return fresh;
}

async function pullGithubDownloads(env: Env): Promise<GithubDownloads> {
  const empty: GithubDownloads = {
    total: null,
    releases_with_installer: null,
    status: "error",
    fetched_at: null,
    by_version: [],
  };
  try {
    const headers: Record<string, string> = {
      "User-Agent": "waltech-license-worker",
      Accept: "application/vnd.github+json",
    };
    if (env.GITHUB_TOKEN?.trim()) {
      headers.Authorization = `Bearer ${env.GITHUB_TOKEN.trim()}`;
    }

    let total = 0;
    let releasesWithInstaller = 0;
    const byVersion: GithubDownloads["by_version"] = [];
    for (let page = 1; page <= 5; page++) {
      const res = await fetch(
        `https://api.github.com/repos/Walphur/gestion-comercios/releases?per_page=100&page=${page}`,
        { headers },
      );
      if (!res.ok) {
        const detail = (await res.text().catch(() => "")).slice(0, 180);
        console.error("fetchGithubDownloads failed:", res.status, detail);
        return {
          ...empty,
          error: res.status === 403 ? "GitHub limitó la consulta desde el servidor" : `GitHub respondió ${res.status}`,
        };
      }
      const releases = (await res.json()) as Array<{
        tag_name: string;
        published_at?: string | null;
        assets: Array<{ name: string; download_count: number }>;
      }>;
      if (!releases.length) break;
      for (const release of releases) {
        let releaseInstallers = 0;
        for (const asset of release.assets ?? []) {
          const name = (asset.name ?? "").toLowerCase();
          // Solo el instalador NSIS (.exe setup). Excluye .msi, .sig y latest.json.
          if (name.includes("setup") && name.endsWith(".exe")) {
            releaseInstallers += asset.download_count ?? 0;
          }
        }
        if (releaseInstallers > 0) {
          releasesWithInstaller += 1;
          total += releaseInstallers;
          byVersion.push({
            tag: release.tag_name,
            downloads: releaseInstallers,
            published_at: release.published_at ?? null,
          });
        }
      }
      if (releases.length < 100) break;
    }
    return {
      total,
      releases_with_installer: releasesWithInstaller,
      status: "ok",
      fetched_at: new Date().toISOString(),
      by_version: byVersion.slice(0, 12),
    };
  } catch (error) {
    console.error("fetchGithubDownloads exception:", error);
    return { ...empty, error: "No se pudo consultar GitHub" };
  }
}

async function trialStats(env: Env): Promise<{
  trials_total: number;
  trials_last_7d: number;
  trials_converted: number;
  conversion_pct: number;
}> {
  const totalRow = await env.DB.prepare("SELECT COUNT(*) as c FROM trial_events")
    .first<{ c: number }>();
  const last7Row = await env.DB.prepare(
    "SELECT COUNT(*) as c FROM trial_events WHERE started_at >= datetime('now', '-7 days')",
  ).first<{ c: number }>();
  const machinesRow = await env.DB.prepare(
    "SELECT COUNT(DISTINCT machine_id) as c FROM trial_events",
  ).first<{ c: number }>();
  const convertedRow = await env.DB.prepare(
    `SELECT COUNT(DISTINCT t.machine_id) as c
     FROM trial_events t
     INNER JOIN activations a ON a.machine_id = t.machine_id`,
  ).first<{ c: number }>();

  const trialsTotal = totalRow?.c ?? 0;
  const machines = machinesRow?.c ?? 0;
  const trialsConverted = convertedRow?.c ?? 0;
  const conversionPct =
    machines > 0 ? Math.min(100, Math.round((trialsConverted / machines) * 1000) / 10) : 0;

  return {
    trials_total: trialsTotal,
    trials_last_7d: last7Row?.c ?? 0,
    trials_converted: trialsConverted,
    conversion_pct: conversionPct,
  };
}

async function handleTelemetryOpen(req: Request, env: Env): Promise<Response> {
  const body = (await req.json()) as { machine_id?: string; app_version?: string };
  const machineId = body.machine_id?.trim();
  if (!machineId || machineId.length < 8) {
    return err("machine_id inválido", "BAD_REQUEST");
  }
  const now = new Date().toISOString();
  const version = body.app_version?.trim() || null;

  const existing = await env.DB.prepare(
    "SELECT id FROM app_open_events WHERE machine_id = ?1",
  )
    .bind(machineId)
    .first<{ id: string }>();

  if (existing) {
    await env.DB.prepare(
      "UPDATE app_open_events SET last_opened_at = ?1, app_version = COALESCE(?2, app_version) WHERE machine_id = ?3",
    )
      .bind(now, version, machineId)
      .run();
    return json({ ok: true, recorded: false });
  }

  await env.DB.prepare(
    "INSERT INTO app_open_events (id, machine_id, first_opened_at, last_opened_at, app_version) VALUES (?1, ?2, ?3, ?4, ?5)",
  )
    .bind(uuid(), machineId, now, now, version)
    .run();

  return json({ ok: true, recorded: true });
}

async function openStats(env: Env): Promise<{
  opens_total: number;
  opens_last_7d: number;
}> {
  try {
    const totalRow = await env.DB.prepare("SELECT COUNT(*) as c FROM app_open_events")
      .first<{ c: number }>();
    const last7Row = await env.DB.prepare(
      "SELECT COUNT(*) as c FROM app_open_events WHERE first_opened_at >= datetime('now', '-7 days')",
    ).first<{ c: number }>();
    return {
      opens_total: totalRow?.c ?? 0,
      opens_last_7d: last7Row?.c ?? 0,
    };
  } catch {
    return { opens_total: 0, opens_last_7d: 0 };
  }
}

async function handleTrialStart(req: Request, env: Env): Promise<Response> {
  const body = (await req.json()) as {
    machine_id?: string;
    app_version?: string;
    modality?: string;
    rubro?: string;
    acquisition_source?: string;
    acquisition_medium?: string;
    acquisition_campaign?: string;
    acquisition_content?: string;
    acquisition_term?: string;
    landing_page?: string;
    referrer?: string;
    first_touch_at?: string;
    account_id?: string;
  };
  const machineId = body.machine_id?.trim();
  if (!machineId || machineId.length < 8) {
    return err("machine_id inválido", "BAD_REQUEST");
  }

  const existing = await env.DB.prepare(
    "SELECT id FROM trial_events WHERE machine_id = ?1",
  )
    .bind(machineId)
    .first<{ id: string }>();

  if (!existing) {
    // Cada prueba nueva habilita la IA paga: un tope por IP y por día frena los machine_id inventados.
    if (await hitLimit(env, `trial_ip:${clientIp(req)}`, 20, 86_400)) {
      return err(RATE_LIMIT_MESSAGE, "RATE_LIMITED", 429);
    }
    const sanitize = (s?: string) => (s?.trim().slice(0, 200) || null);
    await env.DB.prepare(
      `INSERT INTO trial_events
         (id, machine_id, started_at, app_version,
          modality, rubro,
          acquisition_source, acquisition_medium, acquisition_campaign,
          acquisition_content, acquisition_term,
          landing_page, referrer, first_touch_at, account_id)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)`,
    )
      .bind(
        uuid(), machineId, new Date().toISOString(), body.app_version?.trim() || null,
        sanitize(body.modality), sanitize(body.rubro),
        sanitize(body.acquisition_source), sanitize(body.acquisition_medium),
        sanitize(body.acquisition_campaign), sanitize(body.acquisition_content),
        sanitize(body.acquisition_term),
        sanitize(body.landing_page), sanitize(body.referrer),
        sanitize(body.first_touch_at), sanitize(body.account_id),
      )
      .run();
  }

  return json({ ok: true, recorded: !existing, trial_days: trialLengthDays(Date.now()) });
}

/** F1.3: Registro idempotente de eventos del ciclo de vida de la app.
 *  Idempotencia: (machine_id, event_name, dedup_key) → solo un registro.
 *  Un fallo de red no bloquea el flujo del comercio (endpoint best-effort).
 */
async function handleEventTrack(req: Request, env: Env): Promise<Response> {
  const body = (await req.json()) as {
    event_name?: string;
    machine_id?: string;
    account_id?: string;
    dedup_key?: string;
    modality?: string;
    rubro?: string;
    app_version?: string;
    properties?: Record<string, unknown>;
  };

  const eventName = body.event_name?.trim();
  if (!eventName) return err("event_name requerido", "BAD_REQUEST");

  const ALLOWED_EVENTS = new Set([
    "registration_completed", "trial_started", "rubro_selected",
    "business_configured", "products_created", "first_sale_completed",
    "whatsapp_clicked", "trial_expired", "subscription_activated",
    "payment_confirmed",
  ]);
  if (!ALLOWED_EVENTS.has(eventName)) {
    return err(`event_name inválido: ${eventName}`, "BAD_REQUEST");
  }

  const machineId = body.machine_id?.trim() || null;
  const accountId = body.account_id?.trim() || null;
  if (!machineId && !accountId) {
    return err("Se requiere machine_id o account_id", "BAD_REQUEST");
  }

  const sanitize = (s?: string) => (s?.trim().slice(0, 200) || null);
  const dedupKey = sanitize(body.dedup_key);

  // Intentar insertar; si ya existe el índice único, no es error (idempotencia)
  try {
    await env.DB.prepare(
      `INSERT INTO app_events
         (id, machine_id, account_id, event_name, dedup_key,
          modality, rubro, app_version, properties, created_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)`,
    )
      .bind(
        uuid(),
        machineId,
        accountId,
        eventName,
        dedupKey,
        sanitize(body.modality),
        sanitize(body.rubro),
        sanitize(body.app_version),
        body.properties ? JSON.stringify(body.properties).slice(0, 2000) : null,
        new Date().toISOString(),
      )
      .run();
    return json({ ok: true, recorded: true });
  } catch (e: unknown) {
    // UNIQUE constraint → ya registrado; devolver ok silenciosamente (idempotente)
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("UNIQUE") || msg.includes("unique")) {
      return json({ ok: true, recorded: false });
    }
    throw e;
  }
}

async function handleTrialBiToken(req: Request, env: Env): Promise<Response> {
  const body = (await req.json()) as { machine_id?: string };
  const machineId = body.machine_id?.trim();
  if (!machineId || machineId.length < 8) {
    return err("machine_id inválido", "BAD_REQUEST");
  }

  const row = await env.DB.prepare(
    "SELECT started_at FROM trial_events WHERE machine_id = ?1 ORDER BY started_at DESC LIMIT 1",
  )
    .bind(machineId)
    .first<{ started_at: string }>();

  if (!row) {
    return err("No hay prueba activa para este equipo.", "NO_TRIAL", 403);
  }

  const startedMs = new Date(row.started_at).getTime();
  const expSec = trialExpiresAtSec(startedMs);
  if (Math.floor(Date.now() / 1000) >= expSec) {
    return err("La prueba expiró.", "TRIAL_EXPIRED", 403);
  }

  const payload: LicensePayload = {
    v: 1,
    lid: `trial-${machineId.slice(0, 12)}`,
    plan: "pro",
    max_devices: 1,
    machine_id: machineId,
    pro: true,
    iat: Math.floor(Date.now() / 1000),
    key_mask: "TRIAL",
    exp: expSec,
    billing: "trial",
  };

  const token = await signToken(env, payload);
  return json({ ok: true, token });
}

async function handleAdminTrials(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;

  const url = new URL(req.url);
  const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get("limit") ?? "80", 10)));

  const rows = await env.DB.prepare(
    `SELECT t.id, t.machine_id, t.started_at, t.app_version,
            CASE WHEN EXISTS (
              SELECT 1 FROM activations a WHERE a.machine_id = t.machine_id
            ) THEN 1 ELSE 0 END AS converted
     FROM trial_events t
     ORDER BY t.started_at DESC
     LIMIT ?1`,
  )
    .bind(limit)
    .all<TrialListItem>();

  const trials = (rows.results ?? []).map((t) => {
    const startedMs = new Date(t.started_at).getTime();
    return {
      ...t,
      trial_days: trialLengthDays(startedMs),
      trial_promo: isTrialPromo(startedMs),
      trial_promo_name: trialPromoAt(startedMs)?.name ?? null,
      expires_at: new Date(trialExpiresAtSec(startedMs) * 1000).toISOString(),
    };
  });
  return json({ ok: true, trials });
}

async function findActivation(
  env: Env,
  licenseId: string,
  machineId: string,
): Promise<ActivationRow | null> {
  return env.DB.prepare(
    "SELECT id, license_id, machine_id, device_name, activated_at FROM activations WHERE license_id = ?1 AND machine_id = ?2",
  )
    .bind(licenseId, machineId)
    .first<ActivationRow>();
}

type DeviceReport = { appVersion: string | null; deviceName: string | null };

function readDeviceReport(body: { app_version?: unknown; device_name?: unknown }): DeviceReport {
  const v = typeof body.app_version === "string" ? body.app_version.trim().slice(0, 32) : "";
  const n = typeof body.device_name === "string" ? body.device_name.trim().slice(0, 64) : "";
  return {
    appVersion: /^[0-9A-Za-z.+-]+$/.test(v) ? v : null,
    deviceName: n || null,
  };
}

/** Anota versión y última conexión de la PC. Si falla (p. ej. sin schema-migration-v24) no corta la licencia. */
async function touchActivation(env: Env, activationId: string, report: DeviceReport): Promise<void> {
  try {
    await env.DB.prepare(
      `UPDATE activations
       SET app_version = COALESCE(?1, app_version),
           device_name = COALESCE(?2, device_name),
           last_seen_at = ?3
       WHERE id = ?4`,
    )
      .bind(report.appVersion, report.deviceName, new Date().toISOString(), activationId)
      .run();
  } catch (e) {
    console.error("touchActivation", e);
  }
}

async function accountRubroForLicense(env: Env, licenseId: string): Promise<string | null> {
  try {
    const row = await env.DB.prepare(
      `SELECT rubro FROM accounts WHERE license_id = ?1 ORDER BY verified DESC, created_at ASC LIMIT 1`,
    )
      .bind(licenseId)
      .first<{ rubro: string | null }>();
    return row?.rubro ?? null;
  } catch {
    return null;
  }
}

async function issueForLicense(
  env: Env,
  license: LicenseRow,
  machineId: string,
  report: DeviceReport = { appVersion: null, deviceName: null },
): Promise<Response> {
  if (licenseExpired(license)) {
    return err(
      "Tu suscripción venció. Contactá a Waltech por WhatsApp para renovar.",
      "EXPIRED",
      403,
    );
  }

  const rubro = await accountRubroForLicense(env, license.id);
  const blocked = modalityGate(license, surfaceFromMachineId(machineId), rubro);
  if (blocked) return err(blocked.message, blocked.code === "WEB_ONLY_RUBRO" ? "WEB_ONLY_RUBRO" : "WRONG_MODALITY", 403);

  const existing = await findActivation(env, license.id, machineId);
  if (!existing) {
    const count = await countActivations(env, license.id);
    if (count >= license.max_devices) {
      return err(
        `Esta licencia ya está en uso en ${license.max_devices} PC(s). Contactá a Waltech para ampliar o transferir.`,
        "MAX_DEVICES",
        403,
      );
    }
    const activationId = uuid();
    await env.DB.prepare(
      "INSERT INTO activations (id, license_id, machine_id, device_name, activated_at) VALUES (?1, ?2, ?3, ?4, ?5)",
    )
      .bind(activationId, license.id, machineId, report.deviceName, new Date().toISOString())
      .run();
    await touchActivation(env, activationId, report);
  } else {
    await touchActivation(env, existing.id, report);
  }

  const payload: LicensePayload = {
    v: 1,
    lid: license.id,
    plan: license.plan,
    max_devices: license.max_devices,
    machine_id: machineId,
    pro: license.plan === "pro",
    iat: Math.floor(Date.now() / 1000),
    key_mask: maskKey(license.license_key),
    exp: expiryUnix(license),
    billing: license.billing_type ?? "perpetual",
    ...licenseExtras(license),
  };
  const token = await signToken(env, payload);
  return json({
    ok: true,
    token,
    plan: license.plan,
    pro: license.plan === "pro",
    max_devices: license.max_devices,
    billing: license.billing_type ?? "perpetual",
    expires_at: license.expires_at,
  });
}

async function handleActivate(req: Request, env: Env): Promise<Response> {
  const body = (await req.json()) as {
    key?: string;
    machine_id?: string;
    app?: string;
    app_version?: string;
    device_name?: string;
  };
  const key = body.key?.trim().toUpperCase();
  const machineId = body.machine_id?.trim();
  if (!key || !machineId) return err("Faltan datos de activación", "BAD_REQUEST");

  const license = await findLicense(env, key);
  if (!license) return err("Clave de licencia incorrecta", "INVALID_KEY", 404);
  if (license.revoked) return err("Esta licencia fue revocada", "REVOKED", 403);

  return issueForLicense(env, license, machineId, readDeviceReport(body));
}

async function handleValidate(req: Request, env: Env): Promise<Response> {
  const body = (await req.json()) as {
    token?: string;
    machine_id?: string;
    app_version?: string;
    device_name?: string;
  };
  const token = body.token?.trim();
  const machineId = body.machine_id?.trim();
  if (!token || !machineId) return err("Faltan datos", "BAD_REQUEST");

  const payload = await verifyToken(env, token);
  if (!payload) return err("Licencia inválida", "INVALID_TOKEN", 403);
  if (payload.machine_id !== machineId) {
    return err("La licencia no corresponde a esta PC", "WRONG_MACHINE", 403);
  }

  let license: LicenseRow | null;
  try {
    license = await env.DB.prepare(
      `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
              billing_type, expires_at, max_products, catalog_super, modality, modality_source, modality_set_at
       FROM licenses WHERE id = ?1`,
    )
      .bind(payload.lid)
      .first<LicenseRow>();
  } catch {
    license = await env.DB.prepare(
      `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
              billing_type, expires_at, max_products, catalog_super
       FROM licenses WHERE id = ?1`,
    )
      .bind(payload.lid)
      .first<LicenseRow>();
  }

  if (!license || license.revoked) {
    return err("Licencia revocada o inexistente", "REVOKED", 403);
  }

  if (licenseExpired(license)) {
    return err(
      "Tu suscripción venció. Contactá a Waltech por WhatsApp para renovar.",
      "EXPIRED",
      403,
    );
  }

  const validateRubro = await accountRubroForLicense(env, license.id);
  const blocked = modalityGate(license, surfaceFromMachineId(machineId), validateRubro);
  if (blocked) {
    return err(
      blocked.message,
      blocked.code === "WEB_ONLY_RUBRO" ? "WEB_ONLY_RUBRO" : "WRONG_MODALITY",
      403,
    );
  }

  const activation = await findActivation(env, license.id, machineId);
  if (!activation) {
    return err("Activación no registrada", "NOT_ACTIVATED", 403);
  }
  await touchActivation(env, activation.id, readDeviceReport(body));

  const { max_products: _oldMax, catalog_super: _oldCatalog, ...base } = payload;
  const renewed = await signToken(env, {
    ...base,
    iat: Math.floor(Date.now() / 1000),
    pro: license.plan === "pro",
    plan: license.plan,
    max_devices: license.max_devices,
    exp: expiryUnix(license),
    billing: license.billing_type ?? "perpetual",
    ...licenseExtras(license),
  });

  return json({
    ok: true,
    valid: true,
    token: renewed,
    billing: license.billing_type ?? "perpetual",
    expires_at: license.expires_at,
  });
}

/**
 * WalQo Web (workers/walqo-web): confirma la cuenta y devuelve su licencia, o la clave que activó
 * el comercio en la web. Una licencia paga cuenta la web como un equipo más («WalQo Web»).
 */
async function handleWebAccount(req: Request, env: Env): Promise<Response> {
  const secret = env.WEB_SERVICE_SECRET?.trim();
  if (!secret || !timingSafeEqual(req.headers.get("x-walqo-web-secret") ?? "", secret)) {
    return err("No autorizado", "FORBIDDEN", 403);
  }
  const body = (await req.json().catch(() => ({}))) as {
    email?: string;
    password?: string | null;
    license_key?: string | null;
  };
  const account = await findWebAccount(
    env,
    body.email ?? "",
    typeof body.password === "string" ? body.password : null,
  );
  if (account instanceof Response) return account;

  const key = (body.license_key || account.license_key).trim().toUpperCase();
  const license = await findLicense(env, key);
  if (!license) return err("Clave de licencia incorrecta", "INVALID_KEY", 404);

  const webBlocked = modalityGate(license, "web", account.rubro ?? null);
  if (webBlocked) {
    return err(
      webBlocked.message,
      webBlocked.code === "WEB_ONLY_RUBRO" ? "WEB_ONLY_RUBRO" : "WRONG_MODALITY",
      403,
    );
  }

  if (license.plan !== "free" && !license.revoked && !licenseExpired(license)) {
    const machineId = `web-${account.id}`;
    const report: DeviceReport = { appVersion: "web", deviceName: "WalQo Web" };
    const existing = await findActivation(env, license.id, machineId);
    if (existing) {
      await touchActivation(env, existing.id, report);
    } else {
      if ((await countActivations(env, license.id)) >= license.max_devices) {
        return err(
          `Esta licencia ya está en uso en ${license.max_devices} equipo(s). Contactá a Waltech para ampliar o transferir.`,
          "MAX_DEVICES",
          403,
        );
      }
      const activationId = uuid();
      await env.DB.prepare(
        "INSERT INTO activations (id, license_id, machine_id, device_name, activated_at) VALUES (?1, ?2, ?3, ?4, ?5)",
      )
        .bind(activationId, license.id, machineId, report.deviceName, new Date().toISOString())
        .run();
      await touchActivation(env, activationId, report);
    }
  }

  return json({
    ok: true,
    account: {
      id: account.id,
      email: account.email,
      name: account.name,
      business_name: account.business_name,
      rubro: account.rubro,
    },
    license: {
      key,
      key_mask: maskKey(license.license_key),
      plan: license.plan,
      billing: license.billing_type ?? "perpetual",
      exp: expiryUnix(license),
      revoked: Boolean(license.revoked),
      max_devices: license.max_devices,
      max_products: license.max_products ?? null,
      catalog_super: Boolean(license.catalog_super),
      modality: effectiveModality(license),
    },
  });
}

/** Alta de una licencia en D1. La usan el panel (/admin/create) y la posventa de Mercado Libre. */
async function insertLicense(
  env: Env,
  row: {
    licenseKey: string;
    plan: Plan;
    maxDevices: number;
    buyerNote: string | null;
    billing: string;
    expiresAt: string | null;
    clientName: string | null;
    clientPhone: string | null;
    amount: number;
    maxProducts?: number | null;
    catalogSuper?: boolean;
    modality?: WalqoModality | null;
    modalitySource?: string | null;
  },
): Promise<string> {
  const id = uuid();
  const now = new Date().toISOString();
  const lastPaid = row.billing === "monthly" ? now : null;
  let modality = row.modality ?? null;
  let modalitySource = row.modalitySource ?? null;
  if (isPermanentPaid({ billing_type: row.billing, plan: row.plan })) {
    modality = "desktop";
    modalitySource = modalitySource || "admin";
  }
  const modalitySetAt = modality != null ? now : null;
  try {
    await env.DB.prepare(
      `INSERT INTO licenses (
        id, license_key, plan, max_devices, buyer_note, created_at, revoked,
        billing_type, expires_at, client_name, client_phone, amount_ars,
        last_paid_at, updated_at, max_products, catalog_super,
        modality, modality_source, modality_set_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)`,
    )
      .bind(
        id,
        row.licenseKey,
        row.plan,
        row.maxDevices,
        row.buyerNote,
        now,
        row.billing,
        row.expiresAt,
        row.clientName,
        row.clientPhone,
        row.amount,
        lastPaid,
        now,
        row.maxProducts ?? null,
        row.catalogSuper ? 1 : 0,
        modality,
        modalitySource,
        modalitySetAt,
      )
      .run();
  } catch {
    await env.DB.prepare(
      `INSERT INTO licenses (
        id, license_key, plan, max_devices, buyer_note, created_at, revoked,
        billing_type, expires_at, client_name, client_phone, amount_ars,
        last_paid_at, updated_at, max_products, catalog_super
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)`,
    )
      .bind(
        id,
        row.licenseKey,
        row.plan,
        row.maxDevices,
        row.buyerNote,
        now,
        row.billing,
        row.expiresAt,
        row.clientName,
        row.clientPhone,
        row.amount,
        lastPaid,
        now,
        row.maxProducts ?? null,
        row.catalogSuper ? 1 : 0,
      )
      .run();
  }
  return id;
}

/** Licencia de una venta de Mercado Libre, con su pago registrado como «mercadolibre». */
const createMlLicense: CreateLicense = async (mlEnv, spec) => {
  const env = mlEnv as unknown as Env;
  const expiresAt = spec.billing === "monthly" && spec.days ? addDaysIso(spec.days) : null;
  const licenseKey = randomKey();
  const id = await insertLicense(env, {
    licenseKey,
    plan: spec.plan,
    maxDevices: spec.maxDevices,
    buyerNote: spec.buyerNote,
    billing: spec.billing,
    expiresAt,
    clientName: spec.clientName,
    clientPhone: null,
    amount: spec.amount,
  });
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO license_payments (
       id, license_id, amount_ars, paid_at, method, period_start, period_end, note, created_at
     ) VALUES (?1, ?2, ?3, ?4, 'mercadolibre', ?5, ?6, ?7, ?4)`,
  )
    .bind(uuid(), id, spec.amount, now, expiresAt ? now : null, expiresAt, spec.buyerNote)
    .run();
  return { id, license_key: licenseKey, expires_at: expiresAt };
};

async function handleAdminCreate(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as {
    plan?: Plan;
    max_devices?: number;
    buyer_note?: string;
    license_key?: string;
    billing?: "perpetual" | "monthly";
    months?: number;
    days?: number;
    /** Inicio del ciclo de facturación (YYYY-MM-DD o ISO). drives expires_at. */
    period_start?: string;
    /** Vencimiento absoluto (YYYY-MM-DD o ISO). Si viene, tiene prioridad. */
    expires_at?: string;
    client_name?: string;
    client_phone?: string;
    amount_ars?: number;
    /** null/vacío = el del plan (Permanente 1.000), -1 = sin tope. */
    max_products?: number | string | null;
    catalog_super?: boolean;
    /** desktop|web|null. Permanente fuerza desktop. */
    modality?: string | null;
  };
  const plan = body.plan ?? "basic";
  if (plan !== "basic" && plan !== "pro" && plan !== "free") {
    return err("Plan inválido", "BAD_PLAN");
  }
  const maxProducts = parseMaxProducts(body.max_products);
  if ("error" in maxProducts) return err(maxProducts.error, "BAD_MAX_PRODUCTS");
  let billing = body.billing ?? (plan === "free" ? "perpetual" : "perpetual");
  if (plan === "free") billing = "perpetual";
  const parsedModality = parseModality(body.modality);
  if (body.modality !== undefined && parsedModality === undefined) {
    return err("modality inválida (desktop|web|null)", "BAD_MODALITY");
  }
  let modality: WalqoModality | null = parsedModality === undefined ? null : parsedModality;
  if (isPermanentPaid({ billing_type: billing, plan })) modality = "desktop";
  const maxDevices =
    body.max_devices ?? (plan === "free" ? 1 : defaultDevices(plan, billing));
  if (maxDevices < 1 || maxDevices > 20) {
    return err("max_devices debe ser entre 1 y 20", "BAD_DEVICES");
  }
  let expiresAt: string | null = null;
  let periodStartIso: string | null = null;
  if (billing === "monthly" && plan !== "free") {
    const resolved = resolveMonthlyExpiry({
      expires_at: body.expires_at,
      period_start: body.period_start,
      days: body.days,
      months: body.months,
      fromNow: true,
    });
    if ("error" in resolved) return err(resolved.error, "BAD_DATE");
    expiresAt = resolved.expiresAt;
    periodStartIso = resolved.periodStart;
  }
  const licenseKey = (body.license_key ?? randomKey()).trim().toUpperCase();
  const amount =
    body.amount_ars ??
    (plan === "free" ? 0 : defaultAmount(plan, billing));
  const id = await insertLicense(env, {
    licenseKey,
    plan,
    maxDevices,
    buyerNote: body.buyer_note ?? null,
    billing,
    expiresAt,
    clientName: body.client_name?.trim() || null,
    clientPhone: body.client_phone?.trim() || null,
    amount,
    maxProducts: maxProducts.value ?? null,
    catalogSuper: body.catalog_super === true,
    modality,
    modalitySource: modality != null ? "admin" : null,
  });

  return json({
    ok: true,
    license_key: licenseKey,
    plan,
    max_devices: maxDevices,
    id,
    billing,
    expires_at: expiresAt,
    period_start: periodStartIso,
    amount_ars: amount,
    max_products: maxProducts.value ?? null,
    catalog_super: body.catalog_super === true,
    modality,
  });
}

async function extendLicense(
  env: Env,
  license: LicenseRow,
  addDays: number,
  markPaid: boolean,
): Promise<{ expires_at: string; days_added: number }> {
  const base =
    license.expires_at && new Date(license.expires_at) > new Date()
      ? new Date(license.expires_at)
      : new Date();
  base.setUTCDate(base.getUTCDate() + addDays);
  const expiresAt = base.toISOString();
  const now = new Date().toISOString();

  if (markPaid) {
    await env.DB.prepare(
      `UPDATE licenses SET billing_type = 'monthly', expires_at = ?1,
       last_paid_at = ?2, updated_at = ?2, revoked = 0 WHERE license_key = ?3`,
    )
      .bind(expiresAt, now, license.license_key)
      .run();
  } else {
    await env.DB.prepare(
      `UPDATE licenses SET billing_type = 'monthly', expires_at = ?1, updated_at = ?2
       WHERE license_key = ?3`,
    )
      .bind(expiresAt, now, license.license_key)
      .run();
  }

  return { expires_at: expiresAt, days_added: addDays };
}

async function handleAdminExtend(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as { license_key?: string; days?: number; months?: number };
  const key = body.license_key?.trim().toUpperCase();
  if (!key) return err("Falta license_key", "BAD_REQUEST");
  const license = await findLicense(env, key);
  if (!license) return err("Licencia no encontrada", "NOT_FOUND", 404);

  const addDays = body.days ?? (body.months ?? 1) * 30;
  const result = await extendLicense(env, license, addDays, false);
  return json({ ok: true, license_key: key, ...result });
}

type PayBody = {
  license_key?: string;
  months?: number;
  days?: number;
  amount_ars?: number;
  paid_at?: string;
  method?: string;
  period_start?: string;
  period_end?: string;
  note?: string;
  annual?: boolean;
  quarterly?: boolean;
  /** Cantidad de períodos (1 = un mes/trimestre/año según unit). */
  periods?: number;
  recorded_by?: string;
  idempotency_key?: string;
};

function payUnitFromBody(body: PayBody): PeriodUnit {
  if (body.annual === true) return "year";
  if (body.quarterly === true) return "quarter";
  return "month";
}

function payPeriodsFromBody(body: PayBody, unit: PeriodUnit): number {
  if (body.periods != null && Number.isFinite(Number(body.periods))) {
    return Math.max(1, Math.floor(Number(body.periods)));
  }
  if (unit !== "month") return 1;
  if (body.months != null && Number.isFinite(Number(body.months))) {
    return Math.max(1, Math.floor(Number(body.months)));
  }
  if (body.days != null && Number.isFinite(Number(body.days))) {
    return Math.max(1, Math.round(Number(body.days) / 30));
  }
  return 1;
}

function prepaidMeta(unit: PeriodUnit): { months: number; label: string; name: string } | null {
  if (unit === "year") {
    return {
      months: ANNUAL_PAID_MONTHS,
      label: `Pago anual: 12 meses por ${ANNUAL_PAID_MONTHS}`,
      name: "anual",
    };
  }
  if (unit === "quarter") {
    return {
      months: QUARTER_PAID_MONTHS,
      label: "Pago trimestral: 3 meses con 10% de descuento",
      name: "trimestral",
    };
  }
  return null;
}

/** Arma el preview de renovación sin escribir. */
function buildPayPreview(license: LicenseRow, body: PayBody) {
  const unit = payUnitFromBody(body);
  const periods = payPeriodsFromBody(body, unit);
  const prepaid = prepaidMeta(unit);
  const fee = monthlyFee(license);
  const openBalance =
    license.balance_ars != null && license.balance_ars > 0 ? license.balance_ars : fee;
  const due = openBalance;
  const prepaidFee = prepaid ? Math.round(fee * prepaid.months) * periods : 0;
  const expectedAmount =
    prepaid != null
      ? prepaidFee
      : Math.round(Number(body.amount_ars ?? fee * periods));
  const amount = Number.isFinite(expectedAmount) ? expectedAmount : 0;
  const partial =
    prepaid == null &&
    body.amount_ars != null &&
    Number.isFinite(Number(body.amount_ars)) &&
    Math.round(Number(body.amount_ars)) < due;

  const paid = parsePaidAt(body.paid_at);
  const paidIso = "error" in paid ? new Date().toISOString() : paid.iso;

  if (partial) {
    return {
      partial: true as const,
      extends_license: false,
      previous_expires_at: license.expires_at,
      new_expires_at: license.expires_at,
      period_start: null as string | null,
      period_end: null as string | null,
      periods: 0,
      period_unit: "none" as const,
      amount_ars: Math.round(Number(body.amount_ars)),
      due_ars: due,
      balance_after_ars: due - Math.round(Number(body.amount_ars)),
      billing_anchor_day: license.billing_anchor_day ?? null,
      prepaid: null,
      paid_at: paidIso,
    };
  }

  const renewal = resolveRenewalExpiry({
    previousExpires: license.expires_at,
    periods,
    unit,
    paidAt: paidIso,
    billingAnchorDay: license.billing_anchor_day,
  });

  return {
    partial: false as const,
    extends_license: true,
    previous_expires_at: renewal.previous_expires_at,
    new_expires_at: renewal.new_expires_at,
    period_start: renewal.period_start,
    period_end: renewal.period_end,
    periods: renewal.periods,
    period_unit: renewal.period_unit,
    months_added: renewal.months_added,
    amount_ars: prepaid != null ? prepaidFee : amount,
    due_ars: prepaid != null ? prepaidFee : due,
    balance_after_ars: 0,
    billing_anchor_day: renewal.billing_anchor_day,
    prepaid,
    paid_at: paidIso,
  };
}

async function handleAdminPayPreview(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as PayBody;
  const key = body.license_key?.trim().toUpperCase();
  if (!key) return err("Falta license_key", "BAD_REQUEST");
  const license = await findLicense(env, key);
  if (!license) return err("Licencia no encontrada", "NOT_FOUND", 404);
  if (license.billing_type !== "monthly" || license.plan === "free") {
    return err("Las licencias permanentes no tienen un vencimiento mensual.", "NOT_RECURRING");
  }
  const preview = buildPayPreview(license, body);
  return json({ ok: true, license_key: key, preview });
}

async function handleAdminPay(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as PayBody;
  const key = body.license_key?.trim().toUpperCase();
  if (!key) return err("Falta license_key", "BAD_REQUEST");
  const license = await findLicense(env, key);
  if (!license) return err("Licencia no encontrada", "NOT_FOUND", 404);

  const unit = payUnitFromBody(body);
  const periods = payPeriodsFromBody(body, unit);
  const prepaid = prepaidMeta(unit);
  const detailed =
    body.amount_ars != null ||
    body.method != null ||
    body.paid_at != null ||
    body.period_start != null ||
    body.note != null ||
    body.periods != null ||
    body.idempotency_key != null;

  const monthlyPlan = license.billing_type === "monthly" && license.plan !== "free";
  if (!monthlyPlan) {
    if (!detailed) {
      const addDays = body.days ?? (body.months ?? 1) * 30;
      const result = await extendLicense(env, license, addDays, true);
      const updated = await findLicense(env, key);
      return json({
        ok: true,
        license_key: key,
        ...result,
        last_paid_at: updated?.last_paid_at,
        message: "Pago registrado y suscripción renovada",
      });
    }
    return err("Las licencias permanentes no tienen un vencimiento mensual.", "NOT_RECURRING");
  }

  const openBalance =
    license.balance_ars != null && license.balance_ars > 0
      ? license.balance_ars
      : monthlyFee(license);
  const due = openBalance;
  if (due <= 0) return err("Esta licencia no tiene un importe para cobrar.", "NOTHING_DUE");

  const prepaidFee = prepaid ? Math.round(monthlyFee(license) * prepaid.months) * periods : 0;
  const amount = prepaid
    ? Math.round(Number(body.amount_ars ?? prepaidFee))
    : detailed
      ? Math.round(Number(body.amount_ars))
      : monthlyFee(license) * periods;
  if (!Number.isFinite(amount) || amount <= 0) {
    return err("El importe tiene que ser mayor a cero.", "BAD_AMOUNT");
  }
  if (prepaid && amount < prepaidFee) {
    return err(
      `El pago ${prepaid.name} es de $${prepaidFee.toLocaleString("es-AR")}.`,
      "ANNUAL_AMOUNT",
    );
  }
  if (detailed && !prepaid && amount > due) {
    return err(
      `El importe supera el saldo de $${due.toLocaleString("es-AR")}.`,
      "AMOUNT_TOO_HIGH",
    );
  }

  const paid = parsePaidAt(body.paid_at);
  if ("error" in paid) return err(paid.error, "BAD_DATE");

  const methods = new Set(["efectivo", "transferencia", "mercadopago", "otro"]);
  const method = (body.method ?? "otro").trim().toLowerCase();
  if (!methods.has(method)) return err("Medio de pago inválido.", "BAD_METHOD");

  const partial = detailed && !prepaid ? amount < due : false;
  const recordedBy = (body.recorded_by ?? "").trim().slice(0, 80) || null;
  const idem =
    (body.idempotency_key ?? "").trim().slice(0, 120) ||
    `${license.id}:${amount}:${paid.iso.slice(0, 16)}:${partial ? "p" : unit + periods}`;

  if (idem) {
    try {
      const existing = await env.DB.prepare(
        `SELECT id, previous_expires_at, new_expires_at, extends_license, amount_ars
         FROM license_payments WHERE idempotency_key = ?1`,
      )
        .bind(idem)
        .first<{
          id: string;
          previous_expires_at: string | null;
          new_expires_at: string | null;
          extends_license: number;
          amount_ars: number;
        }>();
      if (existing) {
        const updated = await findLicense(env, key);
        const enriched = updated ? await enrichLicense(env, updated) : null;
        return json({
          ok: true,
          license_key: key,
          expires_at: enriched?.expires_at ?? existing.new_expires_at,
          previous_expires_at: existing.previous_expires_at,
          new_expires_at: existing.new_expires_at ?? enriched?.expires_at,
          last_paid_at: enriched?.last_paid_at ?? paid.iso,
          payment_id: existing.id,
          partial: !existing.extends_license,
          balance_ars: enriched?.balance_ars ?? null,
          payment_status: enriched?.payment_status ?? null,
          idempotent: true,
          message: "Ese pago ya estaba registrado (idempotencia).",
        });
      }
    } catch {
      /* sin columna idempotency_key hasta v29 */
    }
  }

  const dup = await env.DB.prepare(
    `SELECT id FROM license_payments
     WHERE license_id = ?1 AND amount_ars = ?2 AND substr(paid_at, 1, 16) = ?3`,
  )
    .bind(license.id, amount, paid.iso.slice(0, 16))
    .first<{ id: string }>();
  if (dup) {
    return err("Ese pago ya está registrado para esta licencia.", "DUPLICATE_PAYMENT", 409);
  }

  const now = new Date().toISOString();
  const paymentId = uuid();
  const note =
    [prepaid?.label ?? null, body.note?.trim() || null].filter(Boolean).join(" · ") || null;

  let expiresAt = license.expires_at;
  let previousExpires: string | null = license.expires_at;
  let periodStart: string | null = null;
  let periodEnd: string | null = null;
  let periodUnit: string | null = partial ? "none" : unit;
  let periodCount: number | null = partial ? 0 : periods;
  let billingDay = license.billing_anchor_day ?? null;
  let extendsLicense = 0;

  if (!partial) {
    const renewal = resolveRenewalExpiry({
      previousExpires: license.expires_at,
      periods,
      unit,
      paidAt: paid.iso,
      billingAnchorDay: license.billing_anchor_day,
    });
    expiresAt = renewal.new_expires_at;
    previousExpires = renewal.previous_expires_at;
    periodStart = renewal.period_start;
    periodEnd = renewal.period_end;
    billingDay = renewal.billing_anchor_day;
    extendsLicense = 1;
  }

  const balance = partial ? due - amount : 0;
  const newExpiresStored = partial ? license.expires_at : expiresAt;

  async function runPayBatch(withLedger: boolean): Promise<void> {
    const stmts = [
      withLedger
        ? env.DB.prepare(
            `INSERT INTO license_payments (
               id, license_id, amount_ars, paid_at, method, period_start, period_end, note, created_at,
               periods, period_unit, previous_expires_at, new_expires_at, extends_license, recorded_by, idempotency_key
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`,
          ).bind(
            paymentId,
            license.id,
            amount,
            paid.iso,
            method,
            periodStart,
            periodEnd,
            note,
            now,
            periodCount,
            periodUnit,
            previousExpires,
            newExpiresStored,
            extendsLicense,
            recordedBy,
            idem,
          )
        : env.DB.prepare(
            `INSERT INTO license_payments (
               id, license_id, amount_ars, paid_at, method, period_start, period_end, note, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
          ).bind(
            paymentId,
            license.id,
            amount,
            paid.iso,
            method,
            periodStart,
            periodEnd,
            note,
            now,
          ),
    ];
    if (partial) {
      stmts.push(
        env.DB.prepare(
          `UPDATE licenses SET last_paid_at = ?1, updated_at = ?1, balance_ars = ?2
           WHERE license_key = ?3`,
        ).bind(paid.iso, balance, key),
      );
    } else if (withLedger) {
      stmts.push(
        env.DB.prepare(
          `UPDATE licenses SET billing_type = 'monthly', expires_at = ?1,
           last_paid_at = ?2, updated_at = ?3, revoked = 0, balance_ars = 0,
           billing_anchor_day = ?4
           WHERE license_key = ?5`,
        ).bind(expiresAt, paid.iso, now, billingDay, key),
      );
    } else {
      stmts.push(
        env.DB.prepare(
          `UPDATE licenses SET billing_type = 'monthly', expires_at = ?1,
           last_paid_at = ?2, updated_at = ?3, revoked = 0, balance_ars = 0
           WHERE license_key = ?4`,
        ).bind(expiresAt, paid.iso, now, key),
      );
    }
    await env.DB.batch(stmts);
  }

  try {
    try {
      await runPayBatch(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (/UNIQUE|idempotency/i.test(msg)) {
        return err("Ese pago ya está registrado para esta licencia.", "DUPLICATE_PAYMENT", 409);
      }
      if (/no such column/i.test(msg)) {
        await runPayBatch(false);
      } else {
        throw e;
      }
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/UNIQUE|idempotency/i.test(msg)) {
      return err("Ese pago ya está registrado para esta licencia.", "DUPLICATE_PAYMENT", 409);
    }
    throw e;
  }

  const updated = await findLicense(env, key);
  const enriched = updated ? await enrichLicense(env, updated) : null;
  return json({
    ok: true,
    license_key: key,
    expires_at: enriched?.expires_at ?? expiresAt,
    previous_expires_at: previousExpires,
    new_expires_at: partial ? license.expires_at : expiresAt,
    period_start: periodStart,
    period_end: periodEnd,
    periods: periodCount,
    period_unit: periodUnit,
    last_paid_at: enriched?.last_paid_at ?? paid.iso,
    payment_id: paymentId,
    partial,
    balance_ars: enriched?.balance_ars ?? balance,
    payment_status: enriched?.payment_status ?? null,
    billing_anchor_day: billingDay,
    message: partial
      ? `Pago parcial. Queda un saldo de $${balance.toLocaleString("es-AR")}. El vencimiento no cambió.`
      : `Pago registrado${license.revoked ? " y licencia desbloqueada" : ""}. Vence el ${expiresAt ? new Date(expiresAt).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }) : "—"}.`,
  });
}

function parsePaidAt(raw: string | undefined): { iso: string; day: string } | { error: string } {
  const text = (raw ?? "").trim();
  const now = new Date();
  let date: Date;
  if (!text) date = now;
  else if (/^\d{4}-\d{2}-\d{2}$/.test(text)) date = new Date(`${text}T15:00:00.000Z`);
  else date = new Date(text);
  if (Number.isNaN(date.getTime())) return { error: "Fecha de pago inválida" };
  const art = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  if (art.format(date) > art.format(now)) return { error: "La fecha de pago no puede ser futura" };
  return { iso: date.toISOString(), day: art.format(date) };
}

function paymentPeriod(
  license: LicenseRow,
  startRaw: string | undefined,
  endRaw: string | undefined,
  grantedExpires: string | null,
  spanDays = 30,
): { start: string | null; end: string | null } {
  const start = (startRaw ?? "").trim();
  const end = (endRaw ?? "").trim();
  if (start || end) {
    return {
      start: start ? new Date(`${start}T15:00:00.000Z`).toISOString() : null,
      end: end ? new Date(`${end}T15:00:00.000Z`).toISOString() : null,
    };
  }
  if (grantedExpires) {
    const exp = new Date(grantedExpires);
    const from = new Date(exp);
    from.setUTCDate(from.getUTCDate() - spanDays);
    return { start: from.toISOString(), end: exp.toISOString() };
  }
  if (license.expires_at) {
    const exp = new Date(license.expires_at);
    const from = new Date(exp);
    from.setUTCDate(from.getUTCDate() - 30);
    return { start: from.toISOString(), end: exp.toISOString() };
  }
  return { start: null, end: null };
}

async function handleAdminUpdate(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as {
    license_key?: string;
    client_name?: string;
    client_phone?: string;
    buyer_note?: string;
    amount_ars?: number;
    plan?: Plan;
    max_devices?: number;
    billing?: "perpetual" | "monthly";
    months?: number;
    days?: number;
    /** Inicio del ciclo: recalcula expires_at = period_start + days/months. */
    period_start?: string;
    /** Vencimiento absoluto; tiene prioridad sobre period_start. */
    expires_at?: string;
    /** null/vacío = el del plan (Permanente 1.000), -1 = sin tope. Si no viene, no cambia. */
    max_products?: number | string | null;
    catalog_super?: boolean;
    /** desktop|web|null. Si no viene, no cambia. Permanente fuerza desktop. */
    modality?: string | null;
  };
  const key = body.license_key?.trim().toUpperCase();
  if (!key) return err("Falta license_key", "BAD_REQUEST");
  const license = await findLicense(env, key);
  if (!license) return err("Licencia no encontrada", "NOT_FOUND", 404);
  const parsedMax = parseMaxProducts(body.max_products);
  if ("error" in parsedMax) return err(parsedMax.error, "BAD_MAX_PRODUCTS");
  const maxProducts =
    parsedMax.value === undefined ? license.max_products ?? null : parsedMax.value;
  const catalogSuper =
    body.catalog_super === undefined ? (license.catalog_super ? 1 : 0) : body.catalog_super ? 1 : 0;
  const parsedModality = parseModality(body.modality);
  if (body.modality !== undefined && parsedModality === undefined) {
    return err("modality inválida (desktop|web|null)", "BAD_MODALITY");
  }

  let plan = (body.plan ?? license.plan) as Plan;
  if (plan !== "basic" && plan !== "pro" && plan !== "free") {
    return err("Plan inválido", "BAD_PLAN");
  }

  let billing =
    body.billing ??
    (license.billing_type === "monthly" ? "monthly" : "perpetual");
  if (body.billing != null && body.billing !== "perpetual" && body.billing !== "monthly") {
    return err("billing inválido (perpetual|monthly)", "BAD_BILLING");
  }
  if (plan === "free") billing = "perpetual";

  const maxDevices = body.max_devices ?? license.max_devices;
  if (maxDevices < 1 || maxDevices > 20) {
    return err("max_devices debe ser entre 1 y 20", "BAD_DEVICES");
  }

  const amount =
    plan === "free"
      ? 0
      : body.amount_ars ?? license.amount_ars ?? defaultAmount(plan, billing);

  const now = new Date().toISOString();
  const billingChanged = billing !== (license.billing_type ?? "perpetual");
  const wasFree = license.plan === "free";
  const hasDateOverride =
    (body.period_start != null && String(body.period_start).trim() !== "") ||
    (body.expires_at != null && String(body.expires_at).trim() !== "");
  const upgradingToMonthly =
    billing === "monthly" &&
    plan !== "free" &&
    (billingChanged || wasFree || !license.expires_at);

  let expiresAt: string | null = license.expires_at ?? null;
  let lastPaidAt: string | null = license.last_paid_at ?? null;
  let periodStartIso: string | null = null;

  if (billing === "perpetual" || plan === "free") {
    expiresAt = null;
    if (plan === "free") lastPaidAt = null;
  } else if (hasDateOverride) {
    // Admin ajusta inicio de ciclo o vencimiento (ej. dar clave hoy, ciclo desde oct 1).
    const resolved = resolveMonthlyExpiry({
      expires_at: body.expires_at,
      period_start: body.period_start,
      days: body.days,
      months: body.months,
      fromNow: false,
    });
    if ("error" in resolved) return err(resolved.error, "BAD_DATE");
    expiresAt = resolved.expiresAt;
    periodStartIso = resolved.periodStart;
    if (!lastPaidAt) lastPaidAt = now;
  } else if (upgradingToMonthly) {
    // Gratis/perpetual → mensual: arranca ciclo de 30 días (o days/months del body).
    const resolved = resolveMonthlyExpiry({
      days: body.days,
      months: body.months,
      fromNow: true,
    });
    if ("error" in resolved) return err(resolved.error, "BAD_DATE");
    expiresAt = resolved.expiresAt;
    lastPaidAt = now;
  }
  // Si ya era mensual con vence y no mandaron fechas, no tocar expires_at
  // (usar /admin/pay para renovar).

  await env.DB.prepare(
    `UPDATE licenses SET client_name = ?1, client_phone = ?2, buyer_note = ?3,
     amount_ars = ?4, plan = ?5, max_devices = ?6, billing_type = ?7,
     expires_at = ?8, last_paid_at = ?9, updated_at = ?10,
     max_products = ?12, catalog_super = ?13
     WHERE license_key = ?11`,
  )
    .bind(
      body.client_name !== undefined
        ? body.client_name.trim() || null
        : license.client_name ?? null,
      body.client_phone !== undefined
        ? body.client_phone.trim() || null
        : license.client_phone ?? null,
      body.buyer_note !== undefined
        ? body.buyer_note.trim() || null
        : license.buyer_note ?? null,
      amount,
      plan,
      maxDevices,
      billing,
      expiresAt,
      lastPaidAt,
      now,
      key,
      maxProducts,
      catalogSuper,
    )
    .run();

  if (isPermanentPaid({ billing_type: billing, plan })) {
    if (license.modality !== "desktop" || license.modality_source !== "admin") {
      await setLicenseModality(env, license.id, "desktop", "admin");
    }
  } else if (body.modality !== undefined && parsedModality !== undefined) {
    const prev = license.modality ?? null;
    if (prev !== parsedModality) {
      await setLicenseModality(env, license.id, parsedModality, "admin");
      await logLicenseChange(
        env,
        license.id,
        "modality_change",
        JSON.stringify({ from: prev, to: parsedModality }),
        null,
      );
    }
  }

  const updated = await findLicense(env, key);
  if (!updated) return err("Error al actualizar", "INTERNAL", 500);
  if ((license.expires_at ?? "") !== (expiresAt ?? "")) {
    await logLicenseChange(
      env,
      license.id,
      "manual_expiry_change",
      JSON.stringify({ from: license.expires_at, to: expiresAt, plan, billing }),
      null,
    );
  }
  return json({
    ok: true,
    license: await enrichLicense(env, updated),
    period_start: periodStartIso,
  });
}

async function handleAdminRevoke(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as { license_key?: string };
  const key = body.license_key?.trim().toUpperCase();
  if (!key) return err("Falta license_key", "BAD_REQUEST");
  await env.DB.prepare(
    "UPDATE licenses SET revoked = 1, updated_at = ?1 WHERE license_key = ?2",
  )
    .bind(new Date().toISOString(), key)
    .run();
  return json({ ok: true, revoked: key });
}

async function handleAdminUnrevoke(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as { license_key?: string };
  const key = body.license_key?.trim().toUpperCase();
  if (!key) return err("Falta license_key", "BAD_REQUEST");
  await env.DB.prepare(
    "UPDATE licenses SET revoked = 0, updated_at = ?1 WHERE license_key = ?2",
  )
    .bind(new Date().toISOString(), key)
    .run();
  return json({ ok: true, unrevoked: key });
}

async function handleAdminDelete(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as { license_key?: string };
  const key = body.license_key?.trim().toUpperCase();
  if (!key) return err("Falta license_key", "BAD_REQUEST");

  const license = await findLicense(env, key);
  if (!license) return err("Licencia no encontrada", "NOT_FOUND", 404);

  // Todo lo que cuelga de la licencia: con foreign keys activas, si queda algo el DELETE falla.
  const dependents = [
    "license_payments",
    "activations",
    "portal_snapshots",
    "workshop_portal_snapshots",
    "menu_portal_snapshots",
    "menu_portal_orders",
    "menu_portal_mp_credentials",
    "menu_portal_photos",
    "menu_portal_tables",
    "menu_portal_table_requests",
    "menu_portal_waiters",
    "menu_portal_floor",
    "menu_portal_waiter_commands",
    // Desde v29: el historial de cambios apunta a la licencia. Si queda una fila, el DELETE falla.
    "license_change_log",
  ];
  for (const table of dependents) {
    try {
      await env.DB.prepare(`DELETE FROM ${table} WHERE license_id = ?1`).bind(license.id).run();
    } catch (e) {
      // Tabla que todavía no existe en esta base: no hay nada que borrar.
      if (!/no such table/i.test(String(e))) throw e;
    }
  }
  await env.DB.prepare("UPDATE accounts SET license_id = NULL, license_key = NULL WHERE license_id = ?1")
    .bind(license.id)
    .run();
  for (const sql of [
    "UPDATE sellers SET license_id = NULL WHERE license_id = ?1",
    "UPDATE ml_orders SET license_id = NULL WHERE license_id = ?1",
  ]) {
    try {
      await env.DB.prepare(sql).bind(license.id).run();
    } catch (e) {
      if (!/no such table|no such column/i.test(String(e))) throw e;
    }
  }
  await env.DB.prepare("DELETE FROM licenses WHERE id = ?1").bind(license.id).run();

  return json({ ok: true, deleted: key });
}

interface LicenseDevice {
  machine_id: string;
  device_name: string | null;
  activated_at: string;
  app_version: string | null;
  /** reported = la PC la mandó al validar (1.3.11+). first_open = la de la primera apertura, aproximada. */
  app_version_source: "reported" | "first_open" | null;
  last_seen_at: string | null;
  /** web = activación web-<accountId>; desktop = PC. */
  surface: "desktop" | "web";
}

function maskMachineId(id: string): string {
  return id.length <= 10 ? id : `${id.slice(0, 6)}…${id.slice(-4)}`;
}

/** PCs de cada licencia. Sin versión informada, cae a la de app_open_events (primera apertura). */
async function devicesByLicense(env: Env): Promise<Map<string, LicenseDevice[]>> {
  type Row = {
    id: string;
    license_id: string;
    machine_id: string;
    device_name: string | null;
    activated_at: string;
    app_version?: string | null;
    last_seen_at?: string | null;
    open_version: string | null;
  };
  let rows: Row[];
  try {
    rows =
      (
        await env.DB.prepare(
          `SELECT a.id, a.license_id, a.machine_id, a.device_name, a.activated_at,
                  a.app_version, a.last_seen_at,
                  (SELECT o.app_version FROM app_open_events o
                    WHERE o.machine_id = a.machine_id LIMIT 1) AS open_version
           FROM activations a`,
        ).all<Row>()
      ).results ?? [];
  } catch {
    rows =
      (
        await env.DB.prepare(
          `SELECT a.id, a.license_id, a.machine_id, a.device_name, a.activated_at,
                  (SELECT o.app_version FROM app_open_events o
                    WHERE o.machine_id = a.machine_id LIMIT 1) AS open_version
           FROM activations a`,
        ).all<Row>()
      ).results ?? [];
  }
  const map = new Map<string, LicenseDevice[]>();
  for (const r of rows) {
    const reported = r.app_version?.trim() || null;
    const first = r.open_version?.trim() || null;
    const device: LicenseDevice = {
      machine_id: maskMachineId(r.machine_id),
      device_name: r.device_name,
      activated_at: r.activated_at,
      app_version: reported ?? first,
      app_version_source: reported ? "reported" : first ? "first_open" : null,
      last_seen_at: r.last_seen_at ?? null,
      surface: r.machine_id.startsWith("web-") ? "web" : "desktop",
    };
    const list = map.get(r.license_id);
    if (list) list.push(device);
    else map.set(r.license_id, [device]);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.activated_at.localeCompare(b.activated_at));
  }
  return map;
}

async function handleAdminList(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const url = new URL(req.url);
  const filter = url.searchParams.get("filter") ?? "all";
  const pay = url.searchParams.get("pay") ?? "";
  const plan = url.searchParams.get("plan") ?? "";
  const paidMonth = url.searchParams.get("paid_month") === "1";
  const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
  const limit = Math.min(500, Math.max(1, parseInt(url.searchParams.get("limit") ?? "200", 10)));

  let rows: { results?: LicenseRow[] };
  try {
    rows = await env.DB.prepare(
      `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
              billing_type, expires_at, client_name, client_phone, amount_ars,
              last_paid_at, updated_at, balance_ars, max_products, catalog_super,
              modality, modality_source, modality_set_at
       FROM licenses ORDER BY created_at DESC LIMIT ?1`,
    )
      .bind(limit)
      .all<LicenseRow>();
  } catch {
    rows = await env.DB.prepare(
      `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
              billing_type, expires_at, client_name, client_phone, amount_ars,
              last_paid_at, updated_at, balance_ars, max_products, catalog_super
       FROM licenses ORDER BY created_at DESC LIMIT ?1`,
    )
      .bind(limit)
      .all<LicenseRow>();
  }

  const sellerCodes = await sellerCodesByLicense(env.DB);
  const devices = await devicesByLicense(env);
  let items = await Promise.all(
    (rows.results ?? []).map(async (r) => {
      const deviceList = devices.get(r.id) ?? [];
      const hasPc = deviceList.some((d) => d.surface === "desktop");
      const hasWeb = deviceList.some((d) => d.surface === "web");
      const lastOf = (surface: "desktop" | "web") =>
        deviceList
          .filter((d) => d.surface === surface && d.last_seen_at)
          .map((d) => d.last_seen_at as string)
          .sort()
          .at(-1) ?? null;
      return {
        ...(await enrichLicense(env, r)),
        seller_code: sellerCodes.get(r.id) ?? null,
        devices: deviceList,
        effective_modality: effectiveModality(r),
        dual_use: hasPc && hasWeb,
        last_pc_seen: lastOf("desktop"),
        last_web_seen: lastOf("web"),
      };
    }),
  );

  if (filter === "recurring") {
    items = items.filter(
      (it) =>
        it.billing_type === "monthly" &&
        !it.revoked &&
        it.plan !== "free" &&
        (it.status === "active" || it.status === "expiring"),
    );
  } else if (filter === "modality_review") {
    items = items.filter(
      (it) => it.modality_source === "manual_review" || (it.dual_use && !it.modality),
    );
  } else if (filter !== "all") {
    items = items.filter((it) => it.status === filter);
  }
  if (pay === "open") {
    items = items.filter(
      (it) =>
        it.status !== "expired" &&
        (it.payment_status === "pending" || it.payment_status === "partial"),
    );
  } else if (pay === "overdue") {
    const nowMs = Date.now();
    items = items.filter(
      (it) =>
        it.billing_type === "monthly" &&
        !!it.expires_at &&
        new Date(it.expires_at).getTime() < nowMs &&
        (it.balance_ars ?? 0) > 0,
    );
  } else if (pay) {
    items = items.filter((it) => it.payment_status === pay);
  }
  if (plan) {
    items = items.filter((it) => it.plan === plan);
  }
  if (paidMonth) {
    const range = artMonthRange();
    const paidRows = await env.DB.prepare(
      `SELECT DISTINCT license_id FROM license_payments
       WHERE paid_at >= ?1 AND paid_at < ?2`,
    )
      .bind(range.start, range.end)
      .all<{ license_id: string }>();
    const ids = new Set((paidRows.results ?? []).map((r) => r.license_id));
    items = items.filter((it) => ids.has(it.id));
  }
  if (q) {
    items = items.filter((it) => {
      const hay = [
        it.license_key,
        it.client_name,
        it.client_phone,
        it.buyer_note,
        it.seller_code,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  return json({ ok: true, licenses: items });
}

async function handleSellerCheck(req: Request, env: Env): Promise<Response> {
  const code = normalizeSellerCode(new URL(req.url).searchParams.get("code"));
  const seller = code ? await findActiveSeller(env.DB, code) : null;
  if (!seller) return err("Ese código de vendedor no existe. Revisalo o dejalo vacío.", "SELLER_NOT_FOUND", 404);
  return json({ ok: true, code: seller.code, name: sellerPublicName(seller) });
}

/** «Recomendá WalQo»: el código del comercio dueño de la licencia y cuántos meses lleva ganados. */
async function handleReferral(req: Request, env: Env): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { license_key?: string } | null;
  const key = body?.license_key?.trim().toUpperCase();
  if (!key) return err("Iniciá sesión con tu cuenta WalQo para tener tu código.", "NO_LICENSE");
  const license = await findLicense(env, key);
  if (!license || license.revoked) return err("No encontramos tu licencia. Escribinos por WhatsApp.", "NOT_FOUND", 404);
  const account = await env.DB.prepare("SELECT business_name, name FROM accounts WHERE license_id = ?1 LIMIT 1")
    .bind(license.id)
    .first<{ business_name: string | null; name: string | null }>();
  const businessName = account?.business_name || license.client_name || account?.name || "";
  try {
    return json({ ok: true, ...(await referralForLicense(env.DB, license, businessName)) });
  } catch (e) {
    return err((e as Error).message, "REFERRAL_FAILED", 500);
  }
}

async function handleSellerSignup(req: Request, env: Env): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { name?: string; phone?: string; model?: string } | null;
  if (!body) return err("JSON inválido", "BAD_JSON");
  const ip = req.headers.get("cf-connecting-ip") ?? "unknown";
  const res = await signupSellerFromWeb(env.DB, body, ip);
  if (!res.ok) return err(res.message, "BAD_SELLER", res.status);
  return json(res);
}

async function handleAdminSellers(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const month = new URL(req.url).searchParams.get("month");
  return json({ ok: true, ...(await sellerReport(env.DB, month)) });
}

async function handleAdminSellerSave(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const res = await saveSeller(env.DB, (await req.json()) as Parameters<typeof saveSeller>[1]);
  if (!res.ok) return err(res.message, "BAD_SELLER");
  return json(res);
}

async function handleAdminSellerAssign(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const body = (await req.json()) as { license_key?: string; seller_code?: string };
  const key = body.license_key?.trim().toUpperCase();
  if (!key) return err("Falta license_key", "BAD_REQUEST");
  const license = await findLicense(env, key);
  if (!license) return err("Licencia no encontrada", "NOT_FOUND", 404);
  let code: string | null = null;
  if ((body.seller_code ?? "").trim()) {
    code = normalizeSellerCode(body.seller_code);
    const seller = code ? await findActiveSeller(env.DB, code) : null;
    if (!seller) return err("Ese código de vendedor no existe o está pausado.", "SELLER_NOT_FOUND", 404);
  }
  const now = new Date().toISOString();
  try {
    await env.DB.prepare(
      "UPDATE licenses SET seller_code = ?1, seller_linked_at = ?4, updated_at = ?2 WHERE id = ?3",
    )
      .bind(code, now, license.id, code ? now : null)
      .run();
  } catch {
    await env.DB.prepare("UPDATE licenses SET seller_code = ?1, updated_at = ?2 WHERE id = ?3")
      .bind(code, now, license.id)
      .run();
  }
  return json({ ok: true, license_key: key, seller_code: code });
}

function resolveStatsRange(url: URL): {
  start: string;
  end: string;
  label: string;
  preset: string;
  series_days: number;
} {
  const preset = (url.searchParams.get("range") ?? "month").trim().toLowerCase();
  const now = new Date();
  const today = artDay(now);
  if (preset === "7d") {
    const startDay = shiftArtDay(today, -6);
    return {
      start: startDay + "T03:00:00.000Z",
      end: shiftArtDay(today, 1) + "T03:00:00.000Z",
      label: "Últimos 7 días",
      preset,
      series_days: 7,
    };
  }
  if (preset === "30d") {
    const startDay = shiftArtDay(today, -29);
    return {
      start: startDay + "T03:00:00.000Z",
      end: shiftArtDay(today, 1) + "T03:00:00.000Z",
      label: "Últimos 30 días",
      preset,
      series_days: 30,
    };
  }
  if (preset === "90d") {
    const startDay = shiftArtDay(today, -89);
    return {
      start: startDay + "T03:00:00.000Z",
      end: shiftArtDay(today, 1) + "T03:00:00.000Z",
      label: "Últimos 90 días",
      preset,
      series_days: 90,
    };
  }
  if (preset === "prev_month") {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Argentina/Buenos_Aires",
      year: "numeric",
      month: "2-digit",
    }).formatToParts(now);
    const year = Number(parts.find((p) => p.type === "year")?.value);
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const start = new Date(Date.UTC(year, month - 2, 1, 3, 0, 0));
    const end = new Date(Date.UTC(year, month - 1, 1, 3, 0, 0));
    const label = new Intl.DateTimeFormat("es-AR", {
      timeZone: "America/Argentina/Buenos_Aires",
      month: "long",
      year: "numeric",
    }).format(new Date(Date.UTC(year, month - 2, 15)));
    return { start: start.toISOString(), end: end.toISOString(), label, preset, series_days: 31 };
  }
  if (preset === "custom") {
    const from = (url.searchParams.get("from") ?? "").trim();
    const to = (url.searchParams.get("to") ?? "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) && from <= to) {
      const endExclusive = shiftArtDay(to, 1);
      const days =
        Math.round(
          (new Date(to + "T15:00:00.000Z").getTime() - new Date(from + "T15:00:00.000Z").getTime()) /
            86_400_000,
        ) + 1;
      return {
        start: from + "T03:00:00.000Z",
        end: endExclusive + "T03:00:00.000Z",
        label: `${from} → ${to}`,
        preset,
        series_days: Math.min(120, Math.max(1, days)),
      };
    }
  }
  const month = artMonthRange(now);
  return { ...month, preset: "month", series_days: 31 };
}

async function handleAdminStats(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const url = new URL(req.url);
  const range = resolveStatsRange(url);

  const rows = await env.DB.prepare(
    `SELECT id, license_key, plan, max_devices, buyer_note, created_at, revoked,
            billing_type, expires_at, client_name, client_phone, amount_ars,
            last_paid_at, updated_at, balance_ars
     FROM licenses`,
  ).all<LicenseRow>();

  const all = await Promise.all((rows.results ?? []).map((r) => enrichLicense(env, r)));
  const monthly = all.filter((l) => l.billing_type === "monthly" && !l.revoked);
  const mrr = monthly
    .filter((l) => l.status === "active" || l.status === "expiring")
    .reduce((s, l) => s + (l.amount_ars ?? defaultAmount(l.plan)), 0);

  const [github, trials, opens, accountsRow, freeLicensesRow] = await Promise.all([
    fetchGithubDownloads(env),
    trialStats(env),
    openStats(env),
    env.DB.prepare(
      "SELECT COUNT(*) as c FROM accounts WHERE verified = 1",
    ).first<{ c: number }>(),
    env.DB.prepare(
      "SELECT COUNT(*) as c FROM licenses WHERE plan = 'free' AND revoked = 0",
    ).first<{ c: number }>(),
  ]);

  const [collectedRow, renewalsRow, newLicensesRow, newAccountsRow] = await Promise.all([
    env.DB.prepare(
      `SELECT COALESCE(SUM(amount_ars), 0) as s FROM license_payments
       WHERE paid_at >= ?1 AND paid_at < ?2`,
    )
      .bind(range.start, range.end)
      .first<{ s: number }>(),
    env.DB.prepare(
      `SELECT COUNT(*) as c, COALESCE(SUM(amount_ars), 0) as s
       FROM license_payments
       WHERE paid_at >= ?1 AND paid_at < ?2
         AND ifnull(extends_license, 1) = 1`,
    )
      .bind(range.start, range.end)
      .first<{ c: number; s: number }>(),
    env.DB.prepare(
      `SELECT COUNT(*) as c FROM licenses
       WHERE created_at >= ?1 AND created_at < ?2
         AND billing_type = 'monthly' AND plan != 'free'`,
    )
      .bind(range.start, range.end)
      .first<{ c: number }>(),
    env.DB.prepare(
      `SELECT COUNT(*) as c FROM accounts
       WHERE verified = 1 AND verified_at IS NOT NULL
         AND verified_at >= ?1 AND verified_at < ?2`,
    )
      .bind(range.start, range.end)
      .first<{ c: number }>(),
  ]);

  const billable = all.filter((l) => l.billing_type === "monthly" && l.plan !== "free");
  const pendingRows = billable.filter(
    (l) => !l.revoked && l.status !== "expired" && (l.balance_ars ?? 0) > 0,
  );
  const overdueRows = billable.filter(
    (l) => !!l.expires_at && new Date(l.expires_at).getTime() < Date.now() && (l.balance_ars ?? 0) > 0,
  );
  const expiringRows = billable.filter((l) => !l.revoked && l.status === "expiring");
  const brief = (rows: LicenseListItem[]) =>
    rows.slice(0, 8).map((l) => ({
      license_key: l.license_key,
      client_name: l.client_name,
      client_phone: l.client_phone,
      amount_due_ars: l.amount_due_ars,
      balance_ars: l.balance_ars,
      expires_at: l.expires_at,
      status: l.status,
      payment_status: l.payment_status,
    }));

  return json({
    ok: true,
    stats: {
      total: all.length,
      active_monthly: monthly.filter((l) => l.status === "active").length,
      expiring_soon: monthly.filter((l) => l.status === "expiring").length,
      expired: monthly.filter((l) => l.status === "expired").length,
      revoked: all.filter((l) => l.revoked).length,
      perpetual: all.filter((l) => l.status === "perpetual").length,
      free_licenses: freeLicensesRow?.c ?? 0,
      accounts_verified: accountsRow?.c ?? 0,
      estimated_mrr_ars: mrr,
      range: {
        preset: range.preset,
        label: range.label,
        start: range.start,
        end: range.end,
      },
      sources: {
        estimated_mrr_ars:
          "Suma de amount_ars de licencias monthly activas o por vencer (≤7 días). Estimado, no prorrateado.",
        collected_range_ars: "SUM(license_payments.amount_ars) en el rango elegido (hora ART).",
        pending_ars: "balance_ars > 0 en monthly no vencidas ni revocadas.",
        overdue_ars: "balance_ars > 0 con expires_at pasado.",
        github_downloads: "API de GitHub Releases (descargas del instalador ≠ instalaciones).",
        trials_converted:
          "trial_events cuya machine_id también aparece en activations (no implica plan pago).",
        retention: null,
        retention_note: "Retención/churn por cohorte no disponible todavía.",
        incomplete_history:
          "Pagos anteriores a license_payments (v12) no se reconstruyen.",
      },
      period: {
        renewals_count: renewalsRow?.c ?? 0,
        renewals_ars: renewalsRow?.s ?? 0,
        new_monthly_licenses: newLicensesRow?.c ?? 0,
        new_accounts: newAccountsRow?.c ?? 0,
        sources: {
          renewals_count:
            "license_payments en el rango con extends_license=1 (o null = renovación completa).",
          new_monthly_licenses: "licenses.created_at en el rango, monthly y no free.",
          new_accounts: "accounts.verified_at en el rango (cuentas verificadas).",
        },
      },
      finance: {
        month_label: range.label,
        collected_month_ars: collectedRow?.s ?? 0,
        collected_range_ars: collectedRow?.s ?? 0,
        pending_ars: pendingRows.reduce((s, l) => s + (l.balance_ars ?? 0), 0),
        pending_count: pendingRows.length,
        overdue_ars: overdueRows.reduce((s, l) => s + (l.balance_ars ?? 0), 0),
        overdue_count: overdueRows.length,
        expiring_count: expiringRows.length,
        expiring_ars: expiringRows.reduce(
          (s, l) => s + (l.amount_ars ?? defaultAmount(l.plan)),
          0,
        ),
        recurring_active_ars: mrr,
      },
      attention: {
        expiring: brief(expiringRows),
        overdue: brief(overdueRows),
        pending: brief(pendingRows),
        blocked: brief(all.filter((l) => l.revoked)),
      },
      series: await analyticsSeries(env, Math.max(90, range.series_days)),
      demo: {
        github_downloads_total: github.total,
        github_downloads_releases: github.releases_with_installer,
        github_downloads_status: github.status,
        github_downloads_error: github.error ?? null,
        github_downloads_at: github.fetched_at,
        github_downloads_by_version: github.by_version,
        app_opens_total: opens.opens_total,
        app_opens_last_7d: opens.opens_last_7d,
        trials_total: trials.trials_total,
        trials_last_7d: trials.trials_last_7d,
        trials_converted: trials.trials_converted,
        trials_not_converted: Math.max(0, trials.trials_total - trials.trials_converted),
        conversion_pct: trials.conversion_pct,
      },
      // F1.6: segmentación por rubro, modalidad, adquisición y eventos de ciclo de vida
      growth: await growthStats(env, range.start, range.end),
    },
  });
}

/** F1.6: Estadísticas de crecimiento: segmentación rubro/modalidad/adquisición + eventos de activación. */
async function growthStats(
  env: Env,
  rangeStart: string,
  rangeEnd: string,
): Promise<Record<string, unknown>> {
  try {
    const [rubroRows, modalityRows, sourceRows, eventRows, firstSaleRow, trialsByModality] = await Promise.all([
      // Trials por rubro
      env.DB.prepare(
        `SELECT coalesce(rubro, 'desconocido') as k, COUNT(*) as c
         FROM trial_events
         WHERE rubro IS NOT NULL
         GROUP BY rubro ORDER BY c DESC`,
      ).all<{ k: string; c: number }>(),
      // Trials por modalidad
      env.DB.prepare(
        `SELECT coalesce(modality, 'desconocido') as k, COUNT(*) as c
         FROM trial_events
         WHERE modality IS NOT NULL
         GROUP BY modality`,
      ).all<{ k: string; c: number }>(),
      // Trials por fuente de adquisición
      env.DB.prepare(
        `SELECT coalesce(acquisition_source, 'directo') as k, COUNT(*) as c
         FROM trial_events
         GROUP BY acquisition_source ORDER BY c DESC LIMIT 20`,
      ).all<{ k: string; c: number }>(),
      // Eventos de ciclo de vida en el rango
      env.DB.prepare(
        `SELECT event_name, COUNT(*) as c
         FROM app_events
         WHERE created_at >= ?1 AND created_at < ?2
         GROUP BY event_name ORDER BY c DESC`,
      ).bind(rangeStart, rangeEnd).all<{ event_name: string; c: number }>(),
      // Comercios con al menos una primera venta (all-time)
      env.DB.prepare(
        `SELECT COUNT(DISTINCT machine_id) as c FROM app_events
         WHERE event_name = 'first_sale_completed'`,
      ).first<{ c: number }>(),
      // Desglose trials activos por modalidad (con expires_at calculado)
      env.DB.prepare(
        `SELECT coalesce(modality, 'desconocido') as modality, COUNT(*) as c
         FROM trial_events
         WHERE NOT EXISTS (SELECT 1 FROM activations a WHERE a.machine_id = trial_events.machine_id)
         GROUP BY modality`,
      ).all<{ modality: string; c: number }>(),
    ]);

    // Calcular trials activos/expirados en JS (expires_at se calcula con trialLengthDays)
    const allTrials = await env.DB.prepare(
      "SELECT machine_id, started_at FROM trial_events ORDER BY started_at DESC",
    ).all<{ machine_id: string; started_at: string }>();

    const nowSec = Math.floor(Date.now() / 1000);
    let trialsActive = 0;
    let trialsExpired = 0;
    let trialsExpiringSoon = 0; // en los próximos 7 días
    for (const t of allTrials.results ?? []) {
      const startMs = new Date(t.started_at).getTime();
      const expSec = trialExpiresAtSec(startMs);
      if (expSec < nowSec) trialsExpired++;
      else {
        trialsActive++;
        if (expSec - nowSec < 7 * 86_400) trialsExpiringSoon++;
      }
    }

    return {
      trials_active: trialsActive,
      trials_expired: trialsExpired,
      trials_expiring_soon: trialsExpiringSoon,
      by_rubro: Object.fromEntries((rubroRows.results ?? []).map((r) => [r.k, r.c])),
      by_modality: Object.fromEntries((modalityRows.results ?? []).map((r) => [r.k, r.c])),
      by_acquisition_source: Object.fromEntries((sourceRows.results ?? []).map((r) => [r.k, r.c])),
      events_range: Object.fromEntries((eventRows.results ?? []).map((r) => [r.event_name, r.c])),
      first_sale_total: firstSaleRow?.c ?? 0,
      trials_not_converted_by_modality: Object.fromEntries(
        (trialsByModality.results ?? []).map((r) => [r.modality, r.c]),
      ),
      note: "trials_converted ≠ payment_confirmed. Ver events_range.payment_confirmed para pagos reales registrados.",
    };
  } catch {
    // Columnas de F1.5 todavía no migradas → degradar graciosamente
    return { note: "Migración v32 pendiente: datos de segmentación no disponibles aún." };
  }
}

function fillDays(
  rows: Array<{ day: string; c: number }>,
  days: number,
): Array<{ day: string; count: number }> {
  const map = new Map(rows.map((r) => [String(r.day).slice(0, 10), Number(r.c) || 0]));
  const out: Array<{ day: string; count: number }> = [];
  let cursor = artDay(new Date());
  const keys: string[] = [];
  for (let i = 0; i < days; i++) {
    keys.unshift(cursor);
    cursor = shiftArtDay(cursor, -1);
  }
  for (const key of keys) out.push({ day: key, count: map.get(key) ?? 0 });
  return out;
}

function artDay(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function shiftArtDay(yyyyMmDd: string, delta: number): string {
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 15));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return artDay(dt);
}

function compareWindow(
  series: Array<{ day: string; count: number }>,
  window: number,
  oldestDay: string | null,
): { current: number; previous: number | null } {
  const current = series.slice(-window).reduce((s, p) => s + p.count, 0);
  const prev = series.slice(-window * 2, -window);
  if (!oldestDay || prev.length < window || oldestDay > prev[0].day) {
    return { current, previous: null };
  }
  return { current, previous: prev.reduce((s, p) => s + p.count, 0) };
}

/** Series reales para la analítica. Sin días inventados de descargas. */
async function analyticsSeries(env: Env, days = 90): Promise<Record<string, unknown> | null> {
  try {
    const span = Math.min(120, Math.max(7, days));
    const since = shiftArtDay(artDay(new Date()), -(span - 1)) + "T03:00:00.000Z";
    const [installs, accounts, undatedAccounts, oldestOpen, activeRow, payDays, payMonths, recentPays] =
      await Promise.all([
      env.DB.prepare(
        `SELECT date(first_opened_at, '-3 hours') as day, COUNT(*) as c
         FROM app_open_events
         WHERE first_opened_at >= ?1
         GROUP BY day`,
      ).bind(since).all<{ day: string; c: number }>(),
      env.DB.prepare(
        `SELECT date(verified_at, '-3 hours') as day, COUNT(*) as c
         FROM accounts
         WHERE verified = 1 AND verified_at IS NOT NULL AND verified_at >= ?1
         GROUP BY day`,
      ).bind(since).all<{ day: string; c: number }>(),
      env.DB.prepare(
        `SELECT
           SUM(CASE WHEN verified = 1 AND verified_at IS NULL THEN 1 ELSE 0 END) as c,
           MIN(CASE WHEN verified = 1 THEN date(verified_at, '-3 hours') END) as oldest
         FROM accounts`,
      ).first<{ c: number; oldest: string | null }>(),
      env.DB.prepare("SELECT MIN(date(first_opened_at, '-3 hours')) as d FROM app_open_events").first<{ d: string | null }>(),
      env.DB.prepare(
        `SELECT
           SUM(CASE WHEN last_opened_at >= ?1 THEN 1 ELSE 0 END) as d7,
           SUM(CASE WHEN last_opened_at >= ?2 THEN 1 ELSE 0 END) as d30,
           SUM(CASE WHEN last_opened_at >= ?3 THEN 1 ELSE 0 END) as d90
         FROM app_open_events`,
      )
        .bind(
          shiftArtDay(artDay(new Date()), -6) + "T03:00:00.000Z",
          shiftArtDay(artDay(new Date()), -29) + "T03:00:00.000Z",
          since,
        )
        .first<{ d7: number; d30: number; d90: number }>(),
      env.DB.prepare(
        `SELECT date(paid_at, '-3 hours') as day,
                SUM(amount_ars) as amount,
                COUNT(*) as c,
                COUNT(DISTINCT license_id) as licenses
         FROM license_payments
         WHERE paid_at >= ?1
         GROUP BY day`,
      ).bind(since).all<{ day: string; amount: number; c: number; licenses: number }>(),
      env.DB.prepare(
        `SELECT substr(date(paid_at, '-3 hours'), 1, 7) as month,
                SUM(amount_ars) as amount, COUNT(*) as c
         FROM license_payments GROUP BY month ORDER BY month`,
      ).all<{ month: string; amount: number; c: number }>(),
      env.DB.prepare(
        `SELECT p.amount_ars, p.paid_at, p.method, p.note, p.id, l.client_name
         FROM license_payments p
         JOIN licenses l ON l.id = p.license_id
         ORDER BY p.paid_at DESC LIMIT 12`,
      ).all(),
    ]);
    const paidWindows = await env.DB.prepare(
      `SELECT
         COUNT(DISTINCT CASE WHEN paid_at >= ?1 THEN license_id END) as l7,
         COUNT(DISTINCT CASE WHEN paid_at >= ?2 THEN license_id END) as l30,
         COUNT(DISTINCT CASE WHEN paid_at >= ?3 THEN license_id END) as l90,
         COALESCE(SUM(CASE WHEN paid_at >= ?1 THEN amount_ars END), 0) as a7,
         COALESCE(SUM(CASE WHEN paid_at >= ?2 THEN amount_ars END), 0) as a30,
         COALESCE(SUM(CASE WHEN paid_at >= ?3 THEN amount_ars END), 0) as a90
       FROM license_payments`,
    )
      .bind(
        shiftArtDay(artDay(new Date()), -6) + "T03:00:00.000Z",
        shiftArtDay(artDay(new Date()), -29) + "T03:00:00.000Z",
        since,
      )
      .first<{ l7: number; l30: number; l90: number; a7: number; a30: number; a90: number }>();
    const installSeries = fillDays(installs.results ?? [], span);
    const accountSeries = fillDays(accounts.results ?? [], span);
    const oldest = oldestOpen?.d ? String(oldestOpen.d).slice(0, 10) : null;
    const paySeries = fillDays(
      (payDays.results ?? []).map((r) => ({ day: r.day, c: Number(r.amount) || 0 })),
      span,
    );
    return {
      timezone: "America/Argentina/Buenos_Aires",
      installs: installSeries,
      accounts: accountSeries,
      accounts_without_date: Number(undatedAccounts?.c) || 0,
      downloads_daily: null,
      active_machines: {
        d7: Number(activeRow?.d7) || 0,
        d30: Number(activeRow?.d30) || 0,
        d90: Number(activeRow?.d90) || 0,
      },
      installs_compare: {
        d7: compareWindow(installSeries, 7, oldest),
        d30: compareWindow(installSeries, 30, oldest),
        d90: compareWindow(installSeries, 90, oldest),
      },
      accounts_compare: {
        d7: compareWindow(accountSeries, 7, undatedAccounts?.oldest ?? null),
        d30: compareWindow(accountSeries, 30, undatedAccounts?.oldest ?? null),
        d90: compareWindow(accountSeries, 90, undatedAccounts?.oldest ?? null),
      },
      collected_by_day: paySeries,
      payments_by_month: (payMonths.results ?? []).map((r) => ({
        month: r.month,
        amount: Number(r.amount) || 0,
        count: Number(r.c) || 0,
      })),
      paid_licenses_by_day: (payDays.results ?? []).map((r) => ({
        day: r.day,
        licenses: Number(r.licenses) || 0,
        payments: Number(r.c) || 0,
      })),
      recent_payments: recentPays.results ?? [],
      paid_windows: {
        d7: { licenses: Number(paidWindows?.l7) || 0, amount: Number(paidWindows?.a7) || 0 },
        d30: { licenses: Number(paidWindows?.l30) || 0, amount: Number(paidWindows?.a30) || 0 },
        d90: { licenses: Number(paidWindows?.l90) || 0, amount: Number(paidWindows?.a90) || 0 },
      },
      fetched_at: new Date().toISOString(),
    };
  } catch (error) {
    console.error("analyticsSeries", error);
    return null;
  }
}

const PAYMENT_SELECT = `p.id, p.amount_ars, p.paid_at, p.method, p.period_start, p.period_end, p.note,
  p.created_at, p.periods, p.period_unit, p.previous_expires_at, p.new_expires_at,
  p.extends_license, p.recorded_by, p.idempotency_key`;

async function handleAdminPayments(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const url = new URL(req.url);
  const key = url.searchParams.get("license_key")?.trim().toUpperCase() ?? "";
  if (!key) {
    const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get("limit") ?? "80", 10)));
    const rows = await env.DB.prepare(
      `SELECT ${PAYMENT_SELECT},
              l.license_key, l.client_name, l.client_phone
       FROM license_payments p
       JOIN licenses l ON l.id = p.license_id
       ORDER BY p.paid_at DESC
       LIMIT ?1`,
    )
      .bind(limit)
      .all();
    return json({
      ok: true,
      payments: rows.results ?? [],
      sources: { payments: "license_payments (desde schema-migration-v12; columnas nuevas desde v29)" },
    });
  }
  const license = await findLicense(env, key);
  if (!license) return err("Licencia no encontrada", "NOT_FOUND", 404);
  const enriched = await enrichLicense(env, license);
  const rows = await env.DB.prepare(
    `SELECT id, amount_ars, paid_at, method, period_start, period_end, note, created_at,
            periods, period_unit, previous_expires_at, new_expires_at, extends_license, recorded_by
     FROM license_payments WHERE license_id = ?1 ORDER BY paid_at DESC, created_at DESC`,
  )
    .bind(license.id)
    .all();
  return json({
    ok: true,
    license: enriched,
    payments: rows.results ?? [],
  });
}

async function logLicenseChange(
  env: Env,
  licenseId: string,
  action: string,
  detail: string,
  recordedBy: string | null,
): Promise<void> {
  try {
    await env.DB.prepare(
      `INSERT INTO license_change_log (id, license_id, action, detail, recorded_by, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    )
      .bind(uuid(), licenseId, action, detail.slice(0, 2000), recordedBy, new Date().toISOString())
      .run();
  } catch {
    /* tabla v29 opcional hasta migrar */
  }
}

async function handleAdminClient(req: Request, env: Env): Promise<Response> {
  const denied = requireAdmin(req, env);
  if (denied) return denied;
  const url = new URL(req.url);
  const key = (url.searchParams.get("license_key") ?? url.pathname.split("/").pop() ?? "")
    .trim()
    .toUpperCase();
  if (!key || key === "CLIENT") return err("Falta license_key", "BAD_REQUEST");
  const license = await findLicense(env, key);
  if (!license) return err("Licencia no encontrada", "NOT_FOUND", 404);
  const enriched = await enrichLicense(env, license);
  const devicesMap = await devicesByLicense(env);
  const devices = devicesMap.get(license.id) ?? [];

  const [payments, totals, changes, account] = await Promise.all([
    env.DB.prepare(
      `SELECT id, amount_ars, paid_at, method, period_start, period_end, note, created_at,
              periods, period_unit, previous_expires_at, new_expires_at, extends_license, recorded_by
       FROM license_payments WHERE license_id = ?1 ORDER BY paid_at DESC, created_at DESC LIMIT 100`,
    )
      .bind(license.id)
      .all(),
    env.DB.prepare(
      `SELECT COALESCE(SUM(amount_ars), 0) as total_paid,
              COUNT(*) as payment_count,
              MIN(paid_at) as first_paid_at,
              MAX(paid_at) as last_payment_at
       FROM license_payments WHERE license_id = ?1`,
    )
      .bind(license.id)
      .first<{
        total_paid: number;
        payment_count: number;
        first_paid_at: string | null;
        last_payment_at: string | null;
      }>(),
    env.DB.prepare(
      `SELECT id, action, detail, recorded_by, created_at
       FROM license_change_log WHERE license_id = ?1
       ORDER BY created_at DESC LIMIT 50`,
    )
      .bind(license.id)
      .all()
      .catch(() => ({ results: [] as unknown[] })),
    env.DB.prepare(
      `SELECT id, email, business_name, verified, created_at, verified_at, seller_code
       FROM accounts WHERE license_id = ?1 OR license_key = ?2 LIMIT 1`,
    )
      .bind(license.id, license.license_key)
      .first<{
        id: string;
        email: string;
        business_name: string | null;
        verified: number;
        created_at: string;
        verified_at: string | null;
        seller_code: string | null;
      }>()
      .catch(() => null),
  ]);

  const incompleteHistory = (totals?.payment_count ?? 0) === 0 && !!license.last_paid_at;

  return json({
    ok: true,
    client: {
      license: { ...enriched, devices },
      account: account ?? null,
      seller_code: license.seller_code ?? account?.seller_code ?? null,
      seller_linked_at: license.seller_linked_at ?? null,
      totals: {
        total_paid_ars: totals?.total_paid ?? 0,
        payment_count: totals?.payment_count ?? 0,
        first_paid_at: totals?.first_paid_at ?? null,
        last_payment_at: totals?.last_payment_at ?? null,
        debt_ars: enriched.balance_ars ?? 0,
        amount_due_ars: enriched.amount_due_ars,
      },
      payments: payments.results ?? [],
      changes: (changes as { results?: unknown[] }).results ?? [],
      incomplete_history: incompleteHistory,
      sources: {
        payments: "license_payments",
        devices: "activations + app_open_events",
        changes: "license_change_log (desde v29)",
        note: incompleteHistory
          ? "Hay last_paid_at sin filas en license_payments: cobros anteriores al ledger v12 no se reconstruyen."
          : null,
      },
    },
  });
}

const ADMIN_FAILS_MAX = 10;
const ADMIN_FAILS_WINDOW_SECS = 15 * 60;

export default {
  async fetch(req: Request, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    if (req.method === "OPTIONS") {
      return portalOptions(req);
    }

    const url = new URL(req.url);
    const isAdmin = url.pathname.startsWith("/admin/");
    if (!isAdmin) return route(req, env, ctx, url);

    // Panel: tras varios intentos con la clave equivocada, esa IP espera; lo que se cambia queda registrado.
    const ip = clientIp(req);
    if (await isLimited(env, `admin_fail:${ip}`, ADMIN_FAILS_MAX, ADMIN_FAILS_WINDOW_SECS)) {
      return err(RATE_LIMIT_MESSAGE, "RATE_LIMITED", 429);
    }
    const auditBody = req.method === "POST" ? await req.clone().text().catch(() => "") : "";
    const res = await route(req, env, ctx, url);
    if (res.status === 401) {
      ctx.waitUntil(hitLimit(env, `admin_fail:${ip}`, ADMIN_FAILS_MAX, ADMIN_FAILS_WINDOW_SECS));
    } else if (req.method === "POST") {
      ctx.waitUntil(auditAdmin(env, req, url.pathname, res.status, auditBody));
    }
    return res;
  },

  async scheduled(_event: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<void> {
    ctx.waitUntil(pollMercadoLibre(env as unknown as MlEnv, createMlLicense));
    ctx.waitUntil(pruneSecurityTables(env));
  },
};

async function route(
  req: Request,
  env: Env,
  ctx: { waitUntil(p: Promise<unknown>): void },
  url: URL,
): Promise<Response> {
    try {
      // Privacidad / LGPD — exigidos por Tienda Nube Partners (responden 200).
      if (
        req.method === "POST" &&
        (url.pathname === "/v1/tiendanube/privacy/store-redact" ||
          url.pathname === "/v1/tiendanube/privacy/customers-redact" ||
          url.pathname === "/v1/tiendanube/privacy/customers-data-request")
      ) {
        // El cuerpo trae datos personales de clientes de la tienda: solo se registra que llegó.
        await req.body?.cancel();
        console.log("tn_privacy_webhook", url.pathname);
        return json({ ok: true, received: true }, 200);
      }

      if (req.method === "POST" && url.pathname === "/v1/oauth/mp/token") {
        return await handleMpOAuthToken(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/oauth/tn/token") {
        return await handleTnOAuthToken(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/activate") {
        return await handleActivate(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/validate") {
        return await handleValidate(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/trial/start") {
        return await handleTrialStart(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/trial/bi-token") {
        return await handleTrialBiToken(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/events/track") {
        return await handleEventTrack(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/telemetry/open") {
        return await handleTelemetryOpen(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/web/account") {
        return await handleWebAccount(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/auth/register") {
        return await handleAuthRegister(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/auth/verify") {
        return await handleAuthVerify(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/auth/resend") {
        return await handleAuthResend(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/auth/login") {
        return await handleAuthLogin(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/auth/forgot") {
        return await handleAuthForgot(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/auth/reset") {
        return await handleAuthReset(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/portal/login") {
        return await handlePortalLogin(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/portal/logout") {
        return await handlePortalLogout(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/portal/me") {
        return await handlePortalMe(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/portal/push") {
        return await handlePortalPush(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/portal/dashboard") {
        return await handlePortalDashboard(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/portal/interpret") {
        return await handlePortalInterpret(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/workshop-portal/push") {
        return await handleWorkshopPortalPush(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/workshop-portal/info") {
        return await handleWorkshopPortalInfo(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/workshop-portal/lookup") {
        return await handleWorkshopPortalLookup(req, env);
      }
      if (req.method === "OPTIONS" && url.pathname.startsWith("/v1/workshop-portal/")) {
        return workshopPortalOptions(req);
      }
      if (req.method === "GET" && url.pathname === "/v1/client-reviews/public") {
        return await handleClientReviewsPublic(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/client-reviews/submit") {
        return await handleClientReviewsSubmit(req, env);
      }
      if (req.method === "GET" && url.pathname.startsWith("/v1/client-reviews/media/")) {
        const keyPath = url.pathname.slice("/v1/client-reviews/media/".length);
        return await handleClientReviewsMedia(req, env, keyPath);
      }
      if (req.method === "OPTIONS" && url.pathname.startsWith("/v1/client-reviews/")) {
        return clientReviewsOptions(req);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/push") {
        return await handleMenuPortalPush(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/menu-portal/info") {
        return await handleMenuPortalInfo(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/order") {
        return await handleMenuPortalOrderCreate(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/orders/pull") {
        return await handleMenuPortalOrdersPull(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/orders/update") {
        return await handleMenuPortalOrdersUpdate(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/menu-portal/order/status") {
        return await handleMenuPortalOrderStatus(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/mp/credentials") {
        return await handleMenuPortalMpCredentials(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/mp/webhook") {
        return await handleMenuPortalMpWebhook(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/photos") {
        return await handleMenuPortalPhotos(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/menu-portal/photo") {
        return await handleMenuPortalPhoto(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/tables/sync") {
        return await handleMenuPortalTablesSync(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/table") {
        return await handleMenuPortalTableRequest(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/menu-portal/table/status") {
        return await handleMenuPortalTableStatus(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/waiters/manage") {
        return await handleMenuPortalWaitersManage(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/waiters/sync") {
        return await handleMenuPortalWaitersSync(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/menu-portal/waiter/state") {
        return await handleWaiterState(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/menu-portal/waiter/menu") {
        return await handleWaiterMenu(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/menu-portal/waiter/command") {
        return await handleWaiterCommand(req, env);
      }
      if (req.method === "OPTIONS" && url.pathname.startsWith("/v1/menu-portal/")) {
        return menuPortalOptions(req);
      }
      if (req.method === "POST" && url.pathname === "/v1/ml/notify") {
        return await handleMlNotify(req, env as unknown as MlEnv, ctx, createMlLicense);
      }
      if (req.method === "POST" && url.pathname === "/admin/ml/token") {
        return await handleMlToken(req, env as unknown as MlEnv);
      }
      if (req.method === "POST" && url.pathname === "/admin/ml/seed") {
        return await handleMlSeed(req, env as unknown as MlEnv);
      }
      if (req.method === "POST" && url.pathname === "/admin/ml/test") {
        return await handleMlTest(req, env as unknown as MlEnv, createMlLicense);
      }
      if (req.method === "GET" && url.pathname === "/admin/ml/log") {
        return await handleMlLog(req, env as unknown as MlEnv);
      }
      if (req.method === "POST" && url.pathname === "/admin/create") {
        return await handleAdminCreate(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/extend") {
        return await handleAdminExtend(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/revoke") {
        return await handleAdminRevoke(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/unrevoke") {
        return await handleAdminUnrevoke(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/delete") {
        return await handleAdminDelete(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/pay/preview") {
        return await handleAdminPayPreview(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/pay") {
        return await handleAdminPay(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/update") {
        return await handleAdminUpdate(req, env);
      }
      if (req.method === "GET" && url.pathname === "/admin/list") {
        return await handleAdminList(req, env);
      }
      if (req.method === "GET" && url.pathname === "/admin/stats") {
        return await handleAdminStats(req, env);
      }
      if (req.method === "GET" && url.pathname === "/admin/payments") {
        return await handleAdminPayments(req, env);
      }
      if (req.method === "GET" && (url.pathname === "/admin/client" || url.pathname.startsWith("/admin/client/"))) {
        return await handleAdminClient(req, env);
      }
      if (req.method === "GET" && url.pathname === "/admin/trials") {
        return await handleAdminTrials(req, env);
      }
      if (req.method === "GET" && url.pathname === "/admin/sellers") {
        return await handleAdminSellers(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/sellers/save") {
        return await handleAdminSellerSave(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/sellers/assign") {
        return await handleAdminSellerAssign(req, env);
      }
      if (req.method === "GET" && url.pathname === "/admin/client-reviews") {
        return await handleAdminClientReviewsList(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/client-reviews/approve") {
        return await handleAdminClientReviewsModerate(req, env, "approve");
      }
      if (req.method === "POST" && url.pathname === "/admin/client-reviews/hide") {
        return await handleAdminClientReviewsModerate(req, env, "hide");
      }
      if (req.method === "POST" && url.pathname === "/admin/client-reviews/delete") {
        return await handleAdminClientReviewsModerate(req, env, "delete");
      }
      if (req.method === "POST" && url.pathname === "/admin/client-reviews/patch") {
        return await handleAdminClientReviewsPatch(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/client-reviews/reorder") {
        return await handleAdminClientReviewsReorder(req, env);
      }
      if (req.method === "POST" && url.pathname === "/admin/client-reviews/logo") {
        return await handleAdminClientReviewsLogo(req, env);
      }
      if (req.method === "GET" && url.pathname === "/v1/seller") {
        return await handleSellerCheck(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/seller/signup") {
        return await handleSellerSignup(req, env);
      }
      if (req.method === "POST" && url.pathname === "/v1/referral") {
        return await handleReferral(req, env);
      }
      if (req.method === "GET" && url.pathname === "/health") {
        return json({ ok: true, service: "gestion-comercios-license" });
      }
      return err("Ruta no encontrada", "NOT_FOUND", 404);
    } catch (e) {
      // El detalle queda en los logs del worker; afuera no se muestra el error de la base.
      console.error("internal_error", url.pathname, e instanceof Error ? e.message : String(e));
      return err("Error interno. Probá de nuevo en un rato.", "INTERNAL", 500);
    }
}
