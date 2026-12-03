import { test, expect } from "../support/fixtures";
import {
  bootGastronomia,
  confirmPosCheckout,
  finalizePosSale,
  loginAsAdmin,
  navigateSidebar,
  openCashSession,
  openPosCheckout,
  productStockByBarcode,
  scanProductInPos,
} from "../support/helpers";

/**
 * Flujo B — Venta desde POS gastronómico (producto prepared on_demand + receta).
 */
test.describe("Gastronomía — POS (Flujo B)", () => {
  test.beforeEach(async ({ tauriPage: page }) => {
    await bootGastronomia(page, "cafeteria");
    await loginAsAdmin(page);
    await openCashSession(page);
  });

  test("venta de café descuenta grano (receta on_demand)", async ({ tauriPage: page }) => {
    const before = await productStockByBarcode(page, "E2EGASTROING");
    expect(before).toBeGreaterThan(0);

    await navigateSidebar(page, "Punto de venta");
    await scanProductInPos(page, "E2EGASTRO01");
    await finalizePosSale(page);

    await navigateSidebar(page, "Ventas");
    await expect(page.locator("table tbody tr").first()).toBeVisible();

    const after = await productStockByBarcode(page, "E2EGASTROING");
    expect(after).not.toBeNull();
    expect(after!).toBeLessThan(before!);
  });

  test("venta con descuento en cobro", async ({ tauriPage: page }) => {
    await navigateSidebar(page, "Punto de venta");
    await scanProductInPos(page, "E2EGASTRO01");
    const pay = await openPosCheckout(page);
    await pay.getByLabel("Ajuste %").fill("-10");
    await pay.getByLabel("Ajuste %").press("Tab");
    await expect(pay.locator(".pos-pay__subtotal", { hasText: "Ajuste" })).toBeVisible();
    await confirmPosCheckout(page);
    await navigateSidebar(page, "Ventas");
    await expect(page.locator("table tbody tr").first()).toBeVisible();
  });
});
