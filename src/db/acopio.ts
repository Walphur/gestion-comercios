import { getDb } from "./index";
import { deductStockForSale } from "./stock";
import { withImmediateTransaction } from "./tx";
import { tnEnqueueStockPush } from "../lib/tiendaNube";
import { ACOPIO_ENABLED_SETTING } from "../lib/acopio";
import { getSetting } from "./settings";

const EPS = 1e-9;

export interface PendingAcopioRow {
  sale_item_id: number;
  sale_id: number;
  doc_number: string | null;
  sale_at: string;
  customer_id: number | null;
  customer_name: string | null;
  product_id: number | null;
  variant_id: number | null;
  name: string;
  qty: number;
  pending_qty: number;
  line_total: number;
}

export interface HeldStock {
  product: Record<number, number>;
  variant: Record<number, number>;
}

export async function acopioEnabled(): Promise<boolean> {
  return (await getSetting(ACOPIO_ENABLED_SETTING)) === "1";
}

function newSyncId(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

/** Anota que esa cantidad de la línea ya salió del local. */
export async function insertDispatch(opts: {
  saleId: number;
  saleItemId: number;
  qty: number;
  stockQty: number;
  userId: number | null;
  createdAt?: string | null;
}): Promise<void> {
  if (opts.qty <= EPS) return;
  const db = await getDb();
  await db.execute(
    `INSERT INTO sale_dispatches (sale_id, sale_item_id, qty, stock_qty, created_at, user_id, sync_id)
     VALUES ($1, $2, $3, $4, COALESCE($5, datetime('now','localtime')), $6, $7)`,
    [opts.saleId, opts.saleItemId, opts.qty, opts.stockQty, opts.createdAt ?? null, opts.userId, newSyncId()],
  );
}

/** Venta común: lo despachado es lo vendido, con la fecha de la venta. */
export async function refreshImmediateDispatches(saleId: number): Promise<void> {
  const db = await getDb();
  const sales = await db.select<{ created_at: string; user_id: number | null; acopio: number }[]>(
    "SELECT created_at, user_id, COALESCE(acopio, 0) AS acopio FROM sales WHERE id = $1",
    [saleId],
  );
  const sale = sales[0];
  if (!sale || sale.acopio) return;
  await db.execute("DELETE FROM sale_dispatches WHERE sale_id = $1", [saleId]);
  const items = await db.select<{ id: number; qty: number; stock_qty: number | null }[]>(
    "SELECT id, qty, stock_qty FROM sale_items WHERE sale_id = $1",
    [saleId],
  );
  for (const it of items) {
    await insertDispatch({
      saleId,
      saleItemId: it.id,
      qty: it.qty,
      stockQty: it.stock_qty ?? it.qty,
      userId: sale.user_id,
      createdAt: sale.created_at,
    });
  }
}

export async function listPendingAcopio(): Promise<PendingAcopioRow[]> {
  const db = await getDb();
  return db.select<PendingAcopioRow[]>(
    `SELECT si.id AS sale_item_id, s.id AS sale_id, s.doc_number, s.created_at AS sale_at,
            s.customer_id, c.name AS customer_name, si.product_id, si.variant_id, si.name,
            si.qty, si.pending_qty, si.line_total
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       LEFT JOIN customers c ON c.id = s.customer_id
      WHERE s.voided = 0 AND COALESCE(si.pending_qty, 0) > 0.0000001
      ORDER BY c.name COLLATE NOCASE, s.created_at, si.id`,
  );
}

/** Stock vendido que sigue en el local, para no volver a venderlo. */
export async function listHeldStock(): Promise<HeldStock> {
  const db = await getDb();
  const rows = await db.select<
    { product_id: number | null; variant_id: number | null; hold_stock_qty: number; is_kit: number | null }[]
  >(
    `SELECT si.product_id, si.variant_id, COALESCE(si.hold_stock_qty, 0) AS hold_stock_qty,
            p.is_kit
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       LEFT JOIN products p ON p.id = si.product_id
      WHERE s.voided = 0 AND COALESCE(si.hold_stock_qty, 0) > 0.0000001`,
  );
  const product: Record<number, number> = {};
  const variant: Record<number, number> = {};
  for (const row of rows) {
    const held = Number(row.hold_stock_qty) || 0;
    if (row.variant_id != null) {
      variant[row.variant_id] = (variant[row.variant_id] ?? 0) + held;
    }
    if (row.product_id == null) continue;
    product[row.product_id] = (product[row.product_id] ?? 0) + held;
    if (row.is_kit === 1) {
      const kits = await db.select<{ id: number }[]>(
        "SELECT id FROM product_kits WHERE kit_product_id = $1 LIMIT 1",
        [row.product_id],
      );
      if (!kits[0]) continue;
      const parts = await db.select<{ component_product_id: number; qty: number }[]>(
        "SELECT component_product_id, qty FROM kit_items WHERE kit_id = $1",
        [kits[0].id],
      );
      for (const part of parts) {
        product[part.component_product_id] =
          (product[part.component_product_id] ?? 0) + held * part.qty;
      }
    }
  }
  return { product, variant };
}

async function deductHeldStock(
  productId: number | null,
  variantId: number | null,
  stockQty: number,
  saleId: number,
  userId: number | null,
): Promise<void> {
  if (stockQty <= EPS) return;
  const db = await getDb();
  if (variantId != null) {
    await db.execute("UPDATE product_variants SET stock = stock - $1 WHERE id = $2", [stockQty, variantId]);
    if (productId != null) {
      await db.execute("UPDATE products SET stock = stock - $1 WHERE id = $2", [stockQty, productId]);
      tnEnqueueStockPush(productId);
    }
    return;
  }
  if (productId != null) {
    await deductStockForSale(productId, stockQty, saleId, userId);
  }
}

/** El cliente se lleva una parte o todo lo que había dejado. Baja el stock en ese momento. */
export async function dispatchAcopioItem(
  saleItemId: number,
  qty: number,
  userId: number | null,
): Promise<void> {
  const take = Number(qty);
  if (!Number.isFinite(take) || take <= EPS) {
    throw new Error("Indicá cuánto se lleva.");
  }
  await withImmediateTransaction(async () => {
    const db = await getDb();
    const rows = await db.select<
      {
        id: number;
        sale_id: number;
        product_id: number | null;
        variant_id: number | null;
        qty: number;
        pending_qty: number;
        hold_stock_qty: number;
        stock_qty: number | null;
        voided: number;
      }[]
    >(
      `SELECT si.id, si.sale_id, si.product_id, si.variant_id, si.qty,
              COALESCE(si.pending_qty, 0) AS pending_qty,
              COALESCE(si.hold_stock_qty, 0) AS hold_stock_qty,
              si.stock_qty, s.voided
         FROM sale_items si
         JOIN sales s ON s.id = si.sale_id
        WHERE si.id = $1`,
      [saleItemId],
    );
    const item = rows[0];
    if (!item) throw new Error("No encontré esa mercadería en acopio.");
    if (item.voided) throw new Error("Esa venta está anulada.");
    if (item.pending_qty <= EPS) throw new Error("Esa mercadería ya se despachó.");
    if (take - item.pending_qty > 1e-6) {
      throw new Error("No puede llevarse más de lo que quedó en el local.");
    }
    const portion = take / item.pending_qty;
    const stockMove = item.hold_stock_qty * portion;
    await deductHeldStock(item.product_id, item.variant_id, stockMove, item.sale_id, userId);
    const pendingLeft = Math.max(0, item.pending_qty - take);
    const holdLeft = Math.max(0, item.hold_stock_qty - stockMove);
    const stockDone = (item.stock_qty ?? 0) + stockMove;
    await db.execute(
      `UPDATE sale_items
          SET pending_qty = $2, hold_stock_qty = $3, stock_qty = $4
        WHERE id = $1`,
      [item.id, pendingLeft < EPS ? 0 : pendingLeft, holdLeft < EPS ? 0 : holdLeft, stockDone],
    );
    await insertDispatch({
      saleId: item.sale_id,
      saleItemId: item.id,
      qty: take,
      stockQty: stockMove,
      userId,
    });
    // El UPDATE de la venta encola la sincronización con la otra caja.
    await db.execute("UPDATE sales SET acopio = 1 WHERE id = $1", [item.sale_id]);
  });
}
