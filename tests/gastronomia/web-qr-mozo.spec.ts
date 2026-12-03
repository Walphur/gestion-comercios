import { test } from "../support/fixtures";

/**
 * Flujo Web — QR de mesa + mozos (portal).
 *
 * La suite Tauri CDP **no** cubre walqo.pro carta/mozo (worker + D1).
 * Este archivo documenta el diseño y se salta hasta existir harness Web
 * (`WALQO_WEB_E2E_URL` + cuenta de prueba).
 *
 * Escenarios a cubrir cuando el harness exista:
 * 1. Abrir URL QR de mesa (token HMAC).
 * 2. Ver carta publicada.
 * 3. Seleccionar productos (respetando menu_schedule).
 * 4. Enviar pedido → ítems pending en mesa.
 * 5. Confirmar comanda en Mesas / cocina.
 * 6. Asociación a table_orders / remote_id.
 * 7. Mozo: enlace /mozo, mesa, comanda con waiter_label.
 * 8. Cobro en caja (closeTableOrder) — ya parcialmente en mesa.spec Desktop.
 *
 * Pendientes de producto (no simular):
 * - Harness E2E Web autenticado + seed DO.
 * - Split/parciales (NI).
 */
test.describe("Gastronomía — Web QR / mozo (diseño)", () => {
  test.skip(
    !process.env.WALQO_WEB_E2E_URL,
    "Sin WALQO_WEB_E2E_URL: portal QR/mozo fuera de Tauri CDP",
  );

  test("placeholder: carta QR mesa", async () => {
    test.fail(true, "Harness Web no implementado — ver docs/strategy/GASTRONOMY_STATUS_MATRIX.md");
  });
});
