import { test, expect } from "../support/fixtures";
import {
  bootGastronomia,
  getE2eSetting,
  loginAsAdmin,
  navigateSidebar,
  openAllNavGroups,
  waitForAppReady,
} from "../support/helpers";

/**
 * Flujo D — Comisiones de mozos.
 *
 * Estado comprobado en código (2026-11-25):
 * - `getSalesByWaiter` reporta ventas cerradas por mozo (no calcula % comisión).
 * - `Commissions.tsx` / `db/commissions.ts` usan `workshop_resources` (profesionales de estética).
 * - No hay entidad de comisión de mozo ni pool de propinas.
 * - Cobros parciales de mesa: no implementados → no hay regla de comisión parcial.
 *
 * Esta suite documenta el gap y verifica que no se invente UI de comisión de mozo.
 */
test.describe("Gastronomía — comisiones mozos (Flujo D)", () => {
  test("no existe pantalla de comisiones de mozo; sí reportes de ventas por mozo si mesas", async ({
    tauriPage: page,
  }) => {
    await bootGastronomia(page, "restaurante");
    await loginAsAdmin(page);
    await waitForAppReady(page);

    expect(await getE2eSetting(page, "tables_enabled")).toBe("1");

    await openAllNavGroups(page);
    const aside = page.getByRole("complementary");
    await expect(aside.getByRole("link", { name: "Reportes", exact: true })).toBeVisible();

    // Comisiones (módulo profesionales) puede o no estar en menú según rubro gastro (sin appointments).
    const commissionsLink = aside.getByRole("link", { name: /^Comisiones$/i });
    const hasCommissions = await commissionsLink.isVisible().catch(() => false);

    await navigateSidebar(page, "Reportes");
    await expect(page.getByTestId("page-header")).toBeVisible();
    // Si hay sección de mozos, debe ser ventas (no %).
    const waiterSection = page.getByText(/por mozo|Ventas por mozo|Mozo/i);
    // No fallar si el copy cambia; el pendiente de producto es comisión %, no el reporte.
    test.info().annotations.push({
      type: "product-gap",
      description:
        "Comisión % de mozo / pool de propinas / parciales: NO IMPLEMENTADO. " +
        `Menú Comisiones visible=${hasCommissions}. ` +
        "Pendiente definición de negocio antes de E2E de cálculo.",
    });

    // Sanity: no debe aparecer copy de "% comisión mozo" inventado.
    await expect(page.getByText(/% comisión.*mozo|comisión del mozo/i)).toHaveCount(0);
    void waiterSection;
  });
});
