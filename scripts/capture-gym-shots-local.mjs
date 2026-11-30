/**
 * Registro local (web + worker) → seed gym → capturas reales.
 * Uso: node scripts/capture-gym-shots-local.mjs
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const outDir = path.join(root, "docs", "assets", "shots", "gimnasio");
const ORIGIN = process.env.WALQO_ORIGIN || "http://localhost:1430";
const email = process.env.WALQO_WEB_EMAIL || `gym.shots.${Date.now()}@walqo.test`;
const password = process.env.WALQO_WEB_PASSWORD || "WalQoGymShots1!";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(page, name) {
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `${name}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 88 });
  console.log("✓", name, Math.round(fs.statSync(file).size / 1024), "KB");
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(25_000);
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log("CONSOLE", m.text());
  });

  await page.goto(ORIGIN, { waitUntil: "networkidle", timeout: 60_000 });
  await page.getByRole("button", { name: /Probar Pro 30 días gratis/i }).click();
  await sleep(600);

  // Paso 1: negocio
  await page.locator("input:visible").first().fill("Gym Shots Demo");
  await page.getByRole("button", { name: /^Solo yo$/i }).click().catch(() => {});
  await page.getByRole("button", { name: /^Continuar$/i }).click();
  await sleep(700);

  console.log("paso2", (await page.locator("body").innerText()).slice(0, 400));

  // Paso 2: rubro
  const gymBtn = page.getByRole("button", { name: /Gimnasio/i }).first();
  if (await gymBtn.isVisible().catch(() => false)) {
    await gymBtn.click();
  } else {
    await page.getByText("Gimnasio", { exact: true }).first().click();
  }
  await sleep(300);
  await page.getByRole("button", { name: /^Continuar$/i }).click();
  await sleep(700);

  console.log("paso3", (await page.locator("body").innerText()).slice(0, 400));

  // Paso 3: preguntas opcionales
  await page.getByRole("button", { name: /^Continuar$/i }).click();
  await sleep(700);

  console.log("paso4", (await page.locator("body").innerText()).slice(0, 500));

  // Paso 4: cuenta
  const emailInput = page.locator('input[type="email"], input[placeholder*="@"]').first();
  await emailInput.fill(email);
  const passes = page.locator('input[type="password"]');
  const n = await passes.count();
  for (let i = 0; i < Math.min(n, 2); i++) await passes.nth(i).fill(password);
  await page.getByRole("button", { name: /Crear cuenta|Registr|Finalizar|Continuar|Empezar/i }).last().click();
  await sleep(3500);

  let body = await page.locator("body").innerText();
  console.log("post-register", body.slice(0, 800));

  // Verificar email si aparece
  if (/c[oó]digo|verific/i.test(body)) {
    console.error("Pide verificación de email — no se puede completar en local sin license-api.");
    await shot(page, "_blocked-verify");
    await browser.close();
    process.exit(2);
  }

  // PIN
  for (let attempt = 0; attempt < 3; attempt++) {
    if (await page.getByRole("button", { name: /Administrador/i }).first().isVisible().catch(() => false)) {
      await page.getByRole("button", { name: /Administrador/i }).first().click();
      await sleep(400);
    }
    const pin = page.locator("#login-pin").first();
    if (await pin.isVisible().catch(() => false)) {
      await pin.fill("1234");
      await page.getByRole("button", { name: /^Entrar$/i }).click();
      await sleep(2000);
      break;
    }
    body = await page.locator("body").innerText();
    if (/Recepci|Inicio|Accesos r/i.test(body)) break;
    await sleep(800);
  }

  body = await page.locator("body").innerText();
  console.log("inside", body.slice(0, 600));

  const seeded = await page.evaluate(async () => {
    try {
      const mod = await import("/src/db/gymDemo.ts");
      return await mod.seedGymDemo();
    } catch (e) {
      return { error: String(e?.message || e) };
    }
  });
  console.log("seed", seeded);
  await sleep(800);
  await page.reload({ waitUntil: "networkidle" });
  await sleep(1200);

  if (await page.getByRole("button", { name: /Administrador/i }).first().isVisible().catch(() => false)) {
    await page.getByRole("button", { name: /Administrador/i }).first().click();
    await page.locator("#login-pin").fill("1234");
    await page.getByRole("button", { name: /^Entrar$/i }).click();
    await sleep(1500);
  }

  await page.goto(`${ORIGIN}/`, { waitUntil: "domcontentloaded" });
  await sleep(1200);

  const search = page.getByPlaceholder(/Buscar socio|carnet QR/i).first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill("Ana");
    await sleep(800);
    const hit = page.getByRole("button", { name: /Ana/i }).first();
    if (await hit.isVisible().catch(() => false)) await hit.click();
    await sleep(900);
  }
  await shot(page, "app-recepcion");

  const qrBtn = page.getByRole("button", { name: /Carnet QR/i }).first();
  if (await qrBtn.isVisible().catch(() => false)) {
    await qrBtn.click();
    await sleep(700);
  }
  await shot(page, "app-checkin");

  await page.goto(`${ORIGIN}/membresias`, { waitUntil: "domcontentloaded" }).catch(() => {});
  // HashRouter vs BrowserRouter
  await page.evaluate(() => {
    if (location.hash !== undefined) location.hash = "#/membresias";
  });
  await page.goto(`${ORIGIN}/#/membresias`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await sleep(1500);
  // try SPA navigate
  await page.evaluate(() => {
    const a = document.querySelector('a[href="/membresias"], a[href="#/membresias"]');
    if (a) a.click();
  });
  await sleep(1200);
  await shot(page, "app-membresias");

  await page.evaluate(() => {
    const a = document.querySelector('a[href="/clases-gym"], a[href="#/clases-gym"]');
    if (a) a.click();
  });
  await sleep(1200);
  await shot(page, "app-clases");

  console.log("email", email);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
