import { test, expect } from "../support/fixtures";
import {
  applyGastroPresetE2e,
  bootGastronomia,
  getE2eSetting,
  loginAsAdmin,
  setE2eSetting,
  waitForAppReady,
} from "../support/helpers";

/**
 * Flujo C — Configuración de subrubros / presets.
 * Verifica espejo SQL de applyGastroPreset (misma regla: no reescribe si ya aplicado).
 */
test.describe("Gastronomía — presets (Flujo C)", () => {
  test("restaurante prende mesas, cocina y mozos", async ({ tauriPage: page }) => {
    await bootGastronomia(page, "restaurante");
    await loginAsAdmin(page);
    await waitForAppReady(page);

    expect(await getE2eSetting(page, "rubro")).toBe("gastronomia");
    expect(await getE2eSetting(page, "gastro_subtype")).toBe("restaurante");
    expect(await getE2eSetting(page, "tables_enabled")).toBe("1");
    expect(await getE2eSetting(page, "kitchen_enabled")).toBe("1");
    expect(await getE2eSetting(page, "waiter_phones_enabled")).toBe("1");
    expect(await getE2eSetting(page, "pos_fulfillment_enabled")).toBe("1");
    expect(await getE2eSetting(page, "gastro_preset_applied")).toBe("1");
  });

  test("rotisería, pizzería y cafetería: flags alineados a gastroSubtypes", async ({
    tauriPage: page,
  }) => {
    await bootGastronomia(page, "rotiseria");
    await loginAsAdmin(page);

    expect(await getE2eSetting(page, "tables_enabled")).toBe("0");
    expect(await getE2eSetting(page, "kitchen_enabled")).toBe("1");
    expect(await getE2eSetting(page, "waiter_phones_enabled")).toBe("0");
    expect(await getE2eSetting(page, "pos_fulfillment_enabled")).toBe("1");
    expect(await getE2eSetting(page, "menu_portal_delivery")).toBe("1");

    const pizza = await applyGastroPresetE2e(page, "pizzeria", true);
    expect(pizza.applied).toBe(true);
    expect(await getE2eSetting(page, "gastro_subtype")).toBe("pizzeria");
    expect(await getE2eSetting(page, "tables_enabled")).toBe("0");
    expect(await getE2eSetting(page, "kitchen_enabled")).toBe("1");

    const cafe = await applyGastroPresetE2e(page, "cafeteria", true);
    expect(cafe.applied).toBe(true);
    expect(await getE2eSetting(page, "menu_portal_pickup")).toBe("1");
    expect(await getE2eSetting(page, "menu_portal_delivery")).toBe("0");
  });

  test("bar: mesas on, pickup/delivery off", async ({ tauriPage: page }) => {
    await bootGastronomia(page, "bar");
    await loginAsAdmin(page);
    expect(await getE2eSetting(page, "tables_enabled")).toBe("1");
    expect(await getE2eSetting(page, "waiter_phones_enabled")).toBe("1");
    expect(await getE2eSetting(page, "menu_portal_pickup")).toBe("0");
    expect(await getE2eSetting(page, "menu_portal_delivery")).toBe("0");
  });

  test("reaplicar preset sin force no pisa settings personalizados", async ({
    tauriPage: page,
  }) => {
    await bootGastronomia(page, "restaurante");
    await loginAsAdmin(page);

    await setE2eSetting(page, "tables_enabled", "0");
    await setE2eSetting(page, "kitchen_enabled", "0");

    const second = await applyGastroPresetE2e(page, "bar", false);
    expect(second.applied).toBe(false);
    expect(await getE2eSetting(page, "gastro_subtype")).toBe("bar");
    expect(await getE2eSetting(page, "tables_enabled")).toBe("0");
    expect(await getE2eSetting(page, "kitchen_enabled")).toBe("0");

    const forced = await applyGastroPresetE2e(page, "bar", true);
    expect(forced.applied).toBe(true);
    expect(await getE2eSetting(page, "tables_enabled")).toBe("1");
    expect(await getE2eSetting(page, "kitchen_enabled")).toBe("1");
    expect(await getE2eSetting(page, "waiter_phones_enabled")).toBe("1");
  });
});
