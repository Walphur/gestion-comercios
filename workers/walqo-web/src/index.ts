import "./argentinaTime";
import { decodeWire, encodeWire } from "../../../src/web/wire";
import { CLOUD_ACCOUNT_ID_RE, CLOUD_BACKUP_KEY_RE } from "./cloudBackup";
import { currentStorage } from "./context";
import { fetchWebAccount, LicenseApiError, licenseFetch } from "./licenseApi";
import { readSession, signSession } from "./session";
import { StoreDb, type CallResult } from "./store";

export { StoreDb };

// src/db/tx.ts abre la transacción con esto en lugar de BEGIN IMMEDIATE.
(globalThis as { __walqoHostTransaction?: unknown }).__walqoHostTransaction = <T>(
  fn: () => Promise<T>,
): Promise<T> => currentStorage().transaction(() => fn());

/** license-api pide un id de equipo en registro y verificación: la web usa uno fijo. */
const WEB_MACHINE_ID = "walqo-web-browser";

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = String(env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  // Solo eco del Origin si está permitido; si no, el primero de la lista (nunca vacío).
  const allowOrigin = (origin && allowed.includes(origin) ? origin : allowed[0]) || "https://walqo.pro";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-WalQo-Staff",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body: unknown, status: number, cors: Record<string, string>) {
  return new Response(encodeWire(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...cors,
    },
  });
}

