/** Días sin saldar / sin cobros a partir de los cuales una cuenta corriente se marca vencida. */
export const OVERDUE_DAYS = 30;

/** Saldo hasta el cual se considera que la cuenta estuvo "en 0 o cerca de 0". */
export const NEAR_ZERO_AMOUNT = 1000;

/** Clave en `settings` para la regla de cuentas vencidas. */
export const OVERDUE_MODE_SETTING_KEY = "customer_overdue_mode";

/**
 * - `since_zero`: rojo si no saldó (o dejó cerca de 0) en los últimos 30 días.
 * - `since_payment`: rojo si no hubo ningún cobro en los últimos 30 días; un cobro parcial ya deja de marcarse.
 */
export type OverdueMode = "since_zero" | "since_payment";

export const DEFAULT_OVERDUE_MODE: OverdueMode = "since_zero";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Parsea timestamps de SQLite (`YYYY-MM-DD HH:MM:SS`, en UTC) o ISO 8601 a epoch ms.
 */
function parseTimestampMs(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized =
    /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(trimmed) && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(trimmed)
      ? `${trimmed.replace(" ", "T")}Z`
      : trimmed;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

export function parseOverdueMode(raw: string | null | undefined): OverdueMode {
  return raw === "since_payment" ? "since_payment" : DEFAULT_OVERDUE_MODE;
}

export interface OverdueAccountInput {
  balance: number;
  lastZeroAt?: string | null;
  lastPaymentAt?: string | null;
  mode?: OverdueMode;
  now?: Date | number;
}

/**
 * Devuelve los días enteros usados para marcar vencimiento, o `null` si no aplica
 * (saldo en 0 / cerca de 0, o sin fecha de referencia).
 */
export function getOverdueDays({
  balance,
  lastZeroAt,
  lastPaymentAt,
  mode = DEFAULT_OVERDUE_MODE,
  now = Date.now(),
}: OverdueAccountInput): number | null {
  if (roundCents(balance) <= roundCents(NEAR_ZERO_AMOUNT)) {
    return null;
  }

  const sinceMs =
    mode === "since_payment"
      ? (parseTimestampMs(lastPaymentAt) ?? parseTimestampMs(lastZeroAt))
      : parseTimestampMs(lastZeroAt);

  if (sinceMs === null) return null;
  const nowMs = typeof now === "number" ? now : now.getTime();
  const diffDays = Math.floor((nowMs - sinceMs) / MS_PER_DAY);
  return diffDays >= 0 ? diffDays : 0;
}

/**
 * True si la cuenta está vencida según la regla configurada.
 * - `since_zero`: debe más de `NEAR_ZERO_AMOUNT` y pasaron ≥ `OVERDUE_DAYS` desde el último “casi 0”.
 * - `since_payment`: debe más de `NEAR_ZERO_AMOUNT` y pasaron ≥ `OVERDUE_DAYS` desde el último cobro
 *   (si nunca cobró, se cuenta desde el inicio de la deuda).
 */
export function isOverdueAccount(input: OverdueAccountInput): boolean {
  const days = getOverdueDays(input);
  return days !== null && days >= OVERDUE_DAYS;
}

/** Texto corto para el tooltip / accesibilidad según la regla. */
export function overdueAccountHint(days: number, mode: OverdueMode = DEFAULT_OVERDUE_MODE): string {
  return mode === "since_payment" ? `Sin cobros hace ${days} días` : `Sin saldar hace ${days} días`;
}
