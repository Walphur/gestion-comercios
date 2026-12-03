/** Registro de cuentas + OTP por email (Resend) + licencia free al verificar. */

import { clearLimit, clientIp, hitLimit, isLimited, RATE_LIMIT_MESSAGE, timingSafeEqual } from "./security";
import { findActiveSeller, normalizeSellerCode } from "./sellers";
import { isWebOnlyRubro, signupModalityForRubro } from "./modality";

type D1Database = any;

export interface AuthEnv {
  DB: D1Database;
  RESEND_API_KEY?: string;
  /** Dirección desde la cual se envían los correos. Debe estar verificada en Resend. */
  EMAIL_FROM?: string;
  /** URL pública HTTPS del logo (PNG/JPG). Si no hay, usa el ícono del repo. */
  EMAIL_LOGO_URL?: string;
  ALLOW_DEV_OTP?: string;
  WEB_SERVICE_SECRET?: string;
}

const OTP_TTL_SECS = 15 * 60;
const OTP_MAX_ATTEMPTS = 8;
const OTP_RESEND_COOLDOWN_SECS = 60;
const OTP_SENDS_PER_HOUR = 6;
/** Códigos incorrectos por email y por hora, sumando todos los códigos que se pidieron. */
const OTP_FAILS_PER_HOUR = 20;
const LOGIN_FAILS_PER_EMAIL = 10;
const LOGIN_TRIES_PER_IP = 60;
const LOGIN_WINDOW_SECS = 15 * 60;
const DEFAULT_LOGO_URL = "https://walqo.pro/branding/walqo-mark.png";
const WHATSAPP_URL =
  "https://wa.me/5492664580915?text=" +
  encodeURIComponent("Hola! Me registré en WalQo y quiero configurar mi comercio.");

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

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function genCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, "0");
}

function randomLicenseKey(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const chunk = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => alphabet[b % alphabet.length]).join("");
  return `GC-${chunk()}-${chunk()}-${chunk()}`;
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Cada hash guarda sus vueltas: se pueden subir sin invalidar las contraseñas viejas (tope del runtime: 100.000). */
const PBKDF2_ITERATIONS = 30_000;

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function pbkdf2Hex(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return toHex(new Uint8Array(bits));
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${await pbkdf2Hex(password, salt, PBKDF2_ITERATIONS)}`;
}

/** `rehash`: la contraseña es correcta pero el hash es viejo (SHA-256 o menos vueltas). */
export async function checkPassword(
  email: string,
  password: string,
  stored: string,
): Promise<{ ok: boolean; rehash: boolean }> {
  const parts = stored.split("$");
  if (parts[0] === "pbkdf2" && parts.length === 4) {
    const iterations = Number(parts[1]);
    if (!Number.isInteger(iterations) || iterations < 1 || iterations > 100_000) return { ok: false, rehash: false };
    const ok = sameText(await pbkdf2Hex(password, fromHex(parts[2]), iterations), parts[3]);
    return { ok, rehash: ok && iterations < PBKDF2_ITERATIONS };
  }
  const ok = sameText(await sha256Hex(`pw:${email}:${password}`), stored);
  return { ok, rehash: ok };
}

async function upgradePasswordHash(env: AuthEnv, accountId: string, password: string): Promise<void> {
  try {
    await env.DB.prepare("UPDATE accounts SET password_hash = ?1 WHERE id = ?2")
      .bind(await hashPassword(password), accountId)
      .run();
  } catch (error) {
    console.warn("[auth] no se pudo actualizar el hash de la contraseña", error);
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function logoUrl(env?: AuthEnv): string {
  const custom = env?.EMAIL_LOGO_URL?.trim();
  return custom || DEFAULT_LOGO_URL;
}

function emailLayout(body: string, env?: AuthEnv): string {
  const logo = escapeHtml(logoUrl(env));
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#eef2f7;font-family:Segoe UI,Helvetica,Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="padding:28px 12px;background:#eef2f7">
  <tr><td align="center">
  <table width="560" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border-radius:16px;overflow:hidden;max-width:560px;box-shadow:0 4px 24px rgba(15,23,42,.08)">
  <tr><td style="background:#05060a;padding:28px 24px;text-align:center">
    <img src="${logo}" alt="WalQo" width="72" height="72" style="display:block;margin:0 auto 14px;border:0;outline:none" />
    <div style="color:#c5cbe0;font-size:26px;font-weight:800;letter-spacing:-0.02em">Wal<span style="color:#2f6bff">Q</span>o</div>
    <div style="margin-top:8px;color:#9aa3b5;font-size:13px">Simplificá la gestión. Impulsá el crecimiento.</div>
  </td></tr>
  <tr><td style="padding:28px 28px 8px;color:#0f172a;font-size:15px;line-height:1.6">${body}</td></tr>
  <tr><td style="padding:16px 28px 28px">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#16a34a;border-radius:14px">
    <tr><td style="padding:22px 20px;text-align:center;color:#fff">
      <div style="font-weight:700;font-size:17px;margin-bottom:6px">Hablame y contame sobre tu negocio</div>
      <div style="font-size:13px;opacity:.95;margin-bottom:16px;line-height:1.45">Te ayudo a configurar la app y sacarte las dudas.</div>
      <a href="${WHATSAPP_URL}" style="display:inline-block;background:#ffffff;color:#15803d;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:999px;font-size:14px">Escribime por WhatsApp</a>
    </td></tr></table>
  </td></tr>
  <tr><td style="padding:0 28px 24px;text-align:center;color:#94a3b8;font-size:12px;line-height:1.5">
    WalQo<br/>
    <span style="color:#cbd5e1">Este correo es automático; respondé por WhatsApp si necesitás ayuda.</span>
  </td></tr>
  </table>
  </td></tr></table>
</body></html>`;
}