function failure(name: string, message: string): CallResult {
  return { ok: false, error: { name, message } };
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

function storeFor(env: Env, accountId: string) {
  return env.STORE.get(env.STORE.idFromName(`acc:${accountId}`));
}

/** Abre (o crea) la base de la cuenta, le deja su licencia y devuelve la sesión. */
async function openSession(env: Env, email: string, password: string | null): Promise<CallResult> {
  const { account, license } = await fetchWebAccount(env, { email, password });
  const attached = (await storeFor(env, account.id).attach(account, license)) as CallResult;
  if (!attached.ok) return attached;
  const epoch = Number(attached.value) || 0;
  const token = await signSession(env, { account: account.id, email: account.email, epoch });
  return {
    ok: true,
    value: {
      ok: true,
      token,
      email: account.email,
      name: account.name,
      business_name: account.business_name ?? undefined,
      rubro: account.rubro ?? undefined,
      license_key: license.key,
    },
  };
}

/** Cuenta de WalQo (misma que en la PC): /v1/session/*, sin sesión previa. */
async function sessionRoute(
  env: Env,
  action: string,
  body: Record<string, unknown>,
  ip: string,
): Promise<CallResult> {
  const auth = (path: string, payload: Record<string, unknown>) => licenseFetch(env, path, payload, false, ip);
  switch (action) {
    case "login":
      return openSession(env, str(body.email), str(body.password));
    case "register":
      return { ok: true, value: await auth("/v1/auth/register", { ...body, machine_id: WEB_MACHINE_ID }) };
    case "verify": {
      const email = str(body.email);
      const modality = body.modality === "desktop" || body.modality === "web" ? body.modality : undefined;
      await auth("/v1/auth/verify", {
        email,
        code: str(body.code),
        machine_id: WEB_MACHINE_ID,
        ...(modality ? { modality } : {}),
      });
      return openSession(env, email, null);
    }
    case "resend":
      return { ok: true, value: await auth("/v1/auth/resend", { email: str(body.email) }) };
    case "forgot":
      return { ok: true, value: await auth("/v1/auth/forgot", { email: str(body.email) }) };
    case "reset":
      return {
        ok: true,
        value: await auth("/v1/auth/reset", {
          email: str(body.email),
          code: str(body.code),
          password: str(body.password),
        }),
      };
    default:
      return failure("Error", "No encontrado.");
  }
}

function sameSecret(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Copias en R2, solo para el dueño del servicio (mismo secreto que license-api, WEB_SERVICE_SECRET):
 *   list     { account }        → copias de la cuenta
 *   now      { account }        → copia ahora mismo
 *   restore  { account, key }   → restaura esa copia (antes guarda el estado actual)
 */
async function adminBackups(
  request: Request,
  env: Env,
  action: string,
  cors: Record<string, string>,
): Promise<Response> {
  const secret = env.WEB_SERVICE_SECRET?.trim() ?? "";
  if (!sameSecret(request.headers.get("x-walqo-web-secret") ?? "", secret)) {
    return json(failure("Forbidden", "No autorizado."), 403, cors);
  }
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(await request.text()) as Record<string, unknown>;
  } catch {
    /* cuerpo vacío */
  }
  const account = str(body.account);
  if (!CLOUD_ACCOUNT_ID_RE.test(account)) return json(failure("Error", "Cuenta inválida."), 400, cors);
  if (!env.BACKUPS) return json(failure("Error", "Falta el bucket de copias (BACKUPS)."), 500, cors);

  if (action === "list") {
    const out: { key: string; size: number; uploaded: string }[] = [];
    for (const kind of ["daily", "monthly", "pre-restore"]) {
      const listed = await env.BACKUPS.list({ prefix: `${kind}/${account}/` });
      for (const o of listed.objects) out.push({ key: o.key, size: o.size, uploaded: o.uploaded.toISOString() });
    }
    return json({ ok: true, value: out }, 200, cors);
  }
  if (action === "now") return json(await storeFor(env, account).cloudBackupNow(), 200, cors);
  if (action === "restore") {
    const key = str(body.key);
    if (!CLOUD_BACKUP_KEY_RE.test(key)) return json(failure("Error", "Copia inválida."), 400, cors);
    return json(await storeFor(env, account).cloudRestore(key), 200, cors);
  }
  return json(failure("Error", "No encontrado."), 404, cors);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // CORS se arma primero: si el DO o el handler explotan, igual hay que devolver ACAO
    // (si no, el navegador solo muestra "CORS blocked" y tapa el 500 real).
    let cors: Record<string, string>;
    try {
      cors = corsHeaders(request, env);
    } catch {
      cors = {
        "Access-Control-Allow-Origin": "https://walqo.pro",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-WalQo-Staff",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      };
    }

    try {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

      const { pathname } = new URL(request.url);
      if (pathname === "/health") return json({ ok: true }, 200, cors);
      if (request.method === "POST" && pathname.startsWith("/admin/backups/")) {
        return await adminBackups(request, env, pathname.slice("/admin/backups/".length), cors);
      }
      if (request.method !== "POST" || !pathname.startsWith("/v1/")) {
        return json(failure("Error", "No encontrado."), 404, cors);
      }

      let body: Record<string, unknown> = {};
      try {
        body = decodeWire<Record<string, unknown>>(await request.text());
      } catch {
        /* cuerpo vacío o inválido */
      }

      if (pathname.startsWith("/v1/session/")) {
        const ip = request.headers.get("CF-Connecting-IP") ?? "local";
        const email = str(body.email).trim().toLowerCase();
        const [byIp, byEmail] = await Promise.all([
          env.LOGIN_IP_LIMIT?.limit({ key: `ip:${ip}` }),
          email ? env.LOGIN_EMAIL_LIMIT?.limit({ key: `email:${email}` }) : undefined,
        ]);
        if (byIp?.success === false || byEmail?.success === false) {
          return json(failure("AccountError", "Demasiados intentos. Esperá un minuto y probá de nuevo."), 429, cors);
        }
        try {
          return json(await sessionRoute(env, pathname.slice("/v1/session/".length), body, ip), 200, cors);
        } catch (error) {
          const name = error instanceof LicenseApiError ? "AccountError" : "Error";
          return json(failure(name, (error as Error).message), 200, cors);
        }
      }

      const token = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
      const session = token ? await readSession(env, token) : null;
      if (!session) {
        return json(failure("AuthError", "Tu sesión terminó. Iniciá sesión de nuevo."), 401, cors);
      }
      const store = storeFor(env, session.account);
      const auth = { epoch: session.epoch, staff: (request.headers.get("X-WalQo-Staff") ?? "").trim() };

      let result: CallResult;
      if (pathname === "/v1/rpc") {
        result = await store.rpc(str(body.m), str(body.f), (body.a as unknown[]) ?? [], auth);
      } else if (pathname === "/v1/sql") {
        const kind = body.kind === "select" ? "select" : "execute";
        result = await store.query(kind, str(body.sql), (body.params as unknown[]) ?? [], auth);
      } else if (pathname === "/v1/native") {
        result = await store.native(str(body.cmd), (body.args as Record<string, unknown>) ?? {}, auth);
      } else {
        return json(failure("Error", "No encontrado."), 404, cors);
      }
      if (!result.ok && result.error.name === "AuthError") return json(result, 401, cors);
      return json(result, 200, cors);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("[walqo-web] fetch failed:", message);
      return json(failure("Error", message || "Error del servidor."), 500, cors);
    }
  },
} satisfies ExportedHandler<Env>;
