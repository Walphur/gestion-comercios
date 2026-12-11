import { getMachineId } from "./license";

const LICENSE_API_URL =
  (import.meta as { env?: { VITE_LICENSE_API_URL?: string } }).env?.VITE_LICENSE_API_URL ||
  "https://gestion-comercios-license.walphur.workers.dev";

export interface AuthRegisterResult {
  ok: boolean;
  needs_verification?: boolean;
  already_verified?: boolean;
  email_sent?: boolean;
  license_key?: string;
  message?: string;
  dev_code?: string;
  email_error?: string;
  error?: string;
}

export interface AuthVerifyResult {
  ok: boolean;
  verified?: boolean;
  email?: string;
  name?: string;
  business_name?: string;
  rubro?: string;
  license_key?: string;
  message?: string;
  error?: string;
}

export interface AuthLoginResult {
  ok: boolean;
  email?: string;
  name?: string;
  business_name?: string;
  rubro?: string;
  license_key?: string;
  message?: string;
  error?: string;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${LICENSE_API_URL}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T & { message?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.message || data.error || `Error ${res.status}`);
  }
  return data;
}

/** Lee atribución UTM del localStorage de walqo.pro.
 *  En Web (misma origen walqo.pro): funciona directamente.
 *  En Desktop (Tauri, origen distinto): devuelve null silenciosamente. */
export function readAttribution(): {
  first_touch?: Record<string, string | null>;
  last_touch?: Record<string, string | null>;
} | null {
  try {
    const consentRaw = localStorage.getItem("walqo:cookie-consent:v1");
    if (consentRaw) {
      const consent = JSON.parse(consentRaw) as { version?: number; marketing?: boolean };
      if (consent?.version === 1 && !consent.marketing) return null;
    } else {
      return null;
    }
    const first = localStorage.getItem("walqo_attribution_first");
    const last = localStorage.getItem("walqo_attribution_last");
    if (!first && !last) return null;
    return {
      first_touch: first ? JSON.parse(first) : undefined,
      last_touch: last ? JSON.parse(last) : undefined,
    };
  } catch {
    return null;
  }
}

export async function registerAccount(input: {
  email: string;
  name: string;
  password: string;
  business_name: string;
  rubro: string;
  phone?: string;
  heard_from?: string;
  previous_tool?: string;
  goal?: string;
  team_size?: string;
  seller_code?: string;
  /** Escritorio | Web: se fija en la licencia al verificar el email. */
  modality?: "desktop" | "web";
  /** Atribución UTM (first + last touch) leída de localStorage. Solo analítico. */
  attribution?: { first_touch?: Record<string, string | null>; last_touch?: Record<string, string | null> } | null;
}): Promise<AuthRegisterResult> {
  const machine_id = await getMachineId();
  const { attribution, ...rest } = input;
  return postJson("/v1/auth/register", {
    ...rest,
    machine_id,
    ...(attribution ? { attribution } : {}),
  });
}

/** Nombre del vendedor de ese código; error si no existe. */
export async function checkSellerCode(code: string): Promise<string> {
  const res = await fetch(`${LICENSE_API_URL}/v1/seller?code=${encodeURIComponent(code)}`);
  const data = (await res.json().catch(() => ({}))) as { name?: string; message?: string };
  if (!res.ok || !data.name) throw new Error(data.message || "Ese código de vendedor no existe.");
  return data.name;
}

export async function verifyAccountCode(
  email: string,
  code: string,
  modality?: "desktop" | "web",
): Promise<AuthVerifyResult> {
  const machine_id = await getMachineId();
  return postJson("/v1/auth/verify", {
    email,
    code,
    machine_id,
    ...(modality ? { modality } : {}),
  });
}

export async function resendAccountCode(email: string): Promise<AuthRegisterResult> {
  return postJson("/v1/auth/resend", { email });
}

export async function loginAccount(input: {
  email: string;
  password: string;
}): Promise<AuthLoginResult> {
  const machine_id = await getMachineId();
  return postJson("/v1/auth/login", { ...input, machine_id });
}

export async function forgotAccountPassword(email: string): Promise<AuthRegisterResult> {
  return postJson("/v1/auth/forgot", { email });
}

export async function resetAccountPassword(input: {
  email: string;
  code: string;
  password: string;
}): Promise<{ ok: boolean; message?: string; error?: string }> {
  return postJson("/v1/auth/reset", input);
}
