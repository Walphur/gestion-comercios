/** Días sin saldar a partir de los cuales una cuenta corriente se marca vencida. */
export const OVERDUE_DAYS = 30;

/** Saldo hasta el cual se considera que la cuenta estuvo "en 0 o cerca de 0". */
export const NEAR_ZERO_AMOUNT = 1000;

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

export interface OverdueAccountInput {
  balance: number;
  lastZeroAt: string | null | undefined;
  now?: Date | number;
}

/**
 * Devuelve los días enteros transcurridos desde `lastZeroAt` hasta `now` cuando el
 * cliente debe más de `NEAR_ZERO_AMOUNT`. Si el saldo está en 0 o cerca de 0, o no hay
 * fecha válida, devuelve `null`.
 */
export function getOverdueDays({
  balance,
  lastZeroAt,
  now = Date.now(),
}: OverdueAccountInput): number | null {
  if (roundCents(balance) <= roundCents(NEAR_ZERO_AMOUNT)) {
    return null;
  }
  const sinceMs = parseTimestampMs(lastZeroAt);
  if (sinceMs === null) return null;
  const nowMs = typeof now === "number" ? now : now.getTime();
  const diffDays = Math.floor((nowMs - sinceMs) / MS_PER_DAY);
  return diffDays >= 0 ? diffDays : 0;
}

/**
 * True si el cliente debe más de `NEAR_ZERO_AMOUNT` y pasaron al menos `OVERDUE_DAYS`
 * días desde la última vez que su saldo estuvo en 0 o cerca de 0.
 */
export function isOverdueAccount(input: OverdueAccountInput): boolean {
  const days = getOverdueDays(input);
  return days !== null && days >= OVERDUE_DAYS;
}
