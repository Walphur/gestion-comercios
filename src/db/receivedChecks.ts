import { getDb } from "./index";
import { withImmediateTransaction } from "./tx";
import { roundMoney } from "./supplierAccounts";
import {
  CHECK_ALERT_DAYS,
  CHECK_MAX_DEFER_DAYS,
  daysBetween,
  digitsOnly,
  todayLocalYmd,
  type CheckStatus,
} from "../lib/checks";
import type { SalePaymentLine } from "./salePayments";

export interface CheckInput {
  amount: number;
  number: string;
  bank: string;
  issue_date?: string | null;
  due_date: string;
  issuer_name?: string | null;
  issuer_cuit?: string | null;
}

export interface ReceivedCheck {
  id: number;
  sale_id: number | null;
  customer_id: number | null;
  customer_name: string | null;
  amount: number;
  number: string;
  bank: string;
  issue_date: string | null;
  due_date: string;
  issuer_name: string;
  issuer_cuit: string;
  status: CheckStatus;
  notes: string;
  created_at: string;
  updated_at: string;
  sale_doc: string | null;
}

const STATUSES: CheckStatus[] = ["en_cartera", "depositado", "cobrado", "rechazado", "entregado", "anulado"];

export function chequeAmountFromLines(lines: SalePaymentLine[]): number {
  return roundMoney(
    lines.filter((p) => p.payment_method.trim().toLowerCase() === "cheque").reduce((a, p) => a + p.amount, 0),
  );
}

function cleanCheck(raw: CheckInput, today: string): CheckInput {
  const amount = roundMoney(Number(raw.amount) || 0);
  const number = (raw.number || "").trim();
  const bank = (raw.bank || "").trim();
  const due = (raw.due_date || "").trim();
  const issue = (raw.issue_date || "").trim() || today;
  if (amount <= 0) throw new Error("El importe del cheque tiene que ser mayor a cero.");
  if (!number) throw new Error("Cargá el número del cheque.");
  if (!bank) throw new Error("Cargá el banco del cheque.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) throw new Error("Cargá la fecha de pago del cheque.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issue)) throw new Error("La fecha en que se hizo el cheque no es válida.");
  const plazo = daysBetween(issue, due);
  if (plazo == null) throw new Error("Las fechas del cheque no son válidas.");
  if (plazo < 0) throw new Error("La fecha de pago no puede ser anterior al día en que se hizo el cheque.");
  if (plazo > CHECK_MAX_DEFER_DAYS) {
    throw new Error("Un cheque de pago diferido no puede vencer a más de 360 días.");
  }
  const cuit = digitsOnly(raw.issuer_cuit || "");
  if (cuit && cuit.length !== 11) throw new Error("El CUIT del librador tiene que tener 11 números.");
  return {
    amount,
    number,
    bank,
    issue_date: issue,
    due_date: due,
    issuer_name: (raw.issuer_name || "").trim(),
    issuer_cuit: cuit,
  };
}

/** Guarda los cheques de la venta. Tiene que correr dentro de la transacción de la venta. */
export async function saveChecksForSale(
  saleId: number,
  customerId: number | null,
  lines: SalePaymentLine[],
  checks: CheckInput[] | null | undefined,
): Promise<void> {
  const expected = chequeAmountFromLines(lines);
  const list = checks ?? [];
  if (expected <= 0.004) {
    if (list.length > 0) throw new Error("Hay cheques cargados pero la venta no se cobró con cheque.");
    return;
  }
  if (list.length === 0) throw new Error("Cargá los datos del cheque.");
  const today = todayLocalYmd();
  const cleaned = list.map((c) => cleanCheck(c, today));
  const sum = roundMoney(cleaned.reduce((a, c) => a + c.amount, 0));
  if (Math.abs(sum - expected) > 0.02) {
    throw new Error(
      `Los cheques suman ${sum.toFixed(2)} y el cobro con cheque es ${expected.toFixed(2)}.`,
    );
  }
  const db = await getDb();
  const now = new Date().toISOString();
  for (const c of cleaned) {
    await db.execute(
      `INSERT INTO received_checks
         (sale_id, customer_id, amount, number, bank, issue_date, due_date, issuer_name, issuer_cuit, status, notes, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'en_cartera', '', $10, $10)`,
      [saleId, customerId, c.amount, c.number, c.bank, c.issue_date, c.due_date, c.issuer_name, c.issuer_cuit, now],
    );
  }
}

export async function listReceivedChecks(): Promise<ReceivedCheck[]> {
  const db = await getDb();
  return db.select<ReceivedCheck[]>(
    `SELECT ch.id, ch.sale_id, ch.customer_id, c.name AS customer_name, ch.amount, ch.number, ch.bank,
            ch.issue_date, ch.due_date, ch.issuer_name, ch.issuer_cuit, ch.status, ch.notes,
            ch.created_at, ch.updated_at, s.doc_number AS sale_doc
     FROM received_checks ch
     LEFT JOIN customers c ON c.id = ch.customer_id
     LEFT JOIN sales s ON s.id = ch.sale_id
     ORDER BY ch.due_date ASC, ch.id ASC`,
  );
}

