import type { Product, ProductInput } from "../types";
import { LOW_STOCK_CASE_SQL, LOW_STOCK_WHERE_SQL } from "../lib/stock";
import { getDb } from "./index";
import { withImmediateTransaction } from "./tx";
import { withRustDb } from "../lib/rustDb";
import { deactivateProducts, deactivateAllProducts, syncProductsFts } from "../lib/tauri";
import { findProductByBarcode } from "./stock";
import { assertCanCreateProduct } from "../lib/planLimits";
import { scheduleMenuPortalPush } from "../lib/menuPortalPush";
import { serializeQtyDiscounts, type QtyDiscountTier } from "../lib/qtyDiscount";
import { SHOW_ON_MENU_DEFAULT_SQL } from "../lib/webStoreDefault";

export interface ProductFilter {
  search?: string;
  categoryId?: number | null;
  brandId?: number | null;
  supplierId?: number | null;
  onlyLowStock?: boolean;
  /** Estética y clínica: servicios agendables vs el resto del catálogo. */
  catalogKind?: "service" | "goods";
  /** Página 1-based. Si no se pasa, se usa limit/offset clásico. */
  page?: number;
  pageSize?: number;
  offset?: number;
  limit?: number;
}

const MIN_FTS_LEN = 2;
export const PRODUCT_PAGE_SIZE = 100;
/** Límite solo para listados sin búsqueda ni paginación explícita (evita cargar todo el catálogo en POS). */
const DEFAULT_LIST_LIMIT = 5000;

type DbClient = Awaited<ReturnType<typeof getDb>>;

/**
 * Mantiene el código principal en product_barcodes para el producto activo.
 * Libera el mismo código si lo tenía un recuperado (así no bloquea el UNIQUE ni el escaneo).
 */
async function syncPrimaryBarcode(
  db: DbClient,
  productId: number,
  barcode: string | null | undefined,
): Promise<void> {
  const code = barcode?.trim() ?? "";
  await db.execute(`DELETE FROM product_barcodes WHERE product_id = $1 AND is_primary = 1`, [
    productId,
  ]);
  if (!code) return;

  await db.execute(
    `DELETE FROM product_barcodes
      WHERE barcode = $1 COLLATE NOCASE
        AND product_id IN (SELECT id FROM products WHERE active = 0)`,
    [code],
  );
  await db.execute(
    `DELETE FROM product_barcodes WHERE product_id = $1 AND barcode = $2 COLLATE NOCASE`,
    [productId, code],
  );

  const taken = await db.select<{ product_id: number }[]>(
    `SELECT pb.product_id
       FROM product_barcodes pb
       INNER JOIN products p ON p.id = pb.product_id
      WHERE pb.barcode = $1 COLLATE NOCASE AND p.active = 1 AND pb.product_id <> $2
      LIMIT 1`,
    [code, productId],
  );
  if (taken.length) {
    throw new Error(`Ya existe un producto con el código ${code}.`);
  }

  await db.execute(
    `INSERT INTO product_barcodes (product_id, barcode, label, quantity_factor, is_primary)
     VALUES ($1, $2, 'Principal', 1, 1)`,
    [productId, code],
  );
}

const PRODUCT_SELECT = `
  SELECT p.*,
         c.name AS category_name,
         b.name AS brand_name,
         s.name AS supplier_name
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN brands b ON b.id = p.brand_id
  LEFT JOIN suppliers s ON s.id = p.supplier_id
`;

interface BuiltProductQuery {
  /** JOIN extra (FTS). Va después de `FROM products p`. */
  ftsJoin: string;
  where: string[];
  params: unknown[];
  empty: boolean;
  orderBy: string;
  /** true si la consulta usa MATCH de FTS (puede fallar con guiones, apóstrofos, etc.). */
  usedFts: boolean;
}

/** Coincidencia de PLU de balanza, con o sin ceros a la izquierda. */
function pluMatchSql(digits: string, params: unknown[]): string | null {
  if (!digits) return null;
  const stripped = digits.replace(/^0+/, "") || "0";
  params.push(digits);
  const raw = `$${params.length}`;
  params.push(digits.padStart(5, "0"));
  const padded = `$${params.length}`;
  params.push(stripped);
  const bare = `$${params.length}`;
  return `(p.scale_plu IS NOT NULL AND TRIM(p.scale_plu) <> '' AND (
    p.scale_plu = ${raw} OR p.scale_plu = ${padded}
    OR LTRIM(p.scale_plu, '0') = ${bare}
  ))`;
}

