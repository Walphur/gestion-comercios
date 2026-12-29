import type { Sale, SaleItem } from "../types";
import { getDb } from "./index";
import {
  addCustomerBalance,
  assertCreditAvailable,
  subtractCustomerBalance,
} from "./customers";
import { deductStockForSale, restoreStockForSale } from "./stock";
import { deductBagLooseForSale, restoreBagLooseForSale } from "./bagLoose";
import { withImmediateTransaction } from "./tx";
import { assertCanRecordSale, loadSalePlanGate, type SalePlanGate } from "../lib/planLimits";
import { tnEnqueueStockPush } from "../lib/tiendaNube";
import { normalizeInstallments } from "../lib/paymentSurcharges";
import { normalizeSaleNote } from "../lib/saleNote";
import type { BagLooseMode } from "../lib/bagLoose";
import {
  fiadoAmountFromLines,
  getSaleFiadoAmount,
  normalizeSalePayments,
  primaryPaymentMethod,
  listSalePayments,
  replaceSalePayments,
  type SalePaymentLine,
} from "./salePayments";
import { SANLUISENA_ENABLED_SETTING, SANLUISENA_METHOD, transferAccountFor } from "../lib/paymentOptions";

export type SaleOrderType = "counter" | "takeaway" | "delivery";

export interface SaleItemInput {
  product_id: number | null;
  variant_id: number | null;
  name: string;
  qty: number;
  unit_price: number;
  discount_pct: number;
  line_total: number;
  stock_qty?: number;
  /** JSON [{product_id, qty}] guarniciones a descontar por unidad vendida. */
  side_json?: string | null;
  /** Bolsa / suelto. */
  sale_mode?: BagLooseMode | null;
  /** Snapshot de garantía en meses. */
  warranty_months?: number | null;
  /** El cliente paga y deja la mercadería en el local. El stock baja al despachar. */
  hold_acopio?: boolean;
}

type SideDeduction = { product_id: number; qty: number };

function parseSideJson(raw: string | null | undefined): SideDeduction[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SideDeduction[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => s && s.product_id > 0 && s.qty > 0);
  } catch {
    return [];
  }
}

async function deductSides(
  sideJson: string | null | undefined,
  lineQty: number,
  saleId: number,
  userId: number | null,
): Promise<void> {
  if (lineQty <= 0) return;
  for (const s of parseSideJson(sideJson)) {
    await deductStockForSale(s.product_id, s.qty * lineQty, saleId, userId);
  }
}

async function restoreSides(
  sideJson: string | null | undefined,
  lineQty: number,
  saleId: number,
  userId: number | null,
): Promise<void> {
  if (lineQty <= 0) return;
  for (const s of parseSideJson(sideJson)) {
    await restoreStockForSale(s.product_id, s.qty * lineQty, saleId, userId);
  }
}

export interface SaleInput {
  subtotal: number;
  discount_pct: number;
  total: number;
  payment_method: string;
  /** Cuotas con crédito; se ignora en otros medios. */
  installments?: number | null;
  /** Varios medios (suma = total). Si falta, se usa payment_method + total. */
  payments?: SalePaymentLine[] | null;
  /** Cuenta de la transferencia cuando la venta va con un solo medio. */
  treasury_account_id?: number | null;
  /** Detalle libre (quién retiró, para qué…). */
  note?: string | null;
  paid: number | null;
  change_due: number | null;
  user_id?: number | null;
  cash_session_id?: number | null;
  customer_id?: number | null;
  /** DNI para la factura cuando no hay cliente cargado. No crea un cliente. */
  fiscal_doc?: string | null;
  /** Cheques recibidos. La suma tiene que coincidir con lo cobrado con cheque. */
  checks?: import("./receivedChecks").CheckInput[] | null;
  mp_order_id?: string | null;
  mp_payment_id?: string | null;
  payway_payment_id?: string | null;
  payway_intention_id?: string | null;
  order_type?: SaleOrderType;
  pickup_name?: string | null;
  pickup_phone?: string | null;
  delivery_address?: string | null;
  delivery_rider?: string | null;
  /** Profesional que atendió (comisiones). */
  resource_id?: number | null;
  appointment_id?: number | null;
  items: SaleItemInput[];
}

const FIADO_METHODS = ["fiado", "cuenta_corriente"];

export function isFiado(method: string): boolean {
  return FIADO_METHODS.includes(method.toLowerCase());
}