function otpEmailHtml(name: string, code: string, env?: AuthEnv): string {
  const spaced = code.split("").join(" ");
  return emailLayout(
    `
    <p style="margin:0 0 12px;font-size:16px">Hola <strong>${escapeHtml(name)}</strong>,</p>
    <p style="margin:0 0 8px">Gracias por registrarte en WalQo.</p>
    <p style="margin:0 0 18px">Para verificar tu cuenta, ingresá este código:</p>
    <div style="margin:0 0 18px;padding:20px 16px;background:#f0f9ff;border:2px dashed #38bdf8;border-radius:12px;text-align:center">
      <div style="font-size:11px;font-weight:700;letter-spacing:.12em;color:#0284c7;margin-bottom:8px">CÓDIGO DE VERIFICACIÓN</div>
      <div style="font-size:30px;font-weight:800;letter-spacing:0.4em;color:#0369a1;font-family:Consolas,monospace">${spaced}</div>
    </div>
    <p style="margin:0 0 8px;color:#64748b;font-size:13px">Expira en 15 minutos.</p>
    <p style="margin:0;color:#b91c1c;font-size:12px">Si no pediste este código, ignorá este email.</p>
  `,
    env,
  );
}

function resetPasswordEmailHtml(name: string, code: string, env?: AuthEnv): string {
  const spaced = code.split("").join(" ");
  return emailLayout(
    `
    <p style="margin:0 0 12px;font-size:16px">Hola <strong>${escapeHtml(name)}</strong>,</p>
    <p style="margin:0 0 18px">Recibimos un pedido para restablecer la contraseña de tu cuenta WalQo.</p>
    <div style="margin:0 0 18px;padding:20px 16px;background:#fef3c7;border:2px dashed #f59e0b;border-radius:12px;text-align:center">
      <div style="font-size:11px;font-weight:700;letter-spacing:.12em;color:#b45309;margin-bottom:8px">CÓDIGO PARA NUEVA CONTRASEÑA</div>
      <div style="font-size:30px;font-weight:800;letter-spacing:0.4em;color:#92400e;font-family:Consolas,monospace">${spaced}</div>
    </div>
    <p style="margin:0 0 8px;color:#64748b;font-size:13px">Expira en 15 minutos. Ingresalo en la app junto con tu nueva contraseña.</p>
    <p style="margin:0;color:#b91c1c;font-size:12px">Si no pediste este cambio, ignorá este email — tu contraseña actual sigue igual.</p>
  `,
    env,
  );
}

/** Mismos topes que freePlanLimits() en src/config/pricing.ts de la app. */
function freePlanLimitsLine(rubro: string | null | undefined): string {
  const r = (rubro || "").trim();
  if (!r) return "Plan gratis: con un tope de productos y de ventas por mes según tu rubro";
  if (r === "estetica") return "Plan gratis: 5 servicios y 10 ventas al mes";
  if (r === "electronica") return "Plan gratis: 25 productos y 10 ventas al mes";
  return "Plan gratis: 25 productos y 50 ventas al mes";
}

function welcomeEmailHtml(
  name: string,
  licenseKey: string,
  rubro: string | null | undefined,
  env?: AuthEnv,
): string {
  const items = [
    "Punto de venta y caja",
    "Control de stock",
    "Clientes y cuenta corriente",
    freePlanLimitsLine(rubro),
    "Cuando crezcas: WalQo Completo o Pro",
  ];
  const list = items
    .map(
      (t) =>
        `<div style="margin:8px 0;padding:12px 14px;background:#f8fafc;border-radius:8px;border-left:3px solid #22c55e">${escapeHtml(t)}</div>`,
    )
    .join("");
  return emailLayout(
    `
    <p style="margin:0 0 12px;font-size:16px">Hola <strong>${escapeHtml(name)}</strong>,</p>
    <p style="margin:0 0 8px">Tu cuenta ya está verificada.</p>
    <p style="margin:0 0 18px">Esta es tu <strong>licencia del plan gratis</strong>:</p>
    <div style="margin:0 0 16px;padding:18px 14px;background:#f0fdf4;border:2px dashed #22c55e;border-radius:12px;text-align:center">
      <div style="font-size:11px;font-weight:700;letter-spacing:.12em;color:#15803d;margin-bottom:8px">CLAVE DE LICENCIA</div>
      <div style="font-size:18px;font-weight:800;letter-spacing:0.08em;color:#166534;font-family:Consolas,monospace">${escapeHtml(licenseKey)}</div>
    </div>
    <p style="margin:0 0 16px;font-size:13px;color:#334155"><strong>Cómo activarla:</strong> Configuración → Licencia (o el banner del plan gratis) y pegá la clave. Si verificaste en la misma PC, a veces se activa sola.</p>
    <div style="margin:0 0 18px;padding:14px 16px;background:#dcfce7;border-radius:10px;color:#166534;font-weight:700">
      GRATIS PARA SIEMPRE<br/>
      <span style="font-weight:500;font-size:13px">Sin restricciones de tiempo. Cuando quieras, pasás a WalQo Completo o Pro.</span>
    </div>
    <p style="margin:0 0 12px;font-size:13px;color:#334155">Descargá el instalador en <strong>walqo.pro</strong> y poné tu comercio en marcha ahora mismo. Si querés, te acompaño por WhatsApp para dejar todo configurado.</p>
    <p style="margin:0 0 12px;font-size:13px;color:#334155">WalQo te da:</p>
    <ul style="margin:0 0 12px 18px;color:#334155;">
      <li>Ventas, caja y stock en una sola pantalla</li>
      <li>Clientes, cuenta corriente y facturación</li>
      <li>Catálogo masivo incluido</li>
      <li>Actualizaciones automáticas desde GitHub</li>
    </ul>
    <p style="margin:0 0 8px;font-weight:600">Con tu cuenta gratuita podés:</p>
    ${list}
    <p style="margin:18px 0 0;color:#64748b;font-size:13px">Guardá este mail: la clave te identifica y nos ayuda a darte mejor soporte.</p>
  `,
    env,
  );
}