function buildFtsMatch(term: string): string | null {
  const tokens = term
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/["*]/g, "").trim())
    .filter((t) => t.length >= MIN_FTS_LEN);
  if (tokens.length === 0) return null;
  // Comillas: FTS5 interpreta «Coca-Cola» como columna Coca menos Cola, y el apóstrofo o el paréntesis cortan la consulta.
  return tokens.map((t) => `"${t}"*`).join(" ");
}

function likeSearchSql(searchTerm: string, pluDigits: string, params: unknown[]): string {
  params.push(`%${searchTerm}%`);
  const p = `$${params.length}`;
  const pluSql = pluMatchSql(pluDigits, params);
  return `(p.name LIKE ${p} OR p.barcode LIKE ${p} OR p.sku LIKE ${p}
          OR p.scale_plu LIKE ${p}
          OR p.id IN (SELECT product_id FROM product_barcodes WHERE barcode LIKE ${p})
          OR p.id IN (
            SELECT product_id FROM product_variants
             WHERE (barcode IS NOT NULL AND barcode LIKE ${p})
                OR (sku IS NOT NULL AND sku LIKE ${p})
          )${pluSql ? ` OR ${pluSql}` : ""})`;
}

async function buildProductQuery(
  filter: ProductFilter,
  forceLike = false,
): Promise<BuiltProductQuery> {
  const where: string[] = ["p.active = 1"];
  const params: unknown[] = [];
  let ftsJoin = "";
  let orderBy = "p.name";
  let usedFts = false;

  const searchTerm = filter.search?.trim() ?? "";
  if (searchTerm) {
    const match = forceLike ? null : buildFtsMatch(searchTerm);
    const pluDigits = /^\d{1,5}$/.test(searchTerm) ? searchTerm : "";
    if (match) {
      params.push(match);
      const matchP = `$${params.length}`;
      const pluSql = pluMatchSql(pluDigits, params);
      // Subconsulta: el JOIN interno de FTS dejaría afuera un producto que solo coincide por PLU.
      where.push(
        pluSql
          ? `(p.id IN (SELECT rowid FROM products_fts WHERE products_fts MATCH ${matchP}) OR ${pluSql})`
          : `p.id IN (SELECT rowid FROM products_fts WHERE products_fts MATCH ${matchP})`,
      );
      orderBy = "p.name";
      usedFts = true;
    } else if (searchTerm.length >= MIN_FTS_LEN || pluDigits) {
      where.push(likeSearchSql(searchTerm, pluDigits, params));
    } else {
      return { ftsJoin, where, params, empty: true, orderBy, usedFts };
    }
  }
  if (filter.categoryId === -1) {
    where.push("p.category_id IS NULL");
  } else if (filter.categoryId != null && filter.categoryId > 0) {
    params.push(filter.categoryId);
    where.push(`p.category_id = $${params.length}`);
  }
  if (filter.brandId === -1) {
    where.push("p.brand_id IS NULL");
  } else if (filter.brandId != null && filter.brandId > 0) {
    params.push(filter.brandId);
    where.push(`p.brand_id = $${params.length}`);
  }
  if (filter.supplierId === -1) {
    where.push("p.supplier_id IS NULL");
  } else if (filter.supplierId != null && filter.supplierId > 0) {
    params.push(filter.supplierId);
    where.push(`p.supplier_id = $${params.length}`);
  }
  if (filter.onlyLowStock) {
    where.push(LOW_STOCK_WHERE_SQL);
  }
  if (filter.catalogKind === "service" || filter.catalogKind === "goods") {
    const serviceUnit = `lower(p.unit) IN ('servicio', 'práctica', 'practica', 'sesión', 'sesion')`;
    where.push(filter.catalogKind === "service" ? serviceUnit : `NOT (${serviceUnit})`);
  }
  return { ftsJoin, where, params, empty: false, orderBy, usedFts };
}

async function withProductQuery<T>(
  filter: ProductFilter,
  emptyValue: T,
  run: (built: BuiltProductQuery) => Promise<T>,
): Promise<T> {
  const built = await buildProductQuery(filter);
  if (built.empty) return emptyValue;
  try {
    return await run(built);
  } catch (err) {
    if (!built.usedFts) throw err;
    const likeBuilt = await buildProductQuery(filter, true);
    if (likeBuilt.empty) return emptyValue;
    return run(likeBuilt);
  }
}

function productFromClause(ftsJoin: string): string {
  if (!ftsJoin) {
    return `FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN brands b ON b.id = p.brand_id
  LEFT JOIN suppliers s ON s.id = p.supplier_id`;
  }
  return `FROM products p
  ${ftsJoin}
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN brands b ON b.id = p.brand_id
  LEFT JOIN suppliers s ON s.id = p.supplier_id`;
}

export async function countActiveProducts(): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ n: number }[]>("SELECT COUNT(*) AS n FROM products WHERE active = 1");
  return rows[0]?.n ?? 0;
}


export async function countProducts(filter: ProductFilter = {}): Promise<number> {
  return withProductQuery(filter, 0, async (built) => {
    const db = await getDb();
    const rows = await db.select<{ n: number }[]>(
      `SELECT COUNT(*) AS n ${productFromClause(built.ftsJoin)} WHERE ${built.where.join(" AND ")}`,
      built.params,
    );
    return rows[0]?.n ?? 0;
  });
}

/** IDs de todos los productos que cumplen el filtro (sin paginar). */
export async function listProductIds(filter: ProductFilter = {}): Promise<number[]> {
  return withProductQuery(filter, [], async (built) => {
    const from = built.ftsJoin
      ? `FROM products p
  ${built.ftsJoin}`
      : "FROM products p";
    const db = await getDb();
    const rows = await db.select<{ id: number }[]>(
      `SELECT p.id ${from} WHERE ${built.where.join(" AND ")} ORDER BY ${built.orderBy}`,
      built.params,
    );
    return rows.map((r) => r.id);
  });
}

