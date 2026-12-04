/** Snippet para Playwright MCP browser_run_code_unsafe — capturas taller tablet */
export default async function (page) {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const root = "F:/Juan Archivos/Apps de gestion/Kiosco y comercios";
  const outDir = path.join(root, "docs/marketing/qa-visual/taller-tablet");
  const harnessPath = path.join(outDir, "phone-harness.html");
  const html = fs.readFileSync(harnessPath, "utf8");

  const shots = [
    { file: "tablet-inicio-taller-768x1024.png", view: "home", w: 768, h: 1024, fullPage: false },
    { file: "tablet-historial-patente-768x1024.png", view: "historial", w: 768, h: 1024, fullPage: false },
    { file: "tablet-tablero-autos-768x1024.png", view: "tablero", w: 768, h: 1024, fullPage: false },
    { file: "tablet-menu-taller-768x1024.png", view: "drawer", w: 768, h: 1024, fullPage: false },
    { file: "tablet-nuevo-ingreso-checklist-768x1024.png", view: "ingreso", w: 768, h: 1024, fullPage: true },
    { file: "tablet-nuevo-ingreso-checklist-1024x768.png", view: "ingreso", w: 1024, h: 768, fullPage: true },
  ];

  const written = [];
  for (const shot of shots) {
    await page.setViewportSize({ width: shot.w, height: shot.h });
    await page.setContent(html, { waitUntil: "domcontentloaded" });
    await page.evaluate((view) => {
      if (typeof showView === "function") showView(view);
    }, shot.view);
    await page.waitForTimeout(250);
    const dest = path.join(outDir, shot.file);
    await page.screenshot({ path: dest, fullPage: shot.fullPage });
    written.push(shot.file);

    if (shot.view === "ingreso") {
      await page.locator("#tiAmortDel").scrollIntoViewIfNeeded().catch(() => {});
      await page.screenshot({
        path: path.join(outDir, shot.file.replace(".png", "-tren-frenos.png")),
        fullPage: false,
      });
      written.push(shot.file.replace(".png", "-tren-frenos.png"));
      await page.locator('[data-oil="tiAceiteMot"]').scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(outDir, shot.file.replace(".png", "-fluidos-aceite.png")),
        fullPage: false,
      });
      written.push(shot.file.replace(".png", "-fluidos-aceite.png"));
      await page.locator("#tiPresion").scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(outDir, shot.file.replace(".png", "-toggles-chips.png")),
        fullPage: false,
      });
      written.push(shot.file.replace(".png", "-toggles-chips.png"));
    }
  }
  return { ok: true, written, outDir };
}