async function sendEmail(
  env: AuthEnv,
  to: string,
  subject: string,
  html: string,
): Promise<{ ok: boolean; error?: string }> {
  const key = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();

  if (!key) {
    return { ok: false, error: "RESEND_API_KEY no configurada" };
  }
  if (!from) {
    return { ok: false, error: "EMAIL_FROM no configurada" };
  }

  // Los mails llevan códigos y claves de licencia: no se loguean ni el cuerpo ni el destinatario.
  const payload = { from, to, subject, html };

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("resend_failed", res.status, subject);
    return {
      ok: false,
      error: `Resend ${res.status}: ${text.slice(0, 200)}`,
    };
  }
  await res.body?.cancel();
  return { ok: true };
}

async function storeAndSendOtp(
  env: AuthEnv,
  req: Request,
  email: string,
  name: string,
  kind: "verify" | "reset" = "verify",
): Promise<
  | { ok: true; email_sent: true }
  | { ok: true; email_sent: false; dev_code?: string; email_error?: string }
  | { ok: false; response: Response }
> {
  const last = (await env.DB.prepare("SELECT created_at FROM account_otps WHERE email = ?1")
    .bind(email)
    .first()) as { created_at: string } | null;
  if (last && Date.now() - Date.parse(last.created_at) < OTP_RESEND_COOLDOWN_SECS * 1000) {
    return {
      ok: false,
      response: err("Esperá un minuto antes de pedir otro código.", "too_soon", 429),
    };
  }
  if (
    (await hitLimit(env, `otp_send:${email}`, OTP_SENDS_PER_HOUR, 3600)) ||
    (await hitLimit(env, `otp_send_ip:${clientIp(req, env)}`, 30, 3600))
  ) {
    return { ok: false, response: err(RATE_LIMIT_MESSAGE, "rate_limited", 429) };
  }

  const code = genCode();
  const codeHash = await sha256Hex(`${email}:${code}`);
  const now = Math.floor(Date.now() / 1000);
  const createdAt = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO account_otps (email, code_hash, expires_at, attempts, created_at)
     VALUES (?1, ?2, ?3, 0, ?4)
     ON CONFLICT(email) DO UPDATE SET
       code_hash = excluded.code_hash,
       expires_at = excluded.expires_at,
       attempts = 0,
       created_at = excluded.created_at`,
  )
    .bind(email, codeHash, now + OTP_TTL_SECS, createdAt)
    .run();

  const subject =
    kind === "reset"
      ? "Restablecé tu contraseña — WalQo"
      : "Tu código de verificación — WalQo";
  const html =
    kind === "reset" ? resetPasswordEmailHtml(name, code, env) : otpEmailHtml(name, code, env);

  const sent = await sendEmail(env, email, subject, html);

  if (!sent.ok) {
    if (env.ALLOW_DEV_OTP === "1") {
      return { ok: true, email_sent: false, dev_code: code, email_error: sent.error };
    }
    return {
      ok: false,
      response: err(
        "No se pudo enviar el email. Probá más tarde o contactá a WalQo.",
        "email_send_failed",
        503,
      ),
    };
  }
  return { ok: true, email_sent: true };
}

/**
 * Revisa el código del email. Cada intento se descuenta antes de comparar y en una sola
 * sentencia, así dos pedidos a la vez no pueden pasarse del tope.
 */
async function consumeOtp(env: AuthEnv, req: Request, email: string, code: string): Promise<Response | null> {
  if (
    (await isLimited(env, `otp_fail:${email}`, OTP_FAILS_PER_HOUR, 3600)) ||
    (await hitLimit(env, `otp_ip:${clientIp(req, env)}`, 120, 3600))
  ) {
    return err(RATE_LIMIT_MESSAGE, "rate_limited", 429);
  }
  const otp = (await env.DB.prepare(
    `UPDATE account_otps SET attempts = attempts + 1
     WHERE email = ?1 AND attempts < ?2
     RETURNING code_hash, expires_at`,
  )
    .bind(email, OTP_MAX_ATTEMPTS)
    .first()) as { code_hash: string; expires_at: number } | null;
  if (!otp) {
    const exists = await env.DB.prepare("SELECT 1 AS x FROM account_otps WHERE email = ?1").bind(email).first();
    return exists
      ? err("Demasiados intentos. Pedí un código nuevo.", "too_many")
      : err("Pedí un código nuevo", "no_otp");
  }
  if (Math.floor(Date.now() / 1000) > otp.expires_at) {
    return err("El código expiró. Pedí uno nuevo.", "expired");
  }
  const hash = await sha256Hex(`${email}:${code}`);
  if (!timingSafeEqual(hash, otp.code_hash)) {
    await hitLimit(env, `otp_fail:${email}`, OTP_FAILS_PER_HOUR, 3600);
    return err("Código incorrecto", "bad_code");
  }
  return null;
}

function parseSignupModality(raw: unknown): "desktop" | "web" | null {
  return raw === "desktop" || raw === "web" ? raw : null;
}

/**
 * Fija modality en el alta (source=signup). No pisa admin ni duals en manual_review.
 * Si modality ya está puesta, no cambia.
 */
async function lockSignupModality(
  env: AuthEnv,
  licenseId: string,
  modality: "desktop" | "web",
): Promise<void> {
  const now = new Date().toISOString();
  try {
    await env.DB.prepare(
      `UPDATE licenses
       SET modality = ?1, modality_source = 'signup', modality_set_at = ?2, updated_at = ?2
       WHERE id = ?3
         AND modality IS NULL
         AND IFNULL(modality_source, '') NOT IN ('admin', 'manual_review')`,
    )
      .bind(modality, now, licenseId)
      .run();
  } catch {
    /* sin schema-migration-v30 */
  }
}

/** Crea (o reutiliza) licencia free vinculada a la cuenta. */
async function ensureFreeLicense(
  env: AuthEnv,
  account: { id: string; name: string; email: string; phone?: string | null; license_id?: string | null; license_key?: string | null },
  modality: "desktop" | "web" | null = null,
): Promise<{ license_id: string; license_key: string }> {
  if (account.license_id && account.license_key) {
    // La licencia pudo borrarse desde el panel sin desvincular la cuenta.
    const linked = await env.DB.prepare("SELECT id FROM licenses WHERE id = ?1 AND license_key = ?2")
      .bind(account.license_id, account.license_key)
      .first<{ id: string }>();
    if (linked) {
      if (modality) await lockSignupModality(env, linked.id, modality);
      return { license_id: account.license_id, license_key: account.license_key };
    }
  }

  const existing = await env.DB.prepare(
    "SELECT id, license_key FROM licenses WHERE buyer_note = ?1 AND plan = 'free' LIMIT 1",
  )
    .bind(`signup:${account.email}`)
    .first<{ id: string; license_key: string }>();

  if (existing) {
    await env.DB.prepare(
      "UPDATE accounts SET license_id = ?1, license_key = ?2 WHERE id = ?3",
    )
      .bind(existing.id, existing.license_key, account.id)
      .run();
    if (modality) await lockSignupModality(env, existing.id, modality);
    return { license_id: existing.id, license_key: existing.license_key };
  }

  const licenseId = crypto.randomUUID();
  const licenseKey = randomLicenseKey();
  const now = new Date().toISOString();

  let insertedWithModality = false;
  if (modality) {
    try {
      await env.DB.prepare(
        `INSERT INTO licenses (
          id, license_key, plan, max_devices, buyer_note, created_at, revoked,
          billing_type, expires_at, client_name, client_phone, amount_ars,
          last_paid_at, updated_at, modality, modality_source, modality_set_at
        ) VALUES (?1, ?2, 'free', 1, ?3, ?4, 0, 'perpetual', NULL, ?5, ?6, 0, NULL, ?4, ?7, 'signup', ?4)`,
      )
        .bind(
          licenseId,
          licenseKey,
          `signup:${account.email}`,
          now,
          account.name,
          account.phone ?? null,
          modality,
        )
        .run();
      insertedWithModality = true;
    } catch {
      insertedWithModality = false;
    }
  }
  if (!insertedWithModality) {
    await env.DB.prepare(
      `INSERT INTO licenses (
        id, license_key, plan, max_devices, buyer_note, created_at, revoked,
        billing_type, expires_at, client_name, client_phone, amount_ars,
        last_paid_at, updated_at
      ) VALUES (?1, ?2, 'free', 1, ?3, ?4, 0, 'perpetual', NULL, ?5, ?6, 0, NULL, ?4)`,
    )
      .bind(
        licenseId,
        licenseKey,
        `signup:${account.email}`,
        now,
        account.name,
        account.phone ?? null,
      )
      .run();
    if (modality) await lockSignupModality(env, licenseId, modality);
  }

  await env.DB.prepare(
    "UPDATE accounts SET license_id = ?1, license_key = ?2 WHERE id = ?3",
  )
    .bind(licenseId, licenseKey, account.id)
    .run();

  return { license_id: licenseId, license_key: licenseKey };
}

export async function handleAuthRegister(req: Request, env: AuthEnv): Promise<Response> {
  const body = (await req.json().catch(() => null)) as {
    email?: string;
    name?: string;
    phone?: string;
    password?: string;
    business_name?: string;
    rubro?: string;
    machine_id?: string;
    heard_from?: string;
    previous_tool?: string;
    goal?: string;
    team_size?: string;
    seller_code?: string;
    /** Escritorio | Web elegida en el alta. Se fija en la licencia al verificar. */
    modality?: string;
    /** F1.2: Atribución UTM leída de localStorage (solo analítico; nunca modifica planes ni precios). */
    attribution?: { first_touch?: Record<string, unknown>; last_touch?: Record<string, unknown> } | null;
  } | null;
  if (!body) return err("JSON inválido", "bad_json");

  let sellerCode: string | null = null;
  if ((body.seller_code ?? "").trim()) {
    sellerCode = normalizeSellerCode(body.seller_code);
    if (!sellerCode || !(await findActiveSeller(env.DB, sellerCode))) {
      return err("Ese código de vendedor no existe. Revisalo o dejalo vacío.", "bad_seller");
    }
  }

  const email = normalizeEmail(body.email || "");
  const name = (body.name || "").trim();
  const phone = (body.phone || "").trim() || null;
  const surveyField = (v: unknown) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, 40) : null;
  const survey = {
    heard_from: surveyField(body.heard_from),
    previous_tool: surveyField(body.previous_tool),
    goal: surveyField(body.goal),
    team_size: surveyField(body.team_size),
  };
  const password = body.password || "";
  const businessName = (body.business_name || "").trim();
  const rubro = (body.rubro || "").trim();
  const machineId = (body.machine_id || "").trim();
  let preferredModality = parseSignupModality(body.modality);
  if (body.modality != null && body.modality !== "" && !preferredModality) {
    return err("Modalidad inválida (desktop|web)", "bad_modality");
  }
  preferredModality = signupModalityForRubro(rubro, preferredModality);

  if (!isValidEmail(email)) return err("Email inválido", "bad_email");
  if (name.length < 2) return err("Indicá tu nombre", "bad_name");
  if (password.length < 8) return err("La contraseña debe tener al menos 8 caracteres", "bad_password");
  if (businessName.length < 2) return err("Indicá el nombre de tu negocio", "bad_business");
  if (rubro.length < 2) return err("Elegí el rubro de tu negocio", "bad_rubro");
  if (machineId.length < 8) return err("machine_id inválido", "bad_machine");
  if (isWebOnlyRubro(rubro) && !machineId.startsWith("web-") && !machineId.startsWith("walqo-web")) {
    return err(
      "Gastronomía funciona en WalQo Web. Abrí walqo.pro/web para crear la cuenta.",
      "WEB_ONLY_RUBRO",
      403,
    );
  }

  const passwordHash = await hashPassword(password);

  const existing = await env.DB.prepare(
    "SELECT id, verified, name, phone, license_id, license_key FROM accounts WHERE email = ?1",
  )
    .bind(email)
    .first<{
      id: string;
      verified: number;
      name: string;
      phone: string | null;
      license_id: string | null;
      license_key: string | null;
    }>();

  if (existing?.verified) {
    return err(
      "Ya tenés cuenta con este email. Iniciá sesión con tu contraseña.",
      "already_verified",
      409,
    );
  }
  // Mientras el código anterior sigue vigente, otro registro no puede cambiar la contraseña
  // que quedará al verificar (alguien que no es el dueño del email podría dejarse una suya).
  if (existing) {
    const pending = await env.DB.prepare("SELECT 1 AS x FROM account_otps WHERE email = ?1 AND expires_at > ?2")
      .bind(email, Math.floor(Date.now() / 1000))
      .first();
    if (pending) {
      return json({
        ok: true,
        needs_verification: true,
        email_sent: true,
        message:
          "Ya te mandamos un código a este email: ingresalo abajo (si no llegó, revisá spam o tocá Reenviar). La contraseña es la del primer registro; si no la recordás, cambiala después con «Olvidé mi contraseña».",
      });
    }
  }

  const id = existing?.id || crypto.randomUUID();
  const createdAt = new Date().toISOString();
  if (existing) {
    await env.DB.prepare(
      `UPDATE accounts SET name = ?1, phone = ?2, password_hash = ?3, business_name = ?4, rubro = ?5 WHERE id = ?6`,
    )
      .bind(name, phone, passwordHash, businessName, rubro, id)
      .run();
  } else {
    await env.DB.prepare(
      `INSERT INTO accounts (id, email, name, phone, password_hash, business_name, rubro, verified, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 0, ?8)`,
    )
      .bind(id, email, name, phone, passwordHash, businessName, rubro, createdAt)
      .run();
  }

  // Columnas de schema-migration-v13; si todavía no existen, el registro sigue igual.
  if (Object.values(survey).some(Boolean)) {
    try {
      await env.DB.prepare(
        `UPDATE accounts SET heard_from = ?1, previous_tool = ?2, goal = ?3, team_size = ?4 WHERE id = ?5`,
      )
        .bind(survey.heard_from, survey.previous_tool, survey.goal, survey.team_size, id)
        .run();
    } catch {
      /* encuesta opcional */
    }
  }

  if (sellerCode) {
    await env.DB.prepare("UPDATE accounts SET seller_code = ?1 WHERE id = ?2").bind(sellerCode, id).run();
  }

  // F1.2: Atribución UTM — solo analítica; nunca modifica planes ni precios.
  // La columna attribution_json se agregó en schema-migration-v32.
  if (body?.attribution) {
    try {
      const sanitizedAttr = JSON.stringify(body.attribution).slice(0, 2000);
      await env.DB.prepare("UPDATE accounts SET attribution_json = ?1 WHERE id = ?2")
        .bind(sanitizedAttr, id)
        .run();
    } catch {
      /* schema v32 no aplicada todavía: silencioso */
    }
  }

  // Preferencia de modalidad hasta el verify (schema opcional; si no hay columna, se manda de nuevo al verificar).
  if (preferredModality) {
    try {
      await env.DB.prepare("UPDATE accounts SET preferred_modality = ?1 WHERE id = ?2")
        .bind(preferredModality, id)
        .run();
    } catch {
      /* sin columna preferred_modality */
    }
  }

  const otp = await storeAndSendOtp(env, req, email, name);
  if (!otp.ok) return otp.response;

  return json({
    ok: true,
    needs_verification: true,
    email_sent: otp.email_sent,
    message: otp.email_sent
      ? "Te enviamos un código de 6 dígitos a tu email. Revisá también spam."
      : "No pudimos enviar el email. Usá el código que aparece abajo para continuar.",
    ...(otp.email_sent === false && otp.dev_code
      ? { dev_code: otp.dev_code, email_error: otp.email_error }
      : {}),
  });
}

export async function handleAuthVerify(req: Request, env: AuthEnv): Promise<Response> {
  const body = (await req.json().catch(() => null)) as {
    email?: string;
    code?: string;
    machine_id?: string;
    modality?: string;
  } | null;
  if (!body) return err("JSON inválido", "bad_json");

  const email = normalizeEmail(body.email || "");
  const code = (body.code || "").replace(/\s+/g, "");
  const machineId = (body.machine_id || "").trim();
  let signupModality = parseSignupModality(body.modality);
  if (body.modality != null && body.modality !== "" && !signupModality) {
    return err("Modalidad inválida (desktop|web)", "bad_modality");
  }

  if (!isValidEmail(email) || !/^\d{6}$/.test(code)) {
    return err("Código o email inválido", "bad_input");
  }
  if (machineId.length < 8) return err("machine_id inválido", "bad_machine");

  const otpError = await consumeOtp(env, req, email, code);
  if (otpError) return otpError;

  type AccountVerifyRow = {
    id: string;
    name: string;
    phone: string | null;
    business_name: string | null;
    rubro: string | null;
    license_id: string | null;
    license_key: string | null;
    verified: number;
    preferred_modality?: string | null;
  };
  let account: AccountVerifyRow | null;
  try {
    account = await env.DB.prepare(
      `SELECT id, name, phone, business_name, rubro, license_id, license_key, verified, preferred_modality
       FROM accounts WHERE email = ?1`,
    )
      .bind(email)
      .first<AccountVerifyRow>();
  } catch {
    account = await env.DB.prepare(
      `SELECT id, name, phone, business_name, rubro, license_id, license_key, verified
       FROM accounts WHERE email = ?1`,
    )
      .bind(email)
      .first<AccountVerifyRow>();
  }
  if (!account) return err("Cuenta no encontrada", "not_found", 404);
  // Un código de «olvidé mi contraseña» no sirve para entrar sin contraseña a una cuenta ya verificada.
  if (account.verified) {
    await env.DB.prepare("DELETE FROM account_otps WHERE email = ?1").bind(email).run();
    return err("Ya tenés cuenta con este email. Iniciá sesión con tu contraseña.", "already_verified", 409);
  }

  if (!signupModality) {
    signupModality = parseSignupModality(account.preferred_modality);
  }
  // Fallback por superficie del verify (clientes viejos sin modality en el body).
  if (!signupModality) {
    if (machineId.startsWith("web-") || machineId.startsWith("walqo-web")) signupModality = "web";
    else signupModality = "desktop";
  }
  signupModality = signupModalityForRubro(account.rubro, signupModality);
  if (isWebOnlyRubro(account.rubro) && !machineId.startsWith("web-") && !machineId.startsWith("walqo-web")) {
    return err(
      "Gastronomía funciona en WalQo Web. Abrí walqo.pro/web para verificar la cuenta.",
      "WEB_ONLY_RUBRO",
      403,
    );
  }

  const verifiedAt = new Date().toISOString();
  await env.DB.prepare(
    "UPDATE accounts SET verified = 1, verified_at = ?1 WHERE id = ?2",
  )
    .bind(verifiedAt, account.id)
    .run();
  await env.DB.prepare("DELETE FROM account_otps WHERE email = ?1").bind(email).run();
  await env.DB.prepare(
    `INSERT INTO account_devices (account_id, machine_id, linked_at)
     VALUES (?1, ?2, ?3)
     ON CONFLICT(account_id, machine_id) DO NOTHING`,
  )
    .bind(account.id, machineId, verifiedAt)
    .run();

  const lic = await ensureFreeLicense(
    env,
    {
      id: account.id,
      name: account.name,
      email,
      phone: account.phone,
      license_id: account.license_id,
      license_key: account.license_key,
    },
    signupModality,
  );

  // El vendedor que trajo la cuenta queda en su licencia una sola vez: si ya tiene uno
  // (o se lo puso el panel) no se cambia, y un código pausado entretanto no se vincula.
  const linkWhere = `WHERE id = ?2 AND seller_code IS NULL
       AND EXISTS (SELECT 1 FROM accounts a JOIN sellers s ON s.code = a.seller_code
                   WHERE a.id = ?1 AND s.active = 1)`;
  try {
    await env.DB.prepare(
      `UPDATE licenses SET seller_code = (SELECT seller_code FROM accounts WHERE id = ?1), seller_linked_at = ?3
       ${linkWhere}`,
    )
      .bind(account.id, lic.license_id, verifiedAt)
      .run();
  } catch {
    try {
      await env.DB.prepare(
        `UPDATE licenses SET seller_code = (SELECT seller_code FROM accounts WHERE id = ?1)
         ${linkWhere}`,
      )
        .bind(account.id, lic.license_id)
        .run();
    } catch {
      /* sin schema-migration-v20 todavía */
    }
  }

  await sendEmail(
    env,
    email,
    "Tu licencia WalQo (plan gratis)",
    welcomeEmailHtml(account.name, lic.license_key, account.rubro, env),
  );

  return json({
    ok: true,
    verified: true,
    email,
    name: account.name,
    business_name: account.business_name ?? undefined,
    rubro: account.rubro ?? undefined,
    license_key: lic.license_key,
    message: "Cuenta verificada. Te enviamos la licencia por email.",
  });
}

export async function handleAuthLogin(req: Request, env: AuthEnv): Promise<Response> {
  const body = (await req.json().catch(() => null)) as {
    email?: string;
    password?: string;
    machine_id?: string;
  } | null;
  if (!body) return err("JSON inválido", "bad_json");

  const email = normalizeEmail(body.email || "");
  const password = body.password || "";
  const machineId = (body.machine_id || "").trim();

  if (!isValidEmail(email)) return err("Email inválido", "bad_email");
  if (password.length < 8) return err("Contraseña inválida", "bad_password");
  if (machineId.length < 8) return err("machine_id inválido", "bad_machine");
  if (
    (await isLimited(env, `login_fail:${email}`, LOGIN_FAILS_PER_EMAIL, LOGIN_WINDOW_SECS)) ||
    (await hitLimit(env, `login_ip:${clientIp(req, env)}`, LOGIN_TRIES_PER_IP, LOGIN_WINDOW_SECS))
  ) {
    return err(RATE_LIMIT_MESSAGE, "rate_limited", 429);
  }

  const account = await env.DB.prepare(
    `SELECT id, name, phone, verified, password_hash, business_name, rubro, license_id, license_key
     FROM accounts WHERE email = ?1`,
  )
    .bind(email)
    .first<{
      id: string;
      name: string;
      phone: string | null;
      verified: number;
      password_hash: string | null;
      business_name: string | null;
      rubro: string | null;
      license_id: string | null;
      license_key: string | null;
    }>();

  if (!account) {
    return err("Email o contraseña incorrectos", "bad_credentials", 401);
  }
  if (!account.verified) {
    return err("Verificá tu email antes de iniciar sesión", "not_verified", 403);
  }
  if (!account.password_hash) {
    return err(
      "Tu cuenta no tiene contraseña. Registrate de nuevo o contactá a WalQo.",
      "no_password",
      403,
    );
  }

  const check = await checkPassword(email, password, account.password_hash);
  if (!check.ok) {
    await hitLimit(env, `login_fail:${email}`, LOGIN_FAILS_PER_EMAIL, LOGIN_WINDOW_SECS);
    return err("Email o contraseña incorrectos", "bad_credentials", 401);
  }
  await clearLimit(env, `login_fail:${email}`);
  if (check.rehash) await upgradePasswordHash(env, account.id, password);

  const linkedAt = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO account_devices (account_id, machine_id, linked_at)
     VALUES (?1, ?2, ?3)
     ON CONFLICT(account_id, machine_id) DO NOTHING`,
  )
    .bind(account.id, machineId, linkedAt)
    .run();

  const lic = await ensureFreeLicense(env, {
    id: account.id,
    name: account.name,
    email,
    phone: account.phone,
    license_id: account.license_id,
    license_key: account.license_key,
  });

  return json({
    ok: true,
    email,
    name: account.name,
    business_name: account.business_name ?? undefined,
    rubro: account.rubro ?? undefined,
    license_key: lic.license_key,
    message: "Sesión iniciada.",
  });
}