export async function listProducts(filter: ProductFilter = {}): Promise<Product[]> {
  return withProductQuery(filter, [], async (built) => {
    const hasSearch = Boolean(filter.search?.trim());
    const hasExplicitPage =
      filter.page != null ||
      filter.pageSize != null ||
      filter.limit != null ||
      filter.offset != null;

    // Búsqueda por texto: sin tope — mostrar todos los coincidencias (paginado si piden page).
    if (hasSearch && !hasExplicitPage) {
      const sql = `SELECT p.*,
         c.name AS category_name,
         b.name AS brand_name,
         s.name AS supplier_name
  ${productFromClause(built.ftsJoin)} WHERE ${built.where.join(" AND ")} ORDER BY ${built.orderBy}`;
      const db = await getDb();
      return db.select<Product[]>(sql, built.params);
    }

    const pageSize = Math.max(1, filter.pageSize ?? filter.limit ?? DEFAULT_LIST_LIMIT);
    const offset =
      filter.offset != null
        ? Math.max(0, filter.offset)
        : filter.page != null
          ? Math.max(0, (Math.max(1, filter.page) - 1) * pageSize)
          : 0;

    const params = [...built.params, pageSize, offset];
    const limitIdx = built.params.length + 1;
    const offsetIdx = built.params.length + 2;
    const sql = `SELECT p.*,
         c.name AS category_name,
         b.name AS brand_name,
         s.name AS supplier_name
  ${productFromClause(built.ftsJoin)} WHERE ${built.where.join(" AND ")} ORDER BY ${built.orderBy} LIMIT $${limitIdx} OFFSET $${offsetIdx}`;
    const db = await getDb();
    return db.select<Product[]>(sql, params);
  });
}

export async function findByBarcode(code: string): Promise<Product | null> {
  const lookup = await findProductByBarcode(code);
  if (!lookup) return null;
  return getProduct(lookup.product_id);
}

/** Busca producto por PLU de balanza (con o sin ceros a la izquierda). */
export async function findByScalePlu(plu: string, pluPadded?: string): Promise<Product | null> {
  const db = await getDb();
  const candidates = new Set<string>();
  const raw = plu.replace(/\D/g, "");
  if (raw) {
    candidates.add(raw);
    candidates.add(raw.padStart(5, "0"));
  }
  if (pluPadded) candidates.add(pluPadded.replace(/\D/g, "").padStart(5, "0"));
  const list = [...candidates];
  if (list.length === 0) return null;
  const stripped = raw.replace(/^0+/, "") || "0";
  const placeholders = list.map((_, i) => `$${i + 1}`).join(", ");
  const strippedIdx = list.length + 1;
  const rows = await db.select<Product[]>(
    `${PRODUCT_SELECT} WHERE p.active = 1
        AND p.scale_plu IS NOT NULL AND TRIM(p.scale_plu) <> ''
        AND (
          p.scale_plu IN (${placeholders})
          OR LTRIM(p.scale_plu, '0') = $${strippedIdx}
        )
      LIMIT 1`,
    [...list, stripped],
  );
  return rows[0] ?? null;
}

export async function getBarcodeQuantityFactor(code: string): Promise<number> {
  const lookup = await findProductByBarcode(code);
  return lookup?.quantity_factor ?? 1;
}

/** Producto activo con ese nombre exacto; si hay repetidos, primero el servicio. */
export async function findActiveProductByName(name: string): Promise<Product | null> {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const db = await getDb();
  const rows = await db.select<Product[]>(
    `${PRODUCT_SELECT} WHERE p.active = 1 AND p.name = $1 COLLATE NOCASE
     ORDER BY (lower(COALESCE(p.unit, '')) = 'servicio') DESC, p.id LIMIT 1`,
    [trimmed],
  );
  return rows[0] ?? null;
}

/** Producto + factor de cantidad para un código escaneado (1 viaje IPC en el caso habitual). */
export async function findProductForScan(
  code: string,
): Promise<{
  product: Product;
  quantityFactor: number;
  /** Variante concreta si el código era de esa variante. */
  variantId: number | null;
} | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  const db = await getDb();

  // Caso más común: código en product_barcodes → trae el producto en una sola consulta.
  const fromBarcodes = await db.select<(Product & { _qf: number | null })[]>(
    `SELECT p.*,
            c.name AS category_name,
            b.name AS brand_name,
            s.name AS supplier_name,
            pb.quantity_factor AS _qf
       FROM product_barcodes pb
       INNER JOIN products p ON p.id = pb.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       LEFT JOIN suppliers s ON s.id = p.supplier_id
      WHERE pb.barcode = $1 COLLATE NOCASE AND p.active = 1
      ORDER BY p.id DESC
      LIMIT 1`,
    [trimmed],
  );
  if (fromBarcodes.length) {
    const { _qf, ...product } = fromBarcodes[0];
    return { product, quantityFactor: _qf || 1, variantId: null };
  }

  // Fallback: variantes o barcode/sku legacy.
  const fromVariant = await db.select<(Product & { _vid: number })[]>(
    `SELECT p.*,
            c.name AS category_name,
            b.name AS brand_name,
            s.name AS supplier_name,
            v.id AS _vid
       FROM product_variants v
       INNER JOIN products p ON p.id = v.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       LEFT JOIN suppliers s ON s.id = p.supplier_id
      WHERE p.active = 1
        AND (
          (v.barcode IS NOT NULL AND TRIM(v.barcode) <> '' AND v.barcode = $1 COLLATE NOCASE)
          OR (v.sku IS NOT NULL AND TRIM(v.sku) <> '' AND v.sku = $1 COLLATE NOCASE)
        )
      ORDER BY v.id DESC
      LIMIT 1`,
    [trimmed],
  );
  if (fromVariant.length) {
    const { _vid, ...product } = fromVariant[0];
    return { product, quantityFactor: 1, variantId: _vid };
  }

  const legacy = await db.select<Product[]>(
    `${PRODUCT_SELECT}
      WHERE (p.barcode = $1 COLLATE NOCASE OR p.sku = $1 COLLATE NOCASE) AND p.active = 1
      ORDER BY p.id DESC
      LIMIT 1`,
    [trimmed],
  );
  if (legacy.length) {
    return { product: legacy[0], quantityFactor: 1, variantId: null };
  }

  const digits = trimmed.replace(/\D/g, "");
  if (digits && digits === trimmed) {
    const byPlu = await findByScalePlu(digits);
    if (byPlu) return { product: byPlu, quantityFactor: 1, variantId: null };
  }
  return null;
}

