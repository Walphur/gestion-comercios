/**
 * Captura pantallas reales del rubro Gimnasio en WalQo Web (tras seed).
 *
 * Requisitos:
 *   1) workers/walqo-web: npm run dev (puerto 8790)
 *   2) npm run dev:web
 *   3) Sesión ya logueada en el navegador CDP, o variables:
 *        WALQO_ORIGIN=http://localhost:5173
 *        WALQO_WEB_EMAIL / WALQO_WEB_PASSWORD (opcional login)
 *
 * Uso:
 *   node scripts/capture-gym-shots.mjs
 *
 * Escribe JPEG en docs/assets/shots/gimnasio/
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const outDir = path.join(root, "docs", "assets", "shots", "gimnasio");
const ORIGIN = process.env.WALQO_ORIGIN || "http://127.0.0.1:5173";
const CDP = process.env.WALQO_CDP || "";

const VIEW = { width: 1440, height: 900 };

async function shot(page, name) {
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `${name}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 88, fullPage: false });
  console.log("✓", name, Math.round(fs.statSync(file).size / 1024), "KB");
}

async function main() {
  let browser;
  let page;
  if (CDP) {
    browser = await chromium.connectOverCDP(CDP);
    const ctx = browser.contexts()[0];
    page = ctx.pages().find((p) => p.url().includes(ORIGIN.replace(/https?:\/\//, ""))) || ctx.pages()[0];
    if (!page) throw new Error("Sin página en CDP");
  } else {
    browser = await chromium.launch({ headless: true });
    const ctx = await browser.newContext({ viewport: VIEW });
    page = await ctx.newPage();
    await page.goto(ORIGIN, { waitUntil: "networkidle", timeout: 60_000 });
  }

  await page.setViewportSize(VIEW);

  const email = process.env.WALQO_WEB_EMAIL;
  const password = process.env.WALQO_WEB_PASSWORD;
  if (email && password) {
    const emailField = page.locator('input[type="email"], input[name="email"]').first();
    if (await emailField.isVisible().catch(() => false)) {
      await emailField.fill(email);
      await page.locator('input[type="password"]').first().fill(password);
      await page.getByRole("button", { name: /Entrar|Iniciar/i }).first().click();
      await page.waitForTimeout(2500);
    }
  }

  // Seed vía RPC del módulo gymDemo si la app ya está adentro
  const seeded = await page.evaluate(async () => {
    try {
      const mod = await import("/src/db/gymDemo.ts");
      const r = await mod.seedGymDemo();
      return r;
    } catch (e) {
      return { error: String(e) };
    }
  }).catch((e) => ({ error: String(e) }));
  console.log("seed:", seeded);

  await page.goto(`${ORIGIN}/#/`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.waitForTimeout(1500);

  // Buscar socio demo
  const search = page.getByPlaceholder(/Buscar socio|carnet QR/i).first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill("Ana");
    await page.waitForTimeout(800);
    const hit = page.getByRole("button", { name: /Ana/i }).first();
    if (await hit.isVisible().catch(() => false)) await hit.click();
    await page.waitForTimeout(800);
  }
  await shot(page, "app-recepcion");

  // QR visible
  const qrBtn = page.getByRole("button", { name: /Carnet QR|QR/i }).first();
  if (await qrBtn.isVisible().catch(() => false)) {
    await qrBtn.click();
    await page.waitForTimeout(600);
  }
  await shot(page, "app-checkin");

  await page.goto(`${ORIGIN}/#/membresias`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.waitForTimeout(1500);
  await shot(page, "app-membresias");

  await page.goto(`${ORIGIN}/#/clases-gym`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.waitForTimeout(1500);
  await shot(page, "app-clases");

  // Carnet QR dedicado: ficha socio
  await page.goto(`${ORIGIN}/#/clientes`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.waitForTimeout(1200);
  const row = page.getByText(/Ana López/i).first();
  if (await row.isVisible().catch(() => false)) {
    await row.click();
    await page.waitForTimeout(1000);
  }
  await shot(page, "app-carnet-qr");

  if (!CDP) await browser.close();
  console.log("\nListo →", outDir);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