async function allocateSaleDocAndDeviceMeta(): Promise<{
  docNumber: string;
  device_code: string;
  device_name: string | null;
}> {
  const db = await getDb();
  const metaRows = await db.select<{ key: string; value: string }[]>(
    "SELECT key, value FROM settings WHERE key IN ('lan_sync_device_code', 'lan_sync_device_name', 'lan_sync_device_id')",
  );
  const meta = new Map(metaRows.map((r) => [r.key, r.value]));
  let code = (meta.get("lan_sync_device_code") || "").trim().toUpperCase();
  if (!code) {
    const id = (meta.get("lan_sync_device_id") || "").trim();
    code = id.length >= 4 ? `PC${id.slice(0, 4).toUpperCase()}` : "PC00";
    await db.execute(
      `INSERT INTO settings (key, value) VALUES ('lan_sync_device_code', $1)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [code],
    );
  }
  const seqRows = await db.select<{ next_value: number }[]>(
    `SELECT next_value FROM document_sequences
     WHERE device_code = $1 AND doc_type = 'V' LIMIT 1`,
    [code],
  );
  const next = seqRows[0]?.next_value ?? 1;
  await db.execute(
    `INSERT INTO document_sequences (device_code, doc_type, next_value)
     VALUES ($1, 'V', $2)
     ON CONFLICT(device_code, doc_type) DO UPDATE SET next_value = excluded.next_value`,
    [code, next + 1],
  );
  const deviceName = (meta.get("lan_sync_device_name") || "").trim();
  return {
    docNumber: `${code}-V-${String(next).padStart(8, "0")}`,
    device_code: code || "PC00",
    device_name: deviceName || null,
  };
}

/**
 * Cuerpo de la venta. Debe correr dentro de withImmediateTransaction.
 * `gate` se obtiene con loadSalePlanGate() antes de abrir la transacción.
 */
export async function recordSaleWithinTransaction(
  sale: SaleInput,
  gate: SalePlanGate,
): Promise<number> {
  await assertCanRecordSale(gate);
  if (sale.cash_session_id == null) {
    throw new Error("Abrí el turno de caja antes de registrar una venta.");
  }
  if (sale.items.length === 0) {
    throw new Error("La venta debe tener al menos un producto.");
  }

  const paymentLines = normalizeSalePayments(
    sale.total,
    sale.payment_method,
    sale.payments,
    sale.installments,
  );
  const method = primaryPaymentMethod(paymentLines);
  if (sale.treasury_account_id != null) {
    for (const line of paymentLines) {
      line.treasury_account_id ??= transferAccountFor(line.payment_method, sale.treasury_account_id);
    }
  }
  if (paymentLines.some((p) => p.payment_method === SANLUISENA_METHOD)) {
    const { getSetting } = await import("./settings");
    if ((await getSetting(SANLUISENA_ENABLED_SETTING)) !== "1") {
      throw new Error("El cobro con Sanluiseña está desactivado. Se activa en Configuración.");
    }
  }
  const { chequeAmountFromLines } = await import("./receivedChecks");
  if (chequeAmountFromLines(paymentLines) > 0.004) {
    const { getSetting } = await import("./settings");
    const { CHECKS_ENABLED_SETTING } = await import("../lib/checks");
    if ((await getSetting(CHECKS_ENABLED_SETTING)) !== "1") {
      throw new Error("El cobro con cheque está desactivado. Se activa en Configuración.");
    }
  }
  const onAccount = fiadoAmountFromLines(paymentLines);
  if (onAccount > 0.004 && !sale.customer_id) {
    throw new Error("Seleccioná un cliente para vender a cuenta corriente.");
  }
  const { acopioEnabled, insertDispatch } = await import("./acopio");
  const acopioOn = await acopioEnabled();
  const wantsHold = acopioOn && sale.items.some((it) => it.hold_acopio && it.product_id != null && !it.sale_mode);
  if (wantsHold && !sale.customer_id) {
    throw new Error("Seleccioná un cliente para dejar mercadería en acopio.");
  }
  if (onAccount > 0.004 && sale.customer_id) {
    await assertCreditAvailable(sale.customer_id, onAccount);
  }

  const creditLine = paymentLines.find((p) => p.payment_method === "crédito");
  const saleInstallments = normalizeInstallments(
    creditLine ? "crédito" : method,
    creditLine?.installments ?? sale.installments,
  );

  const db = await getDb();
  const { docNumber, device_code, device_name } = await allocateSaleDocAndDeviceMeta();
  const saleSyncId = crypto.randomUUID().replace(/-/g, "");

  const orderType = sale.order_type ?? "counter";
  const pickupName = sale.pickup_name?.trim() || null;
  const pickupPhone = sale.pickup_phone?.trim() || null;
  const deliveryAddress =
    orderType === "delivery" ? sale.delivery_address?.trim() || null : null;
  const deliveryRider = sale.delivery_rider?.trim() || null;

  const res = await db.execute(
    `INSERT INTO sales
       (subtotal, discount_pct, total, payment_method, paid, change_due, user_id,
        cash_session_id, customer_id, mp_order_id, mp_payment_id, payway_payment_id,
        payway_intention_id, doc_number, sync_id,
        device_code, device_name, order_type, pickup_name, pickup_phone,
        delivery_address, delivery_rider, resource_id, appointment_id, installments, note, fiscal_doc)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27)`,
    [
      sale.subtotal,
      sale.discount_pct,
      sale.total,
      method,
      sale.paid,
      sale.change_due,
      sale.user_id ?? null,
      sale.cash_session_id ?? null,
      sale.customer_id ?? null,
      sale.mp_order_id ?? null,
      sale.mp_payment_id ?? null,
      sale.payway_payment_id ?? null,
      sale.payway_intention_id ?? null,
      docNumber,
      saleSyncId,
      device_code,
      device_name,
      orderType,
      pickupName,
      pickupPhone,
      deliveryAddress,
      deliveryRider,
      sale.resource_id ?? null,
      sale.appointment_id ?? null,
      saleInstallments,
      normalizeSaleNote(sale.note),
      sale.fiscal_doc?.replace(/\D/g, "") || null,
    ],
  );
  const saleId = res.lastInsertId as number;
  await replaceSalePayments(saleId, paymentLines);
  const { saveChecksForSale } = await import("./receivedChecks");
  await saveChecksForSale(saleId, sale.customer_id ?? null, paymentLines, sale.checks);

  let heldAny = false;
  for (const it of sale.items) {
    const stockQty = it.stock_qty ?? it.qty;
    const saleMode = it.sale_mode === "bag" || it.sale_mode === "loose" ? it.sale_mode : null;
    const hold =
      acopioOn &&
      Boolean(it.hold_acopio) &&
      it.product_id != null &&
      !saleMode &&
      stockQty !== 0;
    let bagsOpened = 0;
    const itemSyncId = crypto.randomUUID().replace(/-/g, "");
    const deductedStock = saleMode ? (saleMode === "bag" ? it.qty : 0) : hold ? 0 : stockQty;

    if (saleMode && it.product_id != null) {
      const result = await deductBagLooseForSale(
        it.product_id,
        saleMode,
        it.qty,
        saleId,
        sale.user_id ?? null,
      );
      bagsOpened = result.bagsOpened;
    }

    const inserted = await db.execute(
      `INSERT INTO sale_items
         (sale_id, product_id, variant_id, name, qty, unit_price, discount_pct, line_total,
          stock_qty, sync_id, side_json, sale_mode, bags_opened, warranty_months,
          pending_qty, hold_stock_qty)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [
        saleId,
        it.product_id,
        it.variant_id,
        it.name,
        it.qty,
        it.unit_price,
        it.discount_pct,
        it.line_total,
        deductedStock,
        itemSyncId,
        it.side_json ?? null,
        saleMode,
        bagsOpened,
        it.warranty_months != null && it.warranty_months > 0
          ? Math.round(it.warranty_months)
          : null,
        hold ? it.qty : 0,
        hold ? stockQty : 0,
      ],
    );
    const itemId = Number(inserted.lastInsertId);

    if (hold) {
      heldAny = true;
    } else if (saleMode) {
      // Stock ya descontado arriba.
    } else if (it.variant_id != null) {
      await db.execute("UPDATE product_variants SET stock = stock - $1 WHERE id = $2", [
        it.qty,
        it.variant_id,
      ]);
      if (it.product_id != null) {
        await db.execute("UPDATE products SET stock = stock - $1 WHERE id = $2", [
          it.qty,
          it.product_id,
        ]);
        tnEnqueueStockPush(it.product_id);
      }
    } else if (it.product_id != null && stockQty !== 0) {
      await deductStockForSale(it.product_id, stockQty, saleId, sale.user_id ?? null);
    }
    if (!hold) {
      await insertDispatch({
        saleId,
        saleItemId: itemId,
        qty: it.qty,
        stockQty: deductedStock,
        userId: sale.user_id ?? null,
      });
    }
    await deductSides(it.side_json, it.qty, saleId, sale.user_id ?? null);
  }
  if (heldAny) {
    await db.execute("UPDATE sales SET acopio = 1 WHERE id = $1", [saleId]);
  }

  if (onAccount > 0.004 && sale.customer_id) {
    await addCustomerBalance(sale.customer_id, onAccount, saleId);
  }

  return saleId;
}