/** Busca un producto activo por código de barras, SKU, código de variante o PLU. */
export async function findProductByCatalogCode(code: string): Promise<Product | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  const scan = await findProductForScan(trimmed);
  if (scan) return scan.product;
  const digits = trimmed.replace(/\D/g, "");
  if (digits && digits === trimmed) return findByScalePlu(digits);
  return null;
}

function sameCatalogCode(a: string | null | undefined, b: string | null | undefined): boolean {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}

async function ownerOfCatalogCode(
  code: string,
  excludeId?: number | null,
): Promise<Product | null> {
  const hit = await findProductByCatalogCode(code);
  if (!hit) return null;
  if (excludeId != null && hit.id === excludeId) return null;
  return hit;
}

/**
 * Un código de barras, SKU o PLU no puede repetirse en otro producto activo.
 * En edición, si el código no cambió, se deja pasar un repetido viejo.
 */
export async function assertUniqueProductCodes(
  input: { barcode?: string | null; sku?: string | null; scale_plu?: string | null },
  options: {
    excludeId?: number | null;
    previous?: { barcode?: string | null; sku?: string | null; scale_plu?: string | null } | null;
  } = {},
): Promise<void> {
  const barcode = input.barcode?.trim() ?? "";
  const sku = input.sku?.trim() ?? "";
  const plu = (input.scale_plu ?? "").replace(/\D/g, "");
  const prev = options.previous ?? null;
  const excludeId = options.excludeId ?? null;

  if (barcode && !(prev && sameCatalogCode(barcode, prev.barcode))) {
    const hit = await ownerOfCatalogCode(barcode, excludeId);
    if (hit) throw new Error(`Ya existe un producto con el código ${barcode}: «${hit.name}».`);
  }
  if (sku && !(prev && sameCatalogCode(sku, prev.sku))) {
    const hit = await ownerOfCatalogCode(sku, excludeId);
    if (hit) throw new Error(`Ya existe un producto con el SKU ${sku}: «${hit.name}».`);
  }
  const prevPlu = (prev?.scale_plu ?? "").replace(/\D/g, "").replace(/^0+/, "");
  const nextPlu = plu.replace(/^0+/, "");
  if (plu && !(prev && prevPlu === nextPlu)) {
    const hit = await findByScalePlu(plu);
    if (hit && hit.id !== excludeId) {
      throw new Error(`Ya existe un producto con el PLU ${plu}: «${hit.name}».`);
    }
  }
}

export async function getProduct(id: number): Promise<Product | null> {
  const db = await getDb();
  const rows = await db.select<Product[]>(`${PRODUCT_SELECT} WHERE p.id = $1`, [id]);
  return rows.length ? rows[0] : null;
}