export interface WebAccount {
  id: string;
  email: string;
  name: string;
  business_name: string | null;
  rubro: string | null;
  license_key: string;
}

/**
 * Cuenta verificada para WalQo Web. Sin contraseña solo la pide el servidor de WalQo Web
 * (con su secreto) después de verificar el código del email.
 */
export async function findWebAccount(
  env: AuthEnv,
  rawEmail: string,
  password: string | null,
): Promise<WebAccount | Response> {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) return err("Email inválido", "bad_email");
  const account = await env.DB.prepare(
    `SELECT id, name, phone, verified, password_hash, business_name, rubro, license_id, license_key
     FROM accounts WHERE email = ?1`,
  )
    .bind(email)
    .first<{
      id: string;
      name: string;
      phone: string | null;
      verified: number;
      password_hash: string | null;
      business_name: string | null;
      rubro: string | null;
      license_id: string | null;
      license_key: string | null;
    }>();
  if (!account) return err("Email o contraseña incorrectos", "bad_credentials", 401);
  if (!account.verified) return err("Verificá tu email antes de iniciar sesión", "not_verified", 403);
  if (password !== null) {
    if (await isLimited(env, `login_fail:${email}`, LOGIN_FAILS_PER_EMAIL, LOGIN_WINDOW_SECS)) {
      return err(RATE_LIMIT_MESSAGE, "rate_limited", 429);
    }
    const check = account.password_hash
      ? await checkPassword(email, password, account.password_hash)
      : { ok: false, rehash: false };
    if (!check.ok) {
      await hitLimit(env, `login_fail:${email}`, LOGIN_FAILS_PER_EMAIL, LOGIN_WINDOW_SECS);
      return err("Email o contraseña incorrectos", "bad_credentials", 401);
    }
    await clearLimit(env, `login_fail:${email}`);
    if (check.rehash) await upgradePasswordHash(env, account.id, password);
  }
  const lic = await ensureFreeLicense(env, { ...account, email });
  return {
    id: account.id,
    email,
    name: account.name,
    business_name: account.business_name,
    rubro: account.rubro,
    license_key: lic.license_key,
  };
}