/** Venta vigente que cobró ese turno, si la hay. */
export async function findSaleIdForAppointment(appointmentId: number): Promise<number | null> {
  const db = await getDb();
  const rows = await db.select<{ id: number }[]>(
    "SELECT id FROM sales WHERE appointment_id = $1 AND voided = 0 ORDER BY id DESC LIMIT 1",
    [appointmentId],
  );
  return rows[0]?.id ?? null;
}

/** Registra venta, stock y fiado en UNA sola transacción ACID. */
export async function recordSale(sale: SaleInput): Promise<number> {
  const gate = await loadSalePlanGate();
  return withImmediateTransaction(() => recordSaleWithinTransaction(sale, gate));
}

export async function voidSale(saleId: number, userId: number): Promise<void> {
  await withImmediateTransaction(() => voidSaleWithinTransaction(saleId, userId));
}

/** Anula: devuelve stock, guarniciones, equipos y fiado. Debe correr dentro de withImmediateTransaction. */
export async function voidSaleWithinTransaction(saleId: number, userId: number): Promise<void> {
  const db = await getDb();
  const sales = await db.select<
    { voided: number; total: number; payment_method: string; customer_id: number | null }[]
  >("SELECT voided, total, payment_method, customer_id FROM sales WHERE id = $1", [saleId]);

  const sale = sales[0];
  if (!sale) throw new Error("Venta no encontrada.");
  if (sale.voided) throw new Error("Esta venta ya fue anulada.");

  const items = await db.select<
    {
      product_id: number | null;
      variant_id: number | null;
      qty: number;
      stock_qty: number | null;
      side_json: string | null;
      sale_mode: string | null;
      bags_opened: number | null;
    }[]
  >(
    "SELECT product_id, variant_id, qty, stock_qty, side_json, sale_mode, bags_opened FROM sale_items WHERE sale_id = $1",
    [saleId],
  );

  for (const it of items) {
    const stockQty = it.stock_qty ?? it.qty;
    const saleMode = it.sale_mode === "bag" || it.sale_mode === "loose" ? it.sale_mode : null;
    if (saleMode && it.product_id != null) {
      await restoreBagLooseForSale(
        it.product_id,
        saleMode,
        it.qty,
        it.bags_opened ?? 0,
        saleId,
        userId,
      );
    } else if (it.variant_id != null) {
      await db.execute("UPDATE product_variants SET stock = stock + $1 WHERE id = $2", [
        it.qty,
        it.variant_id,
      ]);
      if (it.product_id != null) {
        await db.execute("UPDATE products SET stock = stock + $1 WHERE id = $2", [
          it.qty,
          it.product_id,
        ]);
        tnEnqueueStockPush(it.product_id);
      }
    } else if (it.product_id != null) {
      await restoreStockForSale(it.product_id, stockQty, saleId, userId);
    }
    await restoreSides(it.side_json, it.qty, saleId, userId);
  }

  if (sale.customer_id) {
    const onAccount = await getSaleFiadoAmount(saleId, sale.payment_method, sale.total);
    if (onAccount > 0.004) {
      await subtractCustomerBalance(sale.customer_id, onAccount, saleId, "Venta anulada");
    }
  }

  const { revertPhoneUnitsForVoidedSale } = await import("./phoneUnits");
  await revertPhoneUnitsForVoidedSale(saleId, userId);

  const { finalizeKitchenTicketsForSale } = await import("./kitchen");
  await finalizeKitchenTicketsForSale(saleId);

  const { cancelChecksForVoidedSale } = await import("./receivedChecks");
  await cancelChecksForVoidedSale(saleId);

  await db.execute(
    `UPDATE sales SET voided = 1, voided_at = datetime('now','localtime'), voided_by = $2
     WHERE id = $1`,
    [saleId, userId],
  );

  try {
    const { reverseWaiterCommissionsForVoidedSale } = await import("./waiterCommissions");
    await reverseWaiterCommissionsForVoidedSale(saleId, userId);
  } catch (e) {
    console.error("Reversión de comisión de mozo falló", e);
  }

  try {
    const { restoreTableItemsForVoidedSale } = await import("./tables");
    await restoreTableItemsForVoidedSale(saleId);
  } catch (e) {
    console.error("Restaurar ítems de mesa tras anulación falló", e);
  }
}