/** `demo`: ejemplo del rubro; queda marcado y no ocupa lugar en el plan gratis. */
export async function createProduct(
  input: ProductInput,
  options: { demo?: boolean } = {},
): Promise<number> {
  if (!options.demo) await assertCanCreateProduct();
  await assertUniqueProductCodes(input);
  const id = await withImmediateTransaction(async () => {
    const db = await getDb();
    const productSyncId = crypto.randomUUID().replace(/-/g, "");
    const res = await db.execute(
      `INSERT INTO products
         (sku, barcode, name, description, category_id, brand_id, supplier_id,
          cost, price, stock, min_stock, unit, tax_rate, expires_at, track_batches, scale_plu,
          image_path, is_kit, is_daily_menu, track_stock, show_on_menu,
          product_kind, prepare_mode, menu_schedule, duration_min, kitchen_station_id,
          warranty_months, sync_id, catalog_source)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,
               COALESCE($21, ${SHOW_ON_MENU_DEFAULT_SQL}),$22,$23,$24,$25,$26,$27,$28,$29)`,
      [
        input.sku ?? null,
        input.barcode ?? null,
        input.name,
        input.description ?? null,
        input.category_id ?? null,
        input.brand_id ?? null,
        input.supplier_id ?? null,
        input.cost,
        input.price,
        input.track_stock === false ? 0 : input.stock,
        input.min_stock,
        input.unit,
        input.tax_rate,
        input.expires_at ?? null,
        input.track_batches ? 1 : 0,
        input.scale_plu?.trim() || null,
        input.image_path ?? null,
        input.is_kit ? 1 : 0,
        input.is_daily_menu ? 1 : 0,
        input.track_stock === false ? 0 : 1,
        input.show_on_menu == null ? null : input.show_on_menu ? 1 : 0,
        input.product_kind ?? (input.is_kit ? "kit" : "standard"),
        input.prepare_mode ?? null,
        input.menu_schedule ?? null,
        input.duration_min && input.duration_min > 0 ? Math.round(input.duration_min) : null,
        input.kitchen_station_id ?? null,
        input.warranty_months != null && input.warranty_months > 0
          ? Math.round(input.warranty_months)
          : null,
        productSyncId,
        options.demo ? "demo" : null,
      ],
    );
    const productId = res.lastInsertId as number;
    await syncPrimaryBarcode(db, productId, input.barcode);
    // Sync LAN ignora products.stock: el stock viaja solo por stock_movements.
    if (input.track_stock !== false && Math.abs(input.stock) > 1e-9) {
      const movSyncId = crypto.randomUUID().replace(/-/g, "");
      await db.execute(
        `INSERT INTO stock_movements
           (product_id, movement_type, qty, reference_type, reference_id, sync_id)
         VALUES ($1, 'adjustment', $2, 'product_create', $3, $4)`,
        [productId, input.stock, productId, movSyncId],
      );
    }
    return productId;
  });
  await withRustDb(() => syncProductsFts([id]));
  scheduleMenuPortalPush();
  return id;
}

export async function updateProduct(id: number, input: ProductInput): Promise<void> {
  let priceChanged = false;
  let newPrice = input.price;
  const prevCodes = await (await getDb()).select<
    { barcode: string | null; sku: string | null; scale_plu: string | null }[]
  >("SELECT barcode, sku, scale_plu FROM products WHERE id = $1", [id]);
  await assertUniqueProductCodes(input, { excludeId: id, previous: prevCodes[0] ?? null });
  await withImmediateTransaction(async () => {
    const db = await getDb();
    const prev = await db.select<{ stock: number; price: number; name: string }[]>(
      "SELECT stock, price, name FROM products WHERE id = $1",
      [id],
    );
    const prevStock = prev[0]?.stock ?? 0;
    const prevPrice = prev[0]?.price ?? 0;
    newPrice = input.price;
    priceChanged = Math.abs(prevPrice - newPrice) >= 0.001;
    // Un ejemplo con otro nombre o precio pasa a ser del comercio y ocupa lugar en el plan gratis.
    if (priceChanged || (prev[0] && prev[0].name.trim() !== input.name.trim())) {
      await db.execute(
        "UPDATE products SET catalog_source = NULL WHERE id = $1 AND catalog_source = 'demo'",
        [id],
      );
    }
    await db.execute(
      `UPDATE products SET
         sku=$1, barcode=$2, name=$3, description=$4, category_id=$5,
         brand_id=$6, supplier_id=$7,
         cost=$8, price=$9, stock=$10, min_stock=$11, unit=$12, tax_rate=$13,
         expires_at=$14, track_batches=$15, scale_plu=$16, image_path=$17, is_kit=$18,
         is_daily_menu=$19, track_stock=$20, show_on_menu=COALESCE($21, show_on_menu),
         product_kind=$22, prepare_mode=$23, menu_schedule=$24, duration_min=$25,
         kitchen_station_id=$26, warranty_months=$27,
         updated_at=datetime('now','localtime')
       WHERE id=$28`,
      [
        input.sku ?? null,
        input.barcode ?? null,
        input.name,
        input.description ?? null,
        input.category_id ?? null,
        input.brand_id ?? null,
        input.supplier_id ?? null,
        input.cost,
        input.price,
        input.track_stock === false ? 0 : input.stock,
        input.min_stock,
        input.unit,
        input.tax_rate,
        input.expires_at ?? null,
        input.track_batches ? 1 : 0,
        input.scale_plu?.trim() || null,
        input.image_path ?? null,
        input.is_kit ? 1 : 0,
        input.is_daily_menu ? 1 : 0,
        input.track_stock === false ? 0 : 1,
        input.show_on_menu == null ? null : input.show_on_menu ? 1 : 0,
        input.product_kind ?? (input.is_kit ? "kit" : "standard"),
        input.prepare_mode ?? null,
        input.menu_schedule ?? null,
        input.duration_min && input.duration_min > 0 ? Math.round(input.duration_min) : null,
        input.kitchen_station_id ?? null,
        input.warranty_months != null && input.warranty_months > 0
          ? Math.round(input.warranty_months)
          : null,
        id,
      ],
    );
    await syncPrimaryBarcode(db, id, input.barcode);
    // Sync LAN: precio sí viaja en product; stock solo por movimiento (delta).
    const nextStock = input.track_stock === false ? 0 : input.stock;
    const delta = nextStock - prevStock;
    if (input.track_stock !== false && Math.abs(delta) > 1e-9) {
      const syncId = crypto.randomUUID().replace(/-/g, "");
      await db.execute(
        `INSERT INTO stock_movements
           (product_id, movement_type, qty, reference_type, reference_id, sync_id)
         VALUES ($1, 'adjustment', $2, 'product_edit', $3, $4)`,
        [id, delta, id, syncId],
      );
    }
  });
  if (priceChanged) {
    const { repriceOpenFiadoLines } = await import("./fiadoPriceSync");
    await repriceOpenFiadoLines({ productId: id, newUnitPrice: newPrice });
  }
  await withRustDb(() => syncProductsFts([id]));
  scheduleMenuPortalPush();
}