export async function handleAuthResend(req: Request, env: AuthEnv): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { email?: string } | null;
  if (!body) return err("JSON inválido", "bad_json");
  const email = normalizeEmail(body.email || "");
  if (!isValidEmail(email)) return err("Email inválido", "bad_email");

  const account = await env.DB.prepare("SELECT name, verified FROM accounts WHERE email = ?1")
    .bind(email)
    .first<{ name: string; verified: number }>();
  if (!account) return err("Cuenta no encontrada", "not_found", 404);
  if (account.verified) {
    return json({ ok: true, already_verified: true, message: "La cuenta ya está verificada." });
  }

  const otp = await storeAndSendOtp(env, req, email, account.name);
  if (!otp.ok) return otp.response;

  return json({
    ok: true,
    email_sent: otp.email_sent,
    message: otp.email_sent
      ? "Te enviamos un nuevo código. Revisá también spam."
      : "No pudimos enviar el email. Usá el código que aparece abajo.",
    ...(otp.email_sent === false && otp.dev_code
      ? { dev_code: otp.dev_code, email_error: otp.email_error }
      : {}),
  });
}

/** Solicita código para restablecer contraseña (respuesta genérica por privacidad). */
export async function handleAuthForgot(req: Request, env: AuthEnv): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { email?: string } | null;
  if (!body) return err("JSON inválido", "bad_json");
  const email = normalizeEmail(body.email || "");
  if (!isValidEmail(email)) return err("Email inválido", "bad_email");

  const generic = {
    ok: true,
    email_sent: true,
    message: "Si ese email tiene cuenta, te enviamos un código para crear una nueva contraseña.",
  };

  const account = await env.DB.prepare(
    "SELECT name, verified FROM accounts WHERE email = ?1",
  )
    .bind(email)
    .first<{ name: string; verified: number }>();

  if (!account || !account.verified) {
    return json(generic);
  }

  const otp = await storeAndSendOtp(env, req, email, account.name, "reset");
  if (!otp.ok) {
    // No revelar si el mail falló con detalle; en DEV devolvemos código.
    if (env.ALLOW_DEV_OTP === "1") {
      return json({
        ...generic,
        email_sent: false,
        message: "No se pudo enviar el email. Usá el código de desarrollo.",
        email_error: "send_failed",
      });
    }
    return json(generic);
  }

  return json({
    ...generic,
    email_sent: otp.email_sent,
    ...(otp.email_sent === false && otp.dev_code
      ? { dev_code: otp.dev_code, email_error: otp.email_error, email_sent: false }
      : {}),
  });
}

