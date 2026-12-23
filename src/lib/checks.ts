/** Plazo máximo de un cheque de pago diferido, desde la fecha en que se hizo. */
export const CHECK_MAX_DEFER_DAYS = 360;
/** Días para presentar el cheque al banco desde la fecha de pago. */
export const CHECK_PRESENT_DAYS = 30;
/** Aviso cuando faltan estos días o menos para la fecha de pago. */
export const CHECK_ALERT_DAYS = 7;
/** Desde este importe, ARCA pide identificar al consumidor final. */
export const CF_ID_THRESHOLD = 10_000_000;
/** Cobro con cheque. Sin este valor, queda apagado. */
export const CHECKS_ENABLED_SETTING = "checks_enabled";

export type CheckStatus = "en_cartera" | "depositado" | "cobrado" | "rechazado" | "entregado" | "anulado";

export const CHECK_STATUS_LABEL: Record<CheckStatus, string> = {
  en_cartera: "En cartera",
  depositado: "Depositado",
  cobrado: "Cobrado",
  rechazado: "Rechazado",
  entregado: "Entregado",
  anulado: "Anulado",
};

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function isValidDni(value: string): boolean {
  const d = digitsOnly(value);
  return d.length >= 7 && d.length <= 8 && Number(d) > 0;
}

function parseYmd(ymd: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) {
    return null;
  }
  return d;
}

export function daysBetween(fromYmd: string, toYmd: string): number | null {
  const a = parseYmd(fromYmd);
  const b = parseYmd(toYmd);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function addDaysYmd(ymd: string, days: number): string | null {
  const d = parseYmd(ymd);
  if (!d) return null;
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayLocalYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Texto corto: «a 30 días · faltan 12» o «ya se puede cobrar». */
export function checkDueLabel(issueDate: string | null, dueDate: string, today = todayLocalYmd()): string {
  const plazo = issueDate ? daysBetween(issueDate, dueDate) : null;
  const left = daysBetween(today, dueDate);
  const plazoText = plazo != null && plazo > 0 ? `a ${plazo} día${plazo === 1 ? "" : "s"}` : "al día";
  if (left == null) return plazoText;
  if (left > 0) return `${plazoText} · faltan ${left} día${left === 1 ? "" : "s"}`;
  if (left === 0) return `${plazoText} · se cobra hoy`;
  const late = Math.abs(left);
  const limit = addDaysYmd(dueDate, CHECK_PRESENT_DAYS);
  const presentLeft = limit ? daysBetween(today, limit) : null;
  if (presentLeft != null && presentLeft < 0) return `${plazoText} · venció el plazo de cobro`;
  return `${plazoText} · hace ${late} día${late === 1 ? "" : "s"} que se puede cobrar`;
}

export function checkNeedsAttention(status: string, dueDate: string, today = todayLocalYmd()): boolean {
  if (status !== "en_cartera" && status !== "depositado") return false;
  const left = daysBetween(today, dueDate);
  if (left == null) return false;
  return left <= CHECK_ALERT_DAYS;
}