/** Precio de lista (antes): en dólares si el producto se vende en US$, si no en pesos. No toca lo que se cobra. */
export async function saveProductListPrice(id: number, amount: number, inUsd: boolean): Promise<void> {
  const value = Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : null;
  const db = await getDb();
  await db.execute(`UPDATE products SET list_price = $1, list_price_usd = $2 WHERE id = $3`, [
    inUsd ? null : value,
    inUsd ? value : null,
    id,
  ]);
}

export async function saveProductQtyDiscounts(id: number, tiers: QtyDiscountTier[]): Promise<void> {
  const db = await getDb();
  await db.execute(`UPDATE products SET qty_discounts = $1 WHERE id = $2`, [
    serializeQtyDiscounts(tiers),
    id,
  ]);
}

export { saveProductBagLoose } from "./bagLoose";

export async function deleteProduct(id: number): Promise<void> {
  await withRustDb(() => deactivateProducts([id]));
  scheduleMenuPortalPush();
}

/**
 * Copia un producto (ficha, kit, receta, modificadores, variantes).
 * Sin código de barras/SKU (evita choques); stock en 0; nombre con «(copia)».
 */
export async function duplicateProduct(sourceId: number): Promise<number> {
  const source = await getProduct(sourceId);
  if (!source) throw new Error("Producto no encontrado.");

  const baseName = source.name.replace(/\s*\(copia(?:\s*\d+)?\)\s*$/i, "").trim() || source.name;
  let name = `${baseName} (copia)`;
  const db = await getDb();
  const existing = await db.select<{ n: number }[]>(
    `SELECT COUNT(*) AS n FROM products WHERE active = 1 AND name LIKE $1`,
    [`${baseName} (copia%`],
  );
  const n = existing[0]?.n ?? 0;
  if (n > 0) name = `${baseName} (copia ${n + 1})`;

  const newId = await createProduct({
    sku: null,
    barcode: null,
    name,
    description: source.description,
    category_id: source.category_id,
    brand_id: source.brand_id ?? null,
    supplier_id: source.supplier_id ?? null,
    cost: source.cost,
    price: source.price,
    stock: 0,
    min_stock: source.min_stock,
    unit: source.unit,
    tax_rate: source.tax_rate,
    expires_at: source.expires_at ?? null,
    track_batches: false,
    scale_plu: null,
    image_path: source.image_path ?? null,
    is_kit: Boolean(source.is_kit),
    is_daily_menu: Boolean(source.is_daily_menu),
    track_stock: source.track_stock !== 0,
    show_on_menu: source.show_on_menu !== 0,
    product_kind: source.product_kind ?? (source.is_kit ? "kit" : "standard"),
    prepare_mode: source.prepare_mode ?? null,
    menu_schedule: source.menu_schedule ?? null,
  });

  await (await getDb()).execute(
    `UPDATE products SET
       list_price = (SELECT list_price FROM products WHERE id = $1),
       list_price_usd = (SELECT list_price_usd FROM products WHERE id = $1),
       qty_discounts = (SELECT qty_discounts FROM products WHERE id = $1),
       sell_loose = (SELECT sell_loose FROM products WHERE id = $1),
       loose_price_per_kg = (SELECT loose_price_per_kg FROM products WHERE id = $1),
       bag_kg = (SELECT bag_kg FROM products WHERE id = $1),
       open_bag_kg = 0
     WHERE id = $2`,
    [sourceId, newId],
  );

  const { copyProductPhotos } = await import("./productPhotos");
  await copyProductPhotos(sourceId, newId);

  const { listKitComponents, saveProductKit } = await import("./kits");
  const kit = await listKitComponents(sourceId);
  if (kit.length) {
    await saveProductKit(
      newId,
      kit.map((k) => ({ component_product_id: k.component_product_id, qty: k.qty })),
    );
  }

  const { getProductRecipe, saveProductRecipe } = await import("./recipes");
  const recipe = await getProductRecipe(sourceId);
  if (recipe?.items.length) {
    await saveProductRecipe(newId, {
      yield_qty: recipe.yield_qty,
      notes: recipe.notes,
      items: recipe.items.map((i) => ({
        ingredient_product_id: i.ingredient_product_id,
        qty: i.qty,
      })),
    });
  }

  const { listProductModifiers, saveProductModifiers } = await import("./modifiers");
  const mods = await listProductModifiers(sourceId);
  if (mods.length) {
    await saveProductModifiers(
      newId,
      mods.map((m) => ({
        name: m.name,
        price_delta: m.price_delta,
        linked_product_id: m.linked_product_id ?? null,
        qty: m.qty ?? 1,
      })),
    );
  }

  const { listVariants, saveProductVariants } = await import("./variants");
  const variants = await listVariants(sourceId);
  if (variants.length) {
    await saveProductVariants(
      newId,
      variants.map((v) => ({
        attributes: v.attributes,
        sku: "",
        barcode: "",
        price: v.price ?? "",
        stock: 0,
        min_stock: v.min_stock ?? 0,
      })),
    );
  }

  return newId;
}

