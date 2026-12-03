import { test, expect } from "../support/fixtures";
import {
  bootGastronomia,
  loginAsAdmin,
  navigateSidebar,
  openCashSession,
  scanProductInPos,
  tauriInvoke,
  waitForAppReady,
} from "../support/helpers";

/**
 * Flujo E — Menú programado (`menu_schedule`).
 * Tras G1: POS/carta bloquean fuera de horario; JSON inválido no oculta.
 */
test.describe("Gastronomía — menu_schedule (Flujo E)", () => {
  test("persiste JSON de schedule en menú del día", async ({ tauriPage: page }) => {
    await bootGastronomia(page, "restaurante");
    await loginAsAdmin(page);
    await waitForAppReady(page);

    const schedule = await tauriInvoke<string | null>(page, "e2e_product_field_by_barcode", {
      barcode: "E2EGASTROMENU",
      field: "menu_schedule",
    });
    expect(schedule).toBeTruthy();
    const parsed = JSON.parse(schedule!);
    expect(parsed.from).toBe("11:00");
    expect(parsed.to).toBe("15:00");
    expect(Array.isArray(parsed.days)).toBe(true);

    await navigateSidebar(page, "Productos");
    await page.getByPlaceholder(/Buscar/i).fill("E2E Menú");
    await expect(page.getByText("E2E Menú día").first()).toBeVisible({ timeout: 20_000 });
  });

  test("POS respeta horario del menú del día", async ({ tauriPage: page }) => {
    await bootGastronomia(page, "cafeteria");
    await loginAsAdmin(page);
    await openCashSession(page);
    await navigateSidebar(page, "Punto de venta");

    const now = new Date();
    const day = now.getDay();
    const mins = now.getHours() * 60 + now.getMinutes();
    const inWindow = day >= 1 && day <= 5 && mins >= 11 * 60 && mins < 15 * 60;

    await scanProductInPos(page, "E2EGASTROMENU");

    if (inWindow) {
      await expect(page.getByText(/E2E Menú día/i).first()).toBeVisible({ timeout: 10_000 });
    } else {
      await expect(page.getByText(/no está en carta ahora|Fuera de horario|Fuera de día/i).first()).toBeVisible({
        timeout: 10_000,
      });
    }
  });
});
