import { getSetting, setSetting } from "./settings";
import { normalizeWarrantyMonths } from "../lib/productWarranty";

const KEY = "product_warranty_default_months";

/** Meses por defecto al crear un producto nuevo (0 = sin default). */
export async function getProductWarrantyDefaultMonths(): Promise<number> {
  const raw = await getSetting(KEY);
  const n = Number.parseInt(String(raw ?? "").trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export async function setProductWarrantyDefaultMonths(months: number): Promise<void> {
  const n = normalizeWarrantyMonths(months);
  await setSetting(KEY, n == null ? "0" : String(n));
}

/**
 * Meses a copiar en la línea: el del producto si tiene; si no, el default del local
 * (solo cuando el producto existe). Mano de obra / líneas sin producto → null.
 */
export function resolveLineWarrantyMonths(
  productWarranty: number | null | undefined,
  defaultMonths: number,
  opts?: { isLabor?: boolean; hasProduct?: boolean },
): number | null {
  if (opts?.isLabor) return null;
  const fromProduct = normalizeWarrantyMonths(productWarranty);
  if (fromProduct != null) return fromProduct;
  if (opts?.hasProduct === false) return null;
  return normalizeWarrantyMonths(defaultMonths);
}