/** Confirma código OTP y guarda la nueva contraseña. */
export async function handleAuthReset(req: Request, env: AuthEnv): Promise<Response> {
  const body = (await req.json().catch(() => null)) as {
    email?: string;
    code?: string;
    password?: string;
  } | null;
  if (!body) return err("JSON inválido", "bad_json");

  const email = normalizeEmail(body.email || "");
  const code = (body.code || "").replace(/\s+/g, "");
  const password = body.password || "";

  if (!isValidEmail(email) || !/^\d{6}$/.test(code)) {
    return err("Código o email inválido", "bad_input");
  }
  if (password.length < 8) {
    return err("La contraseña debe tener al menos 8 caracteres", "bad_password");
  }

  const otpError = await consumeOtp(env, req, email, code);
  if (otpError) return otpError;

  const account = await env.DB.prepare(
    "SELECT id, verified FROM accounts WHERE email = ?1",
  )
    .bind(email)
    .first<{ id: string; verified: number }>();
  if (!account || !account.verified) {
    return err("Cuenta no encontrada", "not_found", 404);
  }

  const passwordHash = await hashPassword(password);
  await env.DB.prepare("UPDATE accounts SET password_hash = ?1 WHERE id = ?2")
    .bind(passwordHash, account.id)
    .run();
  await env.DB.prepare("DELETE FROM account_otps WHERE email = ?1").bind(email).run();

  return json({
    ok: true,
    message: "Contraseña actualizada. Ya podés iniciar sesión.",
  });
}
