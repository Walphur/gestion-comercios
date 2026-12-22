/**
 * Copias automáticas de cada comercio de WalQo Web en R2 (bucket walqo-web-backups).
 *
 * - Una por día (daily/<cuenta>/AAAA-MM-DD): R2 las borra solas a los 35 días (regla de ciclo de vida).
 * - Una por mes (monthly/<cuenta>/AAAA-MM): se queda para siempre.
 * - Antes de restaurar una copia se guarda el estado actual (pre-restore/<cuenta>/…): también para siempre.
 * La copia es la misma que baja el administrador a mano (backup.ts); la licencia y la cuenta no viajan.
 */
import { backupBytesToBase64, createBackupBytes, restoreBackup } from "./backup";
import { currentEnv } from "./context";
import { readMeta, writeMeta } from "./meta";

/** Si el comercio no entró en tanto tiempo, se deja de copiar hasta que vuelva a entrar. */
const DORMANT_DAYS = 45;
const SEEN_EVERY_SEC = 3600;

const ID_RE = /^[\w-]{6,80}$/;
const KEY_RE = /^(daily|monthly|pre-restore)\/([\w-]{6,80})\/[\w.:-]+\.json\.gz$/;

const artDay = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(d);

export function accountIdFromMeta(): string | null {
  try {
    const id = (JSON.parse(readMeta("account") ?? "") as { id?: string }).id;
    return id && ID_RE.test(id) ? id : null;
  } catch {
    return null;
  }
}

/** Próxima copia: entre las 03:00 y las 06:00 de Argentina (06:00 y 09:00 UTC), repartida al azar. */
export function nextBackupTime(now = Date.now()): number {
  const base = new Date(now);
  base.setUTCHours(6, 0, 0, 0);
  let at = base.getTime() + Math.floor(Math.random() * 3 * 3_600_000);
  if (at <= now + 3_600_000) at += 86_400_000;
  return at;
}

/** Marca que el comercio está en uso. Devuelve cuándo quedó marcado (el llamador lo guarda por instancia). */
export function touchLastSeen(lastWritten: number): number {
  const now = Math.floor(Date.now() / 1000);
  if (now - lastWritten < SEEN_EVERY_SEC) return lastWritten;
  writeMeta("last_seen", String(now));
  return now;
}

export function isDormant(): boolean {
  const seen = Number(readMeta("last_seen") ?? "0");
  if (!seen) return false;
  return Date.now() / 1000 - seen > DORMANT_DAYS * 86_400;
}

export interface CloudBackupResult {
  keys: string[];
  tables: number;
  rows: number;
  bytes: number;
}

/** Guarda la copia de hoy (y la del mes si todavía no hay). */
export async function saveCloudBackup(kind: "daily" | "pre-restore" = "daily"): Promise<CloudBackupResult | null> {
  const bucket = currentEnv().BACKUPS;
  const account = accountIdFromMeta();
  if (!bucket || !account) return null;
  const made = await createBackupBytes();
  const meta = { customMetadata: { tables: String(made.tables), rows: String(made.rows) } };
  const keys: string[] = [];
  if (kind === "pre-restore") {
    const key = `pre-restore/${account}/${new Date().toISOString().replace(/[:.]/g, "-")}.json.gz`;
    await bucket.put(key, made.bytes, meta);
    keys.push(key);
  } else {
    const day = artDay();
    const dailyKey = `daily/${account}/${day}.json.gz`;
    await bucket.put(dailyKey, made.bytes, meta);
    keys.push(dailyKey);
    const monthlyKey = `monthly/${account}/${day.slice(0, 7)}.json.gz`;
    if (!(await bucket.head(monthlyKey))) {
      await bucket.put(monthlyKey, made.bytes, meta);
      keys.push(monthlyKey);
    }
  }
  writeMeta("last_cloud_backup", new Date().toISOString());
  return { keys, tables: made.tables, rows: made.rows, bytes: made.bytes.byteLength };
}

/** Restaura una copia de R2 (solo de esta cuenta). Antes guarda el estado actual. */
export async function restoreCloudBackup(key: string): Promise<{ tables: number; rows: number; safety: string[] }> {
  const bucket = currentEnv().BACKUPS;
  const account = accountIdFromMeta();
  if (!bucket || !account) throw new Error("Las copias en la nube no están disponibles.");
  const match = KEY_RE.exec(key);
  if (!match || match[2] !== account) throw new Error("Esa copia no es de este comercio.");
  const object = await bucket.get(key);
  if (!object) throw new Error("No existe esa copia.");
  const bytes = new Uint8Array(await object.arrayBuffer());
  const safety = (await saveCloudBackup("pre-restore"))?.keys ?? [];
  const restored = await restoreBackup(backupBytesToBase64(bytes));
  return { ...restored, safety };
}

export { KEY_RE as CLOUD_BACKUP_KEY_RE, ID_RE as CLOUD_ACCOUNT_ID_RE };
