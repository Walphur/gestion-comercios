import { getDb } from "./index";

/**
 * Ejecuta trabajo de negocio en una única transacción SQLite.
 * BEGIN IMMEDIATE → COMMIT; ante cualquier error → ROLLBACK.
 *
 * Requiere que el pool SQLite del plugin tenga max_connections=1
 * (vendored en src-tauri/vendor/tauri-plugin-sql). Con más de una
 * conexión, cada execute() puede usar otro handle y las TX quedan huérfanas.
 *
 * - Serializa TXs en JS (una sola a la vez sobre la conexión del plugin).
 * - Antes de BEGIN hace ROLLBACK preventivo por si quedó una TX abierta.
 */

let txChain: Promise<unknown> = Promise.resolve();
/** Solo ejecutar ROLLBACK preventivo si la TX previa terminó con error (ahorra 1 IPC por TX). */
let needsOrphanCleanup = false;

function rawMsg(e: unknown): string {
  if (e instanceof Error) return e.message;
  return String(e);
}

function isNestedTxError(e: unknown): boolean {
  const m = rawMsg(e).toLowerCase();
  return (
    m.includes("within a transaction") ||
    m.includes("cannot start a transaction") ||
    m.includes("transaction within")
  );
}

function isBusyError(e: unknown): boolean {
  const m = rawMsg(e).toLowerCase();
  return (
    m.includes("database is locked") ||
    m.includes("database is busy") ||
    m.includes("sqlite_busy") ||
    m.includes("sqlite_locked") ||
    (m.includes("busy") && m.includes("database"))
  );
}

async function clearOrphanTransaction(): Promise<void> {
  const db = await getDb();
  try {
    await db.execute("ROLLBACK");
  } catch {
    /* no había TX abierta — normal */
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** En WalQo Web (workers/walqo-web) la base no acepta BEGIN: la transacción la abre el servidor. */
type HostTransaction = <T>(fn: () => Promise<T>) => Promise<T>;

export async function withImmediateTransaction<T>(fn: () => Promise<T>): Promise<T> {
  const hostTx = (globalThis as { __walqoHostTransaction?: HostTransaction }).__walqoHostTransaction;
  if (hostTx) return hostTx(fn);

  const run = async (): Promise<T> => {
    const db = await getDb();
    // Cada BEGIN espera hasta 3 s (busy_timeout del plugin): 5 intentos ≈ 16 s, no más.
    const maxAttempts = 5;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (needsOrphanCleanup || attempt > 1) {
        await clearOrphanTransaction();
        needsOrphanCleanup = false;
      }

      try {
        await db.execute("BEGIN IMMEDIATE");
      } catch (error) {
        lastError = error;
        needsOrphanCleanup = true;
        if ((isBusyError(error) || isNestedTxError(error)) && attempt < maxAttempts) {
          await clearOrphanTransaction();
          needsOrphanCleanup = false;
          await sleep(50 * attempt * attempt);
          continue;
        }
        if (isNestedTxError(error)) {
          throw new Error(
            "La base quedó en un estado inconsistente. Cerrá y volvé a abrir la app, e intentá de nuevo.",
          );
        }
        if (isBusyError(error)) {
          throw new Error(
            "La base de datos está ocupada (otra operación en curso). Esperá un segundo e intentá de nuevo.",
          );
        }
        throw error;
      }

      try {
        const result = await fn();
        await db.execute("COMMIT");
        needsOrphanCleanup = false;
        return result;
      } catch (error) {
        needsOrphanCleanup = true;
        try {
          await db.execute("ROLLBACK");
          needsOrphanCleanup = false;
        } catch {
          /* ok */
        }
        lastError = error;
        if ((isBusyError(error) || isNestedTxError(error)) && attempt < maxAttempts) {
          await sleep(50 * attempt * attempt);
          continue;
        }
        throw error;
      }
    }

    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  };

  const next = txChain.then(run, run);
  // No bloquear la cola si esta TX falla.
  txChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}
