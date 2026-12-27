import { test, expect } from "../support/fixtures";
import {
  confirmPosCheckout,
  loginAsAdmin,
  navigateSidebar,
  openCashSession,
  openPosCheckout,
  scanProductInPos,
  seedProducts,
  unlockAdminConfig,
} from "../support/helpers";

test.describe("Medios de pago opcionales", () => {
  test("Sanluiseña y cuenta por transferencia se activan en Configuración", async ({ tauriPage: page }) => {
    await loginAsAdmin(page);
    await seedProducts(page, 1);
    await openCashSession(page);

    await navigateSidebar(page, "Punto de venta");
    await scanProductInPos(page, "E2E00000000");
    let pay = await openPosCheckout(page);
    await expect(pay.getByRole("button", { name: /Sanluiseña/ })).toHaveCount(0);
    await pay.getByRole("group", { name: "Medio de pago" }).getByRole("button", { name: /Transferencia/ }).click();
    await expect(pay.getByTestId("transfer-account")).toHaveCount(0);
    await page.keyboard.press("Escape");

    await navigateSidebar(page, "Configuración");
    await unlockAdminConfig(page);
    await page.getByRole("button", { name: /Datos del comercio/ }).click();
    const sanluis = page.getByRole("switch", { name: "Cobro con Sanluiseña" });
    await sanluis.click();
    await expect(sanluis).toHaveAttribute("aria-checked", "true");
    const transfer = page.getByRole("switch", { name: "Elegir la cuenta en cada transferencia" });
    await transfer.click();
    await expect(transfer).toHaveAttribute("aria-checked", "true");
    await page.getByLabel("Sumar otra cuenta").fill("Banco Nación QA");
    await page.getByRole("button", { name: "Agregar", exact: true }).click();
    await expect(page.getByText(/Cuentas para elegir: .*Banco Nación QA/)).toBeVisible();

    await navigateSidebar(page, "Punto de venta");
    await scanProductInPos(page, "E2E00000000");
    pay = await openPosCheckout(page);
    await pay.getByRole("group", { name: "Medio de pago" }).getByRole("button", { name: /Transferencia/ }).click();
    await pay.getByTestId("transfer-account").selectOption({ label: "Banco Nación QA" });
    await confirmPosCheckout(page);

    await scanProductInPos(page, "E2E00000000");
    pay = await openPosCheckout(page);
    await pay.getByRole("group", { name: "Medio de pago" }).getByRole("button", { name: /Sanluiseña/ }).click();
    await confirmPosCheckout(page);

    await navigateSidebar(page, "Reportes");
    const main = page.getByRole("main");
    await expect(main.getByText("Banco Nación QA").first()).toBeVisible({ timeout: 15_000 });
    await expect(main.getByRole("listitem").filter({ hasText: "Sanluiseña" }).first()).toBeVisible();
  });
});