export interface BulkPriceFilter {
  categoryId?: number | null;
  brandId?: number | null;
  supplierId?: number | null;
}

/** En la web una consulta admite como máximo 100 valores. La lista de ids va en un JSON. */
function idsInJson(param: number): string {
  return `id IN (SELECT value FROM json_each($${param}))`;
}

export async function bulkDeleteProducts(ids: number[]): Promise<number> {
  if (ids.length === 0) return 0;
  return withRustDb(() => deactivateProducts(ids));
}

/** Vacía el catálogo activo (borrado lógico de todos). */
export async function deleteAllActiveProducts(): Promise<number> {
  return withRustDb(() => deactivateAllProducts());
}

export async function bulkAdjustPricesByIds(percent: number, ids: number[]): Promise<number> {
  if (ids.length === 0) return 0;
  const db = await getDb();
  const factor = 1 + percent / 100;
  const res = await db.execute(
    `UPDATE products SET price = ROUND(price * $1, 2), updated_at=datetime('now','localtime')
     WHERE active = 1 AND ${idsInJson(2)}`,
    [factor, JSON.stringify(ids)],
  );
  const { repriceOpenFiadoForProductIds } = await import("./fiadoPriceSync");
  await repriceOpenFiadoForProductIds(ids);
  return res.rowsAffected ?? 0;
}

export async function bulkAdjustCostsByIds(percent: number, ids: number[]): Promise<number> {
  if (ids.length === 0) return 0;
  const db = await getDb();
  const factor = 1 + percent / 100;
  const res = await db.execute(
    `UPDATE products SET cost = ROUND(cost * $1, 2), updated_at=datetime('now','localtime')
     WHERE active = 1 AND ${idsInJson(2)}`,
    [factor, JSON.stringify(ids)],
  );
  return res.rowsAffected ?? 0;
}

/** Precio de venta = costo × (1 + margen%/100) */
export async function bulkApplyMarginByIds(marginPercent: number, ids: number[]): Promise<number> {
  if (ids.length === 0) return 0;
  const db = await getDb();
  const factor = 1 + marginPercent / 100;
  const res = await db.execute(
    `UPDATE products SET price = ROUND(cost * $1, 2), updated_at=datetime('now','localtime')
     WHERE active = 1 AND cost > 0 AND ${idsInJson(2)}`,
    [factor, JSON.stringify(ids)],
  );
  const { repriceOpenFiadoForProductIds } = await import("./fiadoPriceSync");
  await repriceOpenFiadoForProductIds(ids);
  return res.rowsAffected ?? 0;
}

export async function bulkAdjustStockByIds(
  ids: number[],
  mode: "add" | "set",
  value: number,
): Promise<number> {
  if (ids.length === 0) return 0;
  const db = await getDb();
  const stockExpr = mode === "set" ? "$1" : `stock + $1`;
  const res = await db.execute(
    `UPDATE products SET stock = ${stockExpr}, updated_at=datetime('now','localtime')
     WHERE active = 1 AND ${idsInJson(2)}`,
    [value, JSON.stringify(ids)],
  );
  return res.rowsAffected ?? 0;
}

export interface BulkFieldUpdate {
  category_id?: number | null;
  brand_id?: number | null;
  supplier_id?: number | null;
  unit?: string;
  /** Meses de garantía; null o ≤0 quita la garantía. */
  warranty_months?: number | null;
}

export async function bulkUpdateProductFieldsByIds(
  ids: number[],
  fields: BulkFieldUpdate,
): Promise<number> {
  if (ids.length === 0) return 0;
  const sets: string[] = [];
  const params: unknown[] = [];

  if ("category_id" in fields) {
    params.push(fields.category_id ?? null);
    sets.push(`category_id = $${params.length}`);
  }
  if ("brand_id" in fields) {
    params.push(fields.brand_id ?? null);
    sets.push(`brand_id = $${params.length}`);
  }
  if ("supplier_id" in fields) {
    params.push(fields.supplier_id ?? null);
    sets.push(`supplier_id = $${params.length}`);
  }
  if (fields.unit != null && fields.unit.trim() !== "") {
    params.push(fields.unit.trim());
    sets.push(`unit = $${params.length}`);
  }
  if ("warranty_months" in fields) {
    const raw = fields.warranty_months;
    const n = raw == null ? null : Math.round(Number(raw));
    params.push(n != null && Number.isFinite(n) && n > 0 ? n : null);
    sets.push(`warranty_months = $${params.length}`);
  }

  if (sets.length === 0) return 0;

  sets.push(`updated_at=datetime('now','localtime')`);
  const idParam = params.length + 1;
  const db = await getDb();
  const res = await db.execute(
    `UPDATE products SET ${sets.join(", ")} WHERE active = 1 AND ${idsInJson(idParam)}`,
    [...params, JSON.stringify(ids)],
  );
  return res.rowsAffected ?? 0;
}