export interface SaleListFilters {
  date?: string;
  payment?: string;
  userId?: number;
  status?: "" | "ok" | "voided";
  limit?: number;
}

export interface SaleListFacets {
  payments: string[];
  sellers: { id: number; name: string }[];
}

export async function listSaleFacets(): Promise<SaleListFacets> {
  const db = await getDb();
  const payments = await db.select<{ payment_method: string }[]>(
    `SELECT DISTINCT payment_method
     FROM sales
     WHERE payment_method IS NOT NULL AND payment_method != ''
     ORDER BY payment_method`,
  );
  const sellers = await db.select<{ id: number; name: string }[]>(
    `SELECT DISTINCT u.id AS id, u.display_name AS name
     FROM sales s
     JOIN users u ON u.id = s.user_id
     WHERE u.display_name IS NOT NULL AND u.display_name != ''
     ORDER BY u.display_name`,
  );
  return {
    payments: payments.map((row) => row.payment_method),
    sellers,
  };
}

/** Join opcional: mesa / mozo / comensales (cierre total o cobro parcial de ítems). */
const SALE_TABLE_SELECT = `
  t.number AS table_number,
  t.name AS table_name,
  t.zone AS table_zone,
  o.guests AS table_guests,
  COALESCE(wu.display_name, o.waiter_label) AS table_waiter_name`;

