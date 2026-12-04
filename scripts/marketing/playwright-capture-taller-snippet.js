async (page) => {
  const fs = require("node:fs");
  const path = require("node:path");
  const root = "F:/Juan Archivos/Apps de gestion/Kiosco y comercios";
  const outDir = path.join(root, "docs/marketing/qa-visual/taller-tablet");
  const html = fs.readFileSync(path.join(outDir, "phone-harness.html"), "utf8");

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
    await page.waitForTimeout(300);
    const dest = path.join(outDir, shot.file);
    await page.screenshot({ path: dest, fullPage: shot.fullPage });
    written.push(shot.file);

    if (shot.view === "ingreso") {
      await page.locator("#tiAmortDel").scrollIntoViewIfNeeded().catch(() => {});
      const tren = shot.file.replace(".png", "-tren-frenos.png");
      await page.screenshot({ path: path.join(outDir, tren), fullPage: false });
      written.push(tren);
      await page.locator('[data-oil="tiAceiteMot"]').scrollIntoViewIfNeeded();
      const fluidos = shot.file.replace(".png", "-fluidos-aceite.png");
      await page.screenshot({ path: path.join(outDir, fluidos), fullPage: false });
      written.push(fluidos);
      await page.locator("#tiPresion").scrollIntoViewIfNeeded();
      const toggles = shot.file.replace(".png", "-toggles-chips.png");
      await page.screenshot({ path: path.join(outDir, toggles), fullPage: false });
      written.push(toggles);
    }
  }
  return { ok: true, written };
}