/** Tienda web: mostrar u ocultar los productos elegidos. */
export async function bulkSetShowOnMenuByIds(ids: number[], show: boolean): Promise<number> {
  if (ids.length === 0) return 0;
  const db = await getDb();
  const res = await db.execute(
    `UPDATE products SET show_on_menu = $1, updated_at = datetime('now','localtime')
     WHERE active = 1 AND COALESCE(show_on_menu, 1) <> $1
       AND id IN (SELECT value FROM json_each($2))`,
    [show ? 1 : 0, JSON.stringify(ids)],
  );
  scheduleMenuPortalPush();
  return res.rowsAffected ?? 0;
}

/** Tienda web: mostrar u ocultar todos los productos del filtro de la lista (todas las páginas). */
export async function bulkSetShowOnMenuByFilter(filter: ProductFilter, show: boolean): Promise<number> {
  return withProductQuery(
    {
      search: filter.search,
      categoryId: filter.categoryId,
      brandId: filter.brandId,
      supplierId: filter.supplierId,
      onlyLowStock: filter.onlyLowStock,
      catalogKind: filter.catalogKind,
    },
    0,
    async (built) => {
      const db = await getDb();
      const flagIdx = built.params.length + 1;
      const res = await db.execute(
        `UPDATE products SET show_on_menu = $${flagIdx}, updated_at = datetime('now','localtime')
     WHERE COALESCE(show_on_menu, 1) <> $${flagIdx} AND id IN (
       SELECT p.id FROM products p ${built.ftsJoin} WHERE ${built.where.join(" AND ")}
     )`,
        [...built.params, show ? 1 : 0],
      );
      scheduleMenuPortalPush();
      return res.rowsAffected ?? 0;
    },
  );
}

export async function bulkAdjustPrices(
  percent: number,
  filter: BulkPriceFilter = {},
): Promise<number> {
  const db = await getDb();
  const factor = 1 + percent / 100;
  const where = ["active = 1"];
  const params: unknown[] = [factor];

  if (filter.categoryId === -1) {
    where.push("category_id IS NULL");
  } else if (filter.categoryId != null && filter.categoryId > 0) {
    params.push(filter.categoryId);
    where.push(`category_id = $${params.length}`);
  }
  if (filter.brandId === -1) {
    where.push("brand_id IS NULL");
  } else if (filter.brandId != null && filter.brandId > 0) {
    params.push(filter.brandId);
    where.push(`brand_id = $${params.length}`);
  }
  if (filter.supplierId === -1) {
    where.push("supplier_id IS NULL");
  } else if (filter.supplierId != null && filter.supplierId > 0) {
    params.push(filter.supplierId);
    where.push(`supplier_id = $${params.length}`);
  }

  const res = await db.execute(
    `UPDATE products SET price = ROUND(price * $1, 2), updated_at=datetime('now','localtime')
     WHERE ${where.join(" AND ")}`,
    params,
  );
  if ((res.rowsAffected ?? 0) > 0) {
    const idParams: unknown[] = [];
    const idWhere = ["active = 1"];
    if (filter.categoryId === -1) idWhere.push("category_id IS NULL");
    else if (filter.categoryId != null && filter.categoryId > 0) {
      idParams.push(filter.categoryId);
      idWhere.push(`category_id = $${idParams.length}`);
    }
    if (filter.brandId === -1) idWhere.push("brand_id IS NULL");
    else if (filter.brandId != null && filter.brandId > 0) {
      idParams.push(filter.brandId);
      idWhere.push(`brand_id = $${idParams.length}`);
    }
    if (filter.supplierId === -1) idWhere.push("supplier_id IS NULL");
    else if (filter.supplierId != null && filter.supplierId > 0) {
      idParams.push(filter.supplierId);
      idWhere.push(`supplier_id = $${idParams.length}`);
    }
    const touched = await db.select<{ id: number }[]>(
      `SELECT id FROM products WHERE ${idWhere.join(" AND ")}`,
      idParams,
    );
    const { repriceOpenFiadoForProductIds } = await import("./fiadoPriceSync");
    await repriceOpenFiadoForProductIds(touched.map((r) => r.id));
  }
  return res.rowsAffected ?? 0;
}

export async function decrementStock(
  items: { id: number; qty: number }[],
): Promise<void> {
  if (items.length === 0) return;
  await withImmediateTransaction(async () => {
    const db = await getDb();
    for (const it of items) {
      await db.execute("UPDATE products SET stock = stock - $1 WHERE id = $2", [
        it.qty,
        it.id,
      ]);
    }
  });
}

export interface ProductStats {
  total: number;
  lowStock: number;
  stockValue: number;
}

export async function getProductStats(): Promise<ProductStats> {
  const db = await getDb();
  const rows = await db.select<
    { total: number; low_stock: number; stock_value: number }[]
  >(
    `SELECT
       COUNT(*) AS total,
       SUM(${LOW_STOCK_CASE_SQL}) AS low_stock,
       COALESCE(SUM(stock * cost), 0) AS stock_value
     FROM products WHERE active = 1`,
  );
  const r = rows[0];
  return {
    total: r?.total ?? 0,
    lowStock: r?.low_stock ?? 0,
    stockValue: r?.stock_value ?? 0,
  };
}