const SALE_TABLE_JOINS = `
  LEFT JOIN (
    SELECT sale_id, MIN(order_id) AS order_id FROM (
      SELECT paid_sale_id AS sale_id, order_id FROM table_order_items WHERE paid_sale_id IS NOT NULL
      UNION ALL
      SELECT sale_id, id AS order_id FROM table_orders WHERE sale_id IS NOT NULL
    ) x
    WHERE sale_id IS NOT NULL
    GROUP BY sale_id
  ) table_sale_link ON table_sale_link.sale_id = s.id
  LEFT JOIN table_orders o ON o.id = table_sale_link.order_id
  LEFT JOIN dining_tables t ON t.id = o.table_id
  LEFT JOIN users wu ON wu.id = o.waiter_user_id`;

export async function listSales(filters: SaleListFilters | number = {}): Promise<Sale[]> {
  const query: SaleListFilters = typeof filters === "number" ? { limit: filters } : filters;
  const date = (query.date ?? "").trim();
  const payment = (query.payment ?? "").trim();
  const userId = query.userId && query.userId > 0 ? query.userId : 0;
  const status = query.status === "ok" || query.status === "voided" ? query.status : "";
  const limit = query.limit && query.limit > 0 ? query.limit : 500;
  const db = await getDb();
  return db.select<Sale[]>(
    `SELECT s.*, c.name AS customer_name, u.display_name AS seller_name,
            ${SALE_TABLE_SELECT}
     FROM sales s
     LEFT JOIN customers c ON c.id = s.customer_id
     LEFT JOIN users u ON u.id = s.user_id
     ${SALE_TABLE_JOINS}
     WHERE ($1 = '' OR date(s.created_at) = $1)
       AND ($2 = '' OR s.payment_method = $2)
       AND ($3 = 0 OR s.user_id = $3)
       AND (
         $4 = ''
         OR ($4 = 'ok' AND s.voided = 0)
         OR ($4 = 'voided' AND s.voided = 1)
       )
     ORDER BY s.id DESC
     LIMIT $5`,
    [date, payment, userId, status, limit],
  );
}

/** Ventas asociadas a un cliente (para historial / reclamos). */
/** Todas las ventas del cliente, sin tope: el historial y la cuenta corriente no esconden las viejas. */
export async function listSalesByCustomer(customerId: number): Promise<Sale[]> {
  const db = await getDb();
  return db.select<Sale[]>(
    `SELECT s.*, c.name AS customer_name, u.display_name AS seller_name,
            ${SALE_TABLE_SELECT}
     FROM sales s
     LEFT JOIN customers c ON c.id = s.customer_id
     LEFT JOIN users u ON u.id = s.user_id
     ${SALE_TABLE_JOINS}
     WHERE s.customer_id = $1
     ORDER BY s.id DESC`,
    [customerId],
  );
}

/** Ítems de todas las ventas del cliente (estado de cuenta impreso). */
export async function listSaleItemsByCustomer(customerId: number): Promise<SaleItem[]> {
  const db = await getDb();
  return db.select<SaleItem[]>(
    `SELECT si.* FROM sale_items si
     INNER JOIN sales s ON s.id = si.sale_id
     WHERE s.customer_id = $1
     ORDER BY si.sale_id, si.id`,
    [customerId],
  );
}

