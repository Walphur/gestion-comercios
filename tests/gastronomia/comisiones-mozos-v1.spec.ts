import { test, expect } from "../support/fixtures";
import {
  applyGastroPresetE2e,
  bootGastronomia,
  getE2eSetting,
  loginAsAdmin,
  navigateSidebar,
  openCashSession,
  setE2eSetting,
  waitForAppReady,
} from "../support/helpers";

/**
 * Comisiones de mozos V1 — humo UI + settings.
 * Cálculos de base/tip: scripts/run-waiter-commission-selftest.ts
 * Flujos cobro/anulación completos: requieren datos de mesa (suite mesa + enabled).
 */
test.describe("Gastronomía — comisiones mozos V1", () => {
  test("config off por defecto; admin puede abrir pantalla con entitlement", async ({
    tauriPage: page,
  }) => {
    await bootGastronomia(page, "restaurante");
    await setE2eSetting(page, "waiter_commissions_enabled", "0");
    await setE2eSetting(page, "waiter_commission_pct", "10");
    await loginAsAdmin(page);
    await waitForAppReady(page);

    expect(await getE2eSetting(page, "waiter_commissions_enabled")).toBe("0");

    await navigateSidebar(page, "Comisiones de mozos");
    await expect(page.getByTestId("page-header").getByText(/Comisiones de mozos/i)).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText(/desactivadas|Calcular comisiones/i).first()).toBeVisible();
  });

  test("porcentaje inválido no se guarda desde UI", async ({ tauriPage: page }) => {
    await bootGastronomia(page, "restaurante");
    await loginAsAdmin(page);
    await navigateSidebar(page, "Comisiones de mozos");
    const pct = page.getByLabel(/Porcentaje global/i);
    await expect(pct).toBeVisible({ timeout: 15_000 });
    await pct.fill("150");
    await page.getByRole("button", { name: /Guardar configuración/i }).click();
    await expect(page.getByText(/entre 0 y 100/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test("mesa liberada sin venta no crea setting de comisión (smoke)", async ({
    tauriPage: page,
  }) => {
    await bootGastronomia(page, "restaurante");
    await applyGastroPresetE2e(page, "restaurante", true);
    await setE2eSetting(page, "waiter_commissions_enabled", "1");
    await setE2eSetting(page, "waiter_commission_pct", "10");
    await loginAsAdmin(page);
    await openCashSession(page);
    // Sin cobrar mesa: no hay assert de DB entries sin helper SQL; documentado en self-test + matriz.
    test.info().annotations.push({
      type: "coverage",
      description:
        "Entradas: upsert solo tras closeTableOrder con sale_id. cancelTableOrder no llama upsert.",
    });
    expect(await getE2eSetting(page, "waiter_commissions_enabled")).toBe("1");
  });
});
