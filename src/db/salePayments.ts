import { getDb } from "./index";
import { roundMoney } from "./supplierAccounts";
import { transferAccountFor } from "../lib/paymentOptions";

export interface SalePaymentLine {
  payment_method: string;
  amount: number;
  installments?: number | null;
  /** Cuenta de Tesorería elegida para una transferencia. */
  treasury_account_id?: number | null;
}

export interface SalePaymentRow extends SalePaymentLine {
  id: number;
  sale_id: number;
  sort_order: number;
}

function isFiadoMethod(method: string): boolean {
  const key = method.trim().toLowerCase();
  return key === "fiado" || key === "cuenta_corriente";
}

/** Normaliza líneas: montos > 0, suma ≈ total. Si no hay líneas, una sola con el medio de la venta. */
export function normalizeSalePayments(
  total: number,
  paymentMethod: string,
  payments: SalePaymentLine[] | null | undefined,
  installments?: number | null,
): SalePaymentLine[] {
  const target = roundMoney(total);
  const raw = (payments ?? [])
    .map((p) => ({
      payment_method: (p.payment_method || "").trim().toLowerCase() || "efectivo",
      amount: roundMoney(Number(p.amount) || 0),
      installments: p.installments ?? null,
      treasury_account_id: transferAccountFor(p.payment_method, p.treasury_account_id),
    }))
    .filter((p) => p.amount > 0.004);

  const lines: SalePaymentLine[] =
    raw.length > 0
      ? raw
      : [
          {
            payment_method: (paymentMethod || "efectivo").trim().toLowerCase() || "efectivo",
            amount: target,
            installments: installments ?? null,
          },
        ];

  const sum = roundMoney(lines.reduce((a, p) => a + p.amount, 0));
  if (Math.abs(sum - target) > 0.02) {
    throw new Error(
      `Los medios de pago suman ${sum.toFixed(2)} y la venta es ${target.toFixed(2)}. Ajustá los montos.`,
    );
  }
  // Corrección de centavos en la última línea.
  if (lines.length > 0 && Math.abs(sum - target) > 0.0001) {
    const last = lines[lines.length - 1]!;
    last.amount = roundMoney(last.amount + (target - sum));
  }
  return lines;
}

/** Medio guardado en `sales.payment_method` (compat reportes viejos / filtros). */
export function primaryPaymentMethod(lines: SalePaymentLine[]): string {
  if (lines.length === 1) return lines[0]!.payment_method;
  return "mixto";
}

export function fiadoAmountFromLines(lines: SalePaymentLine[]): number {
  return roundMoney(
    lines.filter((p) => isFiadoMethod(p.payment_method)).reduce((a, p) => a + p.amount, 0),
  );
}

export function collectedAmountFromLines(lines: SalePaymentLine[]): number {
  return roundMoney(
    lines.filter((p) => !isFiadoMethod(p.payment_method)).reduce((a, p) => a + p.amount, 0),
  );
}

export async function listSalePayments(saleId: number): Promise<SalePaymentRow[]> {
  const db = await getDb();
  return db.select<SalePaymentRow[]>(
    `SELECT id, sale_id, payment_method, amount, installments, sort_order, treasury_account_id
     FROM sale_payments WHERE sale_id = $1 ORDER BY sort_order, id`,
    [saleId],
  );
}

export async function replaceSalePayments(saleId: number, lines: SalePaymentLine[]): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM sale_payments WHERE sale_id = $1", [saleId]);
  let i = 0;
  for (const line of lines) {
    await db.execute(
      `INSERT INTO sale_payments (sale_id, payment_method, amount, installments, sort_order, treasury_account_id)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        saleId,
        line.payment_method,
        line.amount,
        line.payment_method === "crédito" ? line.installments ?? null : null,
        i++,
        transferAccountFor(line.payment_method, line.treasury_account_id),
      ],
    );
  }
}

/** Monto a cuenta de una venta (líneas fiado, o total si era fiado puro sin filas). */
export async function getSaleFiadoAmount(
  saleId: number,
  fallbackMethod: string,
  fallbackTotal: number,
): Promise<number> {
  const rows = await listSalePayments(saleId);
  if (rows.length > 0) return fiadoAmountFromLines(rows);
  return isFiadoMethod(fallbackMethod) ? roundMoney(fallbackTotal) : 0;
}