export async function countChecksNeedingAttention(): Promise<number> {
  const rows = await listReceivedChecks();
  const today = todayLocalYmd();
  return rows.filter((r) => r.status === "en_cartera" || r.status === "depositado").filter((r) => {
    const left = daysBetween(today, r.due_date);
    return left != null && left <= CHECK_ALERT_DAYS;
  }).length;
}

export async function saleHasChecks(saleId: number): Promise<boolean> {
  const db = await getDb();
  const rows = await db.select<{ n: number }[]>(
    "SELECT COUNT(*) AS n FROM received_checks WHERE sale_id = $1 AND status != 'anulado'",
    [saleId],
  );
  return (rows[0]?.n ?? 0) > 0;
}

/** Al anular la venta, los cheques que siguen en el local quedan anulados. */
export async function cancelChecksForVoidedSale(saleId: number): Promise<void> {
  const db = await getDb();
  const rows = await db.select<{ status: string }[]>(
    "SELECT status FROM received_checks WHERE sale_id = $1",
    [saleId],
  );
  if (rows.some((r) => r.status !== "en_cartera" && r.status !== "anulado")) {
    throw new Error("Esta venta tiene un cheque que ya se depositó, cobró o entregó. No se puede anular así.");
  }
  await db.execute(
    `UPDATE received_checks SET status = 'anulado', updated_at = $2
     WHERE sale_id = $1 AND status = 'en_cartera'`,
    [saleId, new Date().toISOString()],
  );
}

export async function assertSaleChecksEditable(
  saleId: number,
  newTotal: number,
  oldTotal: number,
  newMethod?: string,
  oldMethod?: string,
): Promise<void> {
  if (!(await saleHasChecks(saleId))) return;
  if (Math.abs(newTotal - oldTotal) > 0.02) {
    throw new Error("Esta venta se cobró con cheque. Si cambia el importe, anulala y volvé a cargarla.");
  }
  const next = (newMethod ?? "").trim().toLowerCase();
  const prev = (oldMethod ?? "").trim().toLowerCase();
  if (next && prev && next !== prev) {
    throw new Error("Esta venta se cobró con cheque. Si cambia el medio de pago, anulala y volvé a cargarla.");
  }
}

export async function cancelOpenChecksIfPaymentChanged(saleId: number, paymentMethod: string): Promise<void> {
  if (paymentMethod.trim().toLowerCase() === "cheque" || paymentMethod.trim().toLowerCase() === "mixto") return;
  const db = await getDb();
  const rows = await db.select<{ status: string }[]>(
    "SELECT status FROM received_checks WHERE sale_id = $1 AND status != 'anulado'",
    [saleId],
  );
  if (rows.length === 0) return;
  if (rows.some((r) => r.status !== "en_cartera")) {
    throw new Error("El cheque de esta venta ya se movió. No se puede cambiar el medio de pago.");
  }
  await db.execute(
    `UPDATE received_checks SET status = 'anulado', updated_at = $2
     WHERE sale_id = $1 AND status = 'en_cartera'`,
    [saleId, new Date().toISOString()],
  );
}

export async function setCheckStatus(id: number, status: CheckStatus, note?: string): Promise<void> {
  if (!STATUSES.includes(status) || status === "anulado") throw new Error("Estado de cheque no válido.");
  await withImmediateTransaction(async () => {
    const db = await getDb();
    const rows = await db.select<ReceivedCheck[]>("SELECT * FROM received_checks WHERE id = $1", [id]);
    const row = rows[0];
    if (!row) throw new Error("Cheque no encontrado.");
    if (row.status === "anulado") throw new Error("Este cheque quedó anulado con la venta.");
    if (row.status === "cobrado" || row.status === "rechazado" || row.status === "entregado") {
      throw new Error("Este cheque ya está cerrado.");
    }
    const allowed: Record<string, CheckStatus[]> = {
      en_cartera: ["depositado", "entregado", "cobrado", "rechazado"],
      depositado: ["cobrado", "rechazado"],
    };
    if (!(allowed[row.status] ?? []).includes(status)) {
      throw new Error("Ese cambio de estado no corresponde.");
    }
    const notes = note?.trim() ? `${row.notes ? `${row.notes} · ` : ""}${note.trim()}` : row.notes;
    await db.execute(
      "UPDATE received_checks SET status = $2, notes = $3, updated_at = $4 WHERE id = $1",
      [id, status, notes, new Date().toISOString()],
    );
    if (status === "rechazado" && row.customer_id) {
      const { addCustomerBalanceDelta } = await import("./customers");
      await addCustomerBalanceDelta(
        row.customer_id,
        row.amount,
        "cheque_rechazado",
        "check",
        row.id,
        `Cheque ${row.number} de ${row.bank} rechazado`,
      );
    }
  });
}