export async function getSale(id: number): Promise<Sale | null> {
  const db = await getDb();
  const rows = await db.select<Sale[]>(
    `SELECT s.*, c.name AS customer_name, u.display_name AS seller_name,
            ${SALE_TABLE_SELECT}
     FROM sales s
     LEFT JOIN customers c ON c.id = s.customer_id
     LEFT JOIN users u ON u.id = s.user_id
     ${SALE_TABLE_JOINS}
     WHERE s.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function getSaleItems(saleId: number): Promise<SaleItem[]> {
  const db = await getDb();
  return db.select<SaleItem[]>("SELECT * FROM sale_items WHERE sale_id = $1 ORDER BY id", [
    saleId,
  ]);
}

export interface SalesSummary {
  todayTotal: number;
  todayCount: number;
}

export async function getTodaySummary(): Promise<SalesSummary> {
  const db = await getDb();
  const rows = await db.select<{ total: number; count: number }[]>(
    `SELECT COALESCE(SUM(total),0) AS total, COUNT(*) AS count
     FROM sales WHERE voided = 0 AND date(created_at) = date('now','localtime')`,
  );
  return { todayTotal: rows[0]?.total ?? 0, todayCount: rows[0]?.count ?? 0 };
}

export interface SaleUpdateItemInput extends SaleItemInput {
  id?: number;
}

export interface SaleUpdateInput {
  subtotal: number;
  discount_pct: number;
  total: number;
  payment_method: string;
  paid: number | null;
  change_due: number | null;
  items: SaleUpdateItemInput[];
  removed_item_ids: number[];
  /** Sin dato conserva la cuenta que ya tenía la transferencia. */
  treasury_account_id?: number | null;
}

async function adjustItemStock(
  productId: number | null,
  variantId: number | null,
  oldStockQty: number,
  newStockQty: number,
  saleId: number,
  userId: number,
): Promise<void> {
  const delta = newStockQty - oldStockQty;
  if (delta === 0) return;
  const db = await getDb();
  if (variantId != null) {
    await db.execute("UPDATE product_variants SET stock = stock - $1 WHERE id = $2", [
      delta,
      variantId,
    ]);
    return;
  }
  if (productId != null) {
    if (delta > 0) {
      await deductStockForSale(productId, delta, saleId, userId);
    } else {
      await restoreStockForSale(productId, -delta, saleId, userId);
    }
  }
}

async function restoreItemStock(
  productId: number | null,
  variantId: number | null,
  stockQty: number,
  saleId: number,
  userId: number,
): Promise<void> {
  if (variantId != null) {
    const db = await getDb();
    await db.execute("UPDATE product_variants SET stock = stock + $1 WHERE id = $2", [
      stockQty,
      variantId,
    ]);
    return;
  }
  if (productId != null) {
    await restoreStockForSale(productId, stockQty, saleId, userId);
  }
}

/** Corrige una venta ya registrada. Todo en una única TX. */
export async function updateSale(
  saleId: number,
  userId: number,
  input: SaleUpdateInput,
): Promise<void> {
  await withImmediateTransaction(async () => {
    const db = await getDb();
    const sales = await db.select<
      {
        voided: number;
        total: number;
        payment_method: string;
        customer_id: number | null;
      }[]
    >("SELECT voided, total, payment_method, customer_id FROM sales WHERE id = $1", [saleId]);

    const sale = sales[0];
    if (!sale) throw new Error("Venta no encontrada.");
    if (sale.voided) throw new Error("No se puede editar una venta anulada.");
    const acopioRows = await db.select<{ acopio: number }[]>(
      "SELECT COALESCE(acopio, 0) AS acopio FROM sales WHERE id = $1",
      [saleId],
    );
    if (acopioRows[0]?.acopio) {
      throw new Error("Esta venta tiene mercadería en acopio. Despachala o anulala; no se corrige desde acá.");
    }
    if (input.items.length === 0) throw new Error("La venta debe tener al menos un producto.");
    const { assertSaleChecksEditable } = await import("./receivedChecks");
    await assertSaleChecksEditable(saleId, input.total, sale.total, input.payment_method, sale.payment_method);

    const oldItems = await db.select<
      {
        id: number;
        product_id: number | null;
        variant_id: number | null;
        qty: number;
        stock_qty: number | null;
        side_json: string | null;
        sale_mode: string | null;
        bags_opened: number | null;
      }[]
    >(
      `SELECT id, product_id, variant_id, qty, stock_qty, side_json, sale_mode, bags_opened
         FROM sale_items WHERE sale_id = $1`,
      [saleId],
    );

    const removed = new Set(input.removed_item_ids);
    for (const old of oldItems) {
      if (!removed.has(old.id)) continue;
      const stockQty = old.stock_qty ?? old.qty;
      const oldMode = old.sale_mode === "bag" || old.sale_mode === "loose" ? old.sale_mode : null;
      if (oldMode && old.product_id != null) {
        await restoreBagLooseForSale(
          old.product_id,
          oldMode,
          old.qty,
          old.bags_opened ?? 0,
          saleId,
          userId,
        );
      } else {
        await restoreItemStock(old.product_id, old.variant_id, stockQty, saleId, userId);
      }
      await restoreSides(old.side_json, old.qty, saleId, userId);
      await db.execute("DELETE FROM sale_items WHERE id = $1", [old.id]);
    }
    if (removed.size > 0) {
      const { revertPhoneUnitsForRemovedItems } = await import("./phoneUnits");
      await revertPhoneUnitsForRemovedItems(saleId, [...removed], userId);
    }

    const oldById = new Map(oldItems.map((it) => [it.id, it]));

    for (const it of input.items) {
      const stockQty = it.stock_qty ?? it.qty;
      if (it.id != null) {
        const old = oldById.get(it.id);
        if (!old) throw new Error(`Ítem #${it.id} no pertenece a esta venta.`);
        const oldStockQty = old.stock_qty ?? old.qty;
        await adjustItemStock(
          it.product_id,
          it.variant_id,
          oldStockQty,
          stockQty,
          saleId,
          userId,
        );
        if (old.side_json && Math.abs(old.qty - it.qty) > 1e-9) {
          await restoreSides(old.side_json, old.qty, saleId, userId);
          await deductSides(old.side_json, it.qty, saleId, userId);
        }
        await db.execute(
          `UPDATE sale_items
           SET name=$2, qty=$3, unit_price=$4, discount_pct=$5, line_total=$6, stock_qty=$7,
               warranty_months=$8
           WHERE id=$1`,
          [
            it.id,
            it.name,
            it.qty,
            it.unit_price,
            it.discount_pct,
            it.line_total,
            stockQty,
            it.warranty_months != null && it.warranty_months > 0
              ? Math.round(it.warranty_months)
              : null,
          ],
        );
        continue;
      }

      const itemSyncId = crypto.randomUUID().replace(/-/g, "");
      await db.execute(
        `INSERT INTO sale_items
           (sale_id, product_id, variant_id, name, qty, unit_price, discount_pct, line_total, stock_qty, sync_id, warranty_months)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          saleId,
          it.product_id,
          it.variant_id,
          it.name,
          it.qty,
          it.unit_price,
          it.discount_pct,
          it.line_total,
          stockQty,
          itemSyncId,
          it.warranty_months != null && it.warranty_months > 0
            ? Math.round(it.warranty_months)
            : null,
        ],
      );
      if (it.variant_id != null) {
        await db.execute("UPDATE product_variants SET stock = stock - $1 WHERE id = $2", [
          it.qty,
          it.variant_id,
        ]);
      } else if (it.product_id != null) {
        await deductStockForSale(it.product_id, stockQty, saleId, userId);
      }
    }

    const oldOnAccount = await getSaleFiadoAmount(saleId, sale.payment_method, sale.total);
    if (oldOnAccount > 0.004 && sale.customer_id) {
      await subtractCustomerBalance(
        sale.customer_id,
        oldOnAccount,
        saleId,
        "Venta corregida: sale el importe anterior",
      );
    }

    const paymentLines = normalizeSalePayments(
      input.total,
      input.payment_method,
      null,
      null,
    );
    const method = primaryPaymentMethod(paymentLines);
    if (method === SANLUISENA_METHOD && sale.payment_method.trim().toLowerCase() !== SANLUISENA_METHOD) {
      const { getSetting } = await import("./settings");
      if ((await getSetting(SANLUISENA_ENABLED_SETTING)) !== "1") {
        throw new Error("El cobro con Sanluiseña está desactivado. Se activa en Configuración.");
      }
    }
    const previousAccount =
      input.treasury_account_id !== undefined
        ? input.treasury_account_id
        : (await listSalePayments(saleId)).find((p) => p.treasury_account_id != null)?.treasury_account_id;
    paymentLines[0]!.treasury_account_id = transferAccountFor(method, previousAccount);
    if (method === "cheque" && sale.payment_method.trim().toLowerCase() !== "cheque") {
      const { getSetting } = await import("./settings");
      const { CHECKS_ENABLED_SETTING } = await import("../lib/checks");
      if ((await getSetting(CHECKS_ENABLED_SETTING)) !== "1") {
        throw new Error("El cobro con cheque está desactivado. Se activa en Configuración.");
      }
    }
    const onAccount = fiadoAmountFromLines(paymentLines);
    if (onAccount > 0.004 && !sale.customer_id) {
      throw new Error("Seleccioná un cliente para vender a cuenta corriente.");
    }
    if (onAccount > 0.004 && sale.customer_id) {
      await assertCreditAvailable(sale.customer_id, onAccount);
      await addCustomerBalance(sale.customer_id, onAccount, saleId);
    }

    await db.execute(
      `UPDATE sales
       SET subtotal=$2, discount_pct=$3, total=$4,
           payment_method=$5, paid=$6, change_due=$7,
           installments = CASE WHEN $5 = 'crédito' THEN installments ELSE NULL END
       WHERE id=$1`,
      [
        saleId,
        input.subtotal,
        input.discount_pct,
        input.total,
        method,
        input.paid,
        input.change_due,
      ],
    );
    await replaceSalePayments(saleId, paymentLines);
    const { cancelOpenChecksIfPaymentChanged } = await import("./receivedChecks");
    await cancelOpenChecksIfPaymentChanged(saleId, method);
    const { refreshImmediateDispatches } = await import("./acopio");
    await refreshImmediateDispatches(saleId);
  });
}

/** Cambia solo el detalle de la venta: no toca totales, stock ni la cuenta corriente. Devuelve el anterior. */
export async function updateSaleNote(
  saleId: number,
  note: string | null,
): Promise<{ before: string | null; after: string | null }> {
  const db = await getDb();
  const rows = await db.select<{ note: string | null; voided: number }[]>(
    "SELECT note, voided FROM sales WHERE id = $1",
    [saleId],
  );
  const row = rows[0];
  if (!row) throw new Error("Venta no encontrada.");
  if (row.voided) throw new Error("No se puede cambiar el detalle de una venta anulada.");
  const after = normalizeSaleNote(note);
  await db.execute("UPDATE sales SET note = $2 WHERE id = $1", [saleId, after]);
  return { before: row.note ?? null, after };
}

export interface PendingPickupOrder {
  id: number;
  created_at: string;
  total: number;
  order_type: string;
  pickup_name: string | null;
  pickup_phone: string | null;
  delivery_address: string | null;
  delivery_rider: string | null;
  delivery_rider_phone: string | null;
  delivery_dispatched_at: string | null;
  item_summary: string;
}

/** Take away / delivery del día aún no marcados como listos. */
export async function listPendingPickupOrders(): Promise<PendingPickupOrder[]> {
  const db = await getDb();
  return db.select<PendingPickupOrder[]>(
    `SELECT s.id, s.created_at, s.total, s.order_type, s.pickup_name, s.pickup_phone,
            s.delivery_address, s.delivery_rider, s.delivery_rider_phone, s.delivery_dispatched_at,
            (SELECT GROUP_CONCAT(name, ', ') FROM sale_items WHERE sale_id = s.id) AS item_summary
     FROM sales s
     WHERE s.voided = 0
       AND s.order_type IN ('takeaway', 'delivery')
       AND (s.order_ready_at IS NULL OR s.order_ready_at = '')
       AND date(s.created_at) = date('now', 'localtime')
     ORDER BY
       CASE WHEN s.order_type = 'delivery' THEN 0 ELSE 1 END,
       s.id ASC`,
  );
}

export async function markOrderReady(saleId: number): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE sales SET order_ready_at = datetime('now','localtime')
     WHERE id = $1 AND voided = 0`,
    [saleId],
  );
}

export async function assignDeliveryRider(
  saleId: number,
  rider: string | null,
  riderPhone?: string | null,
): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE sales SET delivery_rider = $1, delivery_rider_phone = $2
     WHERE id = $3 AND voided = 0`,
    [rider?.trim() || null, riderPhone?.trim() || null, saleId],
  );
}

/** Marca el delivery como salido (en camino) sin cerrar el pedido. */
export async function markDeliveryDispatched(saleId: number): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE sales SET delivery_dispatched_at = datetime('now','localtime')
     WHERE id = $1 AND voided = 0 AND order_type = 'delivery'`,
    [saleId],
  );
}

