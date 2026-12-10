#!/usr/bin/env node
/**
 * Capturas before/after navidad — requiere Tauri E2E (:1420 + CDP :9222).
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const outDir = path.join(root, "docs", "design", "shots", "christmas-2026");
const APP = process.env.APP_ORIGIN ?? "http://localhost:1420";

function pickTauriPage(context) {
  return context.pages().find((p) => {
    const url = p.url();
    return url.includes("localhost:1420") && !url.startsWith("blob:");
  });
}

async function waitForTauriPage(context, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const page = pickTauriPage(context);
    if (page) return page;
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("No Tauri page on :1420");
}

async function tauriInvoke(page, cmd, args = {}) {
  await page.waitForFunction(() => !!window.__GESTION_E2E__, undefined, { timeout: 90_000 });
  return page.evaluate(
    async ({ command, payload }) => window.__GESTION_E2E__.invoke(command, payload),
    { command: cmd, payload: args },
  );
}

async function ensureLoggedIn(page) {
  await page.goto(`${APP}/#/login`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForFunction(() => !!window.__GESTION_E2E__, undefined, { timeout: 90_000 });
  const pin = page.locator("#login-pin");
  try {
    await pin.waitFor({ state: "visible", timeout: 12_000 });
    await page.getByRole("button", { name: /Administrador/i }).first().click();
    await pin.fill("1234");
    await page.getByRole("button", { name: "Entrar" }).click();
  } catch {
    /* ya dentro */
  }
  await page.getByRole("main").waitFor({ state: "visible", timeout: 90_000 });
  await page
    .getByText(/^Cargando(\.\.\.|…)$/)
    .first()
    .waitFor({ state: "hidden", timeout: 90_000 })
    .catch(() => {});
}

async function applySettingsAndReload(page) {
  await page.reload({ waitUntil: "domcontentloaded" });
  await ensureLoggedIn(page);
}

async function setChristmas(page, enabled) {
  await tauriInvoke(page, "e2e_set_setting", {
    key: "appearance_christmas_theme",
    value: enabled ? "1" : "0",
  });
  await applySettingsAndReload(page);
}

async function setTheme(page, mode) {
  await tauriInvoke(page, "e2e_set_setting", { key: "ui_theme", value: mode });
  await applySettingsAndReload(page);
}

async function shot(page, name) {
  await page.waitForTimeout(600);
  const file = path.join(outDir, name);
  await page.screenshot({ path: file, type: "png", fullPage: false });
  console.log(name);
}

async function ensureSidebarExpanded(page) {
  const aside = page.getByRole("complementary");
  await aside.waitFor({ state: "visible", timeout: 60_000 });
  const toggle = aside.getByRole("button", { name: /Expandir|Contraer/i });
  if (await toggle.isVisible().catch(() => false)) {
    const expanded = await aside.evaluate((el) => el.getAttribute("data-sidebar-expanded") === "true");
    if (!expanded) await toggle.click();
  }
}

async function goToAppearancePanel(page) {
  await ensureSidebarExpanded(page);
  const aside = page.getByRole("complementary");
  const configLink = aside.getByRole("link", { name: "Configuración", exact: true });
  const collapsed = aside.locator('button[data-nav-group][aria-expanded="false"]');
  for (let n = await collapsed.count(); n > 0; n--) {
    if (await configLink.isVisible().catch(() => false)) break;
    await collapsed.first().click();
  }
  await configLink.click();
  const pin = page.getByLabel("PIN de administrador");
  const hub = page.getByRole("heading", { name: "Mi comercio" });
  await hub.or(pin).waitFor({ state: "visible", timeout: 30_000 });
  if (await pin.isVisible()) {
    await pin.fill("1234");
    await page.getByRole("button", { name: "Ingresar" }).click();
  }
  await hub.waitFor({ state: "visible", timeout: 30_000 });
  await page.getByRole("main").getByRole("button", { name: /^Apariencia/ }).click();
  await page.getByRole("heading", { name: "Apariencia" }).waitFor({ state: "visible", timeout: 60_000 });
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const cdp = process.env.PLAYWRIGHT_CDP_URL ?? "http://127.0.0.1:9222";
  const browser = await chromium.connectOverCDP(cdp);
  const ctx = browser.contexts()[0];
  if (!ctx) throw new Error("Sin contexto CDP");
  const page = await waitForTauriPage(ctx, 90_000);

  await ensureLoggedIn(page);

  await page.setViewportSize({ width: 1366, height: 768 });
  await setTheme(page, "light");
  await setChristmas(page, false);
  await page.goto(`${APP}/#/`, { waitUntil: "domcontentloaded" });
  await ensureLoggedIn(page);
  await shot(page, "before-desktop-light-inicio.png");

  await setChristmas(page, true);
  await page.goto(`${APP}/#/`, { waitUntil: "domcontentloaded" });
  await ensureLoggedIn(page);
  await shot(page, "after-desktop-light-inicio.png");

  await setTheme(page, "dark");
  await setChristmas(page, false);
  await page.goto(`${APP}/#/`, { waitUntil: "domcontentloaded" });
  await ensureLoggedIn(page);
  await shot(page, "before-desktop-dark-inicio.png");

  await setChristmas(page, true);
  await page.goto(`${APP}/#/`, { waitUntil: "domcontentloaded" });
  await ensureLoggedIn(page);
  await shot(page, "after-desktop-dark-inicio.png");

  await page.setViewportSize({ width: 390, height: 844 });
  await setTheme(page, "light");
  await setChristmas(page, true);
  await page.goto(`${APP}/#/`, { waitUntil: "domcontentloaded" });
  await ensureLoggedIn(page);
  await shot(page, "after-mobile-light-inicio-390.png");

  await page.setViewportSize({ width: 1366, height: 768 });
  await setChristmas(page, true);
  await page.goto(`${APP}/#/`, { waitUntil: "domcontentloaded" });
  await ensureLoggedIn(page);
  await goToAppearancePanel(page);
  const prefs = page.getByRole("heading", { name: "Preferencias" });
  const main = page.getByRole("main");
  await prefs.scrollIntoViewIfNeeded();
  await main.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(400);
  const preferenciasSection = prefs.locator("xpath=ancestor::section[1]");
  await preferenciasSection.screenshot({
    path: path.join(outDir, "after-desktop-light-apariencia-toggle.png"),
    type: "png",
  });
  console.log("after-desktop-light-apariencia-toggle.png");

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});