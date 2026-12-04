#!/usr/bin/env node
/**
 * Capturas QA reales del peritaje / checklist taller (app celular phone.ts + PC WorkshopChecklistPanel).
 * Salida: docs/marketing/qa-visual/taller-tablet/*.png
 *
 * Uso: node scripts/marketing/qa-taller-tablet-capturas.mjs
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "..");
const outDir = path.join(root, "docs", "marketing", "qa-visual", "taller-tablet");
const phoneTs = path.join(root, "workers", "catalogo-movil", "src", "phone.ts");
const pcDist = path.join(outDir, "_pc-qa-dist");

const TABLET_VIEWPORTS = [
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1024x768", width: 1024, height: 768 },
];

function mime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return (
    {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".png": "image/png",
      ".svg": "image/svg+xml",
      ".woff2": "font/woff2",
    }[ext] || "application/octet-stream"
  );
}

function startStaticServer(dir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        let urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
        if (urlPath === "/") urlPath = "/phone-harness.html";
        const filePath = path.normalize(path.join(dir, urlPath.replace(/^\//, "")));
        if (!filePath.startsWith(dir)) {
          res.writeHead(403).end("Forbidden");
          return;
        }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          res.writeHead(404).end("Not found");
          return;
        }
        res.writeHead(200, { "Content-Type": mime(filePath) });
        res.end(fs.readFileSync(filePath));
      } catch (e) {
        res.writeHead(500).end(String(e));
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      resolve({ server, port, base: `http://127.0.0.1:${port}` });
    });
    server.on("error", reject);
  });
}

function extractPhonePage() {
  const src = fs.readFileSync(phoneTs, "utf8");
  const start = src.indexOf("export const PHONE_PAGE = `");
  if (start < 0) throw new Error("PHONE_PAGE no encontrado en phone.ts");
  let i = start + "export const PHONE_PAGE = `".length;
  let html = "";
  while (i < src.length) {
    const ch = src[i];
    if (ch === "`" && src[i - 1] !== "\\") break;
    html += ch;
    i++;
  }
  return html;
}

function extractStyle(phoneHtml) {
  const m = phoneHtml.match(/<style>([\s\S]*?)<\/style>/);
  if (!m) throw new Error("styles no encontrados");
  return m[1];
}

function extractTallerScript(phoneHtml) {
  const scriptMatch = phoneHtml.match(/<script>([\s\S]*?)<\/script>/);
  if (!scriptMatch) throw new Error("script no encontrado");
  const full = scriptMatch[1];
  const from = full.indexOf("var TALLER_STATUS");
  const to = full.indexOf("async function loadTallerBoard()");
  if (from < 0 || to < 0) throw new Error("bloque taller no encontrado en phone script");
  const block = full.slice(from, to);
  const helpers = `
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
`;
  return helpers + block;
}

function writePhoneHarness() {
  const phoneHtml = extractPhonePage();
  const styles = extractStyle(phoneHtml);
  const tallerJs = extractTallerScript(phoneHtml);

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>QA · App taller (phone.ts)</title>
<style>
${styles}
  textarea { width: 100%; min-width: 0; border: 1px solid #d5deea; border-radius: 12px; padding: 12px; font-size: 16px; background: #f8fafc; font: inherit; resize: vertical; }
  #app { display: block !important; }
  #login { display: none !important; }
  .qa-hide-tabbar { display: none !important; }
</style>
</head>
<body>
<header>
  <button type="button" class="menu" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <h1 id="screenTitle">Taller</h1>
  <span class="mark" style="background:#1d4ed8;border-radius:10px"></span>
</header>
<div id="backdrop" class="backdrop hidden"></div>
<nav id="drawer" class="drawer hidden">
  <p class="drawer-shop">Taller Demo · WalQo</p>
  <div class="sec">TALLER</div>
  <button type="button" class="on" data-view="historial"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>Historial</button>
  <button type="button" data-view="tablero"><svg viewBox="0 0 24 24"><path d="M4 5h6v14H4zM14 5h6v8h-6zM14 15h6v4h-6z"/></svg>Tablero</button>
  <button type="button" data-view="ingreso"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Nuevo ingreso</button>
</nav>
<main class="notabs">
  <section id="app">
    <div id="homeView" class="hidden">
      <div id="tallerEntry" class="taller-actions">
        <button type="button" class="primary">+ Nuevo ingreso / peritaje</button>
        <div class="row">
          <button type="button" class="ghost">Tablero</button>
          <button type="button" class="ghost">Historial</button>
        </div>
      </div>
    </div>
    <div id="tallerHistView" class="hidden">
      <div class="search">
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
        <input id="tallerPlateQ" value="AB123CD" />
      </div>
      <button type="button" class="primary" style="margin-top:10px">Buscar</button>
      <div id="tallerHistBody" style="margin-top:14px"></div>
    </div>
    <div id="tallerBoardView" class="hidden">
      <p class="note">Autos en el taller. Los ingresos nuevos aparecen acá cuando la compu está abierta.</p>
      <div id="tallerBoardBody"></div>
    </div>
    <div id="tallerIngresoView" class="hidden">
      <div id="tallerIngresoBody"></div>
      <button type="button" class="primary" style="margin-top:16px">Guardar ficha</button>
    </div>
  </section>
</main>
<script>
${tallerJs}

function sampleHistorialHtml() {
  return '<div class="taller-card"><div class="plate">AB123CD</div>'
    + '<div class="meta">Ford Focus</div>'
    + '<div class="meta">García, Juan</div></div>'
    + '<strong>Reparaciones</strong>'
    + '<div class="taller-card"><div class="plate">OT-2024-0182</div>'
    + '<div class="meta">Cambio de pastillas · En curso</div>'
    + '<div class="meta">2026-11-28T10:15</div></div>'
    + '<strong style="display:block;margin-top:12px">Peritajes</strong>'
    + '<div class="taller-card"><div class="plate">PER-0041</div>'
    + '<div class="meta">Ruido en frenos delanteros</div>'
    + '<div class="meta">2026-11-28T09:40 · 84500 km · OT</div>'
    + '<div class="meta">Pastillas 25% · Discos 40% · Aceite oscuro</div></div>';
}

function sampleBoardHtml() {
  return '<div class="taller-card"><div class="plate">AB123CD <span class="badge-soft badge-warn">En curso</span></div>'
    + '<div class="meta">Ford Focus</div>'
    + '<div class="meta">García, Juan · OT-2024-0182</div>'
    + '<div class="meta">Frenos delanteros</div></div>'
    + '<div class="taller-card"><div class="plate">AC987FG <span class="badge-soft">Esperando PC</span></div>'
    + '<div class="meta">VW Gol</div>'
    + '<div class="meta">López, María · PER-0042</div>'
    + '<div class="meta">Service 10.000 km</div></div>';
}

function applyIngresoDemo() {
  renderTallerIngresoForm();
  var set = function (id, v) { var el = $(id); if (el) el.value = v; };
  set("tiFirst", "Juan");
  set("tiLast", "García");
  set("tiPhone", "11 5555 1234");
  set("tiPlate", "AB123CD");
  set("tiBrand", "Ford");
  set("tiModel", "Focus");
  set("tiKm", "84500");
  set("tiAmortDel", "75");
  set("tiAmortTras", "50");
  set("tiDiscos", "40");
  set("tiPastillas", "25");
  $("tiAmortDel") && $("tiAmortDel").dispatchEvent(new Event("input"));
  $("tiAmortTras") && $("tiAmortTras").dispatchEvent(new Event("input"));
  $("tiDiscos") && $("tiDiscos").dispatchEvent(new Event("input"));
  $("tiPastillas") && $("tiPastillas").dispatchEvent(new Event("input"));
  if ($("tiPastillasBad")) $("tiPastillasBad").checked = true;
  var box = $("tallerIngresoBody");
  if (box) {
    var oilBtn = box.querySelector('[data-oil-set="tiAceiteMot"][data-v="oscuro"]');
    if (oilBtn) oilBtn.click();
    var oilBtn2 = box.querySelector('[data-oil-set="tiAceiteTra"][data-v="negro"]');
    if (oilBtn2) oilBtn2.click();
    var chip = box.querySelector('[data-chip-set="tiResortes"][data-v="Revisar"]');
    if (chip) chip.click();
    var comp = box.querySelector('[data-comp="rotulas"]');
    if (comp) { comp.checked = true; comp.closest("[data-comp-btn]").classList.add("on"); }
    if ($("tiPresion")) $("tiPresion").checked = true;
    if ($("tiCheck")) $("tiCheck").checked = true;
    set("tiMotivo", "Ruido en frenos y testigo ABS.");
  }
}

function showView(name) {
  var titles = { home: "Inicio", historial: "Historial", tablero: "Tablero", ingreso: "Nuevo ingreso", drawer: "Menú taller" };
  $("screenTitle").textContent = titles[name] || "Taller";
  $("homeView").classList.toggle("hidden", name !== "home");
  $("tallerHistView").classList.toggle("hidden", name !== "historial");
  $("tallerBoardView").classList.toggle("hidden", name !== "tablero");
  $("tallerIngresoView").classList.toggle("hidden", name !== "ingreso");
  $("drawer").classList.toggle("hidden", name !== "drawer");
  $("backdrop").classList.toggle("hidden", name !== "drawer");
  if (name === "historial" && $("tallerHistBody")) $("tallerHistBody").innerHTML = sampleHistorialHtml();
  if (name === "tablero" && $("tallerBoardBody")) $("tallerBoardBody").innerHTML = sampleBoardHtml();
  if (name === "ingreso") applyIngresoDemo();
}

var params = new URLSearchParams(location.search);
showView(params.get("view") || "ingreso");
</script>
</body>
</html>`;

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "phone-harness.html"), html, "utf8");
}

function buildPcHarness() {
  console.log("Building PC WorkshopChecklistPanel (vite)…");
  const configPath = path.join(__dirname, "vite.taller-pc-qa.config.ts");
  const r = spawnSync(`npx vite build --config "${configPath}"`, {
    cwd: root,
    stdio: "inherit",
    shell: true,
  });
  if (r.status !== 0) throw new Error("vite build falló");
}

async function capturePhone(browser, baseUrl) {
  const shots = [
    { file: "tablet-inicio-taller-768x1024.png", view: "home", viewport: TABLET_VIEWPORTS[0] },
    { file: "tablet-historial-patente-768x1024.png", view: "historial", viewport: TABLET_VIEWPORTS[0] },
    { file: "tablet-tablero-autos-768x1024.png", view: "tablero", viewport: TABLET_VIEWPORTS[0] },
    { file: "tablet-menu-taller-768x1024.png", view: "drawer", viewport: TABLET_VIEWPORTS[0] },
    { file: "tablet-nuevo-ingreso-checklist-768x1024.png", view: "ingreso", viewport: TABLET_VIEWPORTS[0], fullPage: true },
    { file: "tablet-nuevo-ingreso-checklist-1024x768.png", view: "ingreso", viewport: TABLET_VIEWPORTS[1], fullPage: true },
  ];

  for (const shot of shots) {
    const page = await browser.newPage();
    await page.setViewportSize(shot.viewport);
    await page.goto(`${baseUrl}/phone-harness.html?view=${shot.view}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(200);
    if (shot.view === "ingreso") {
      await page.locator("#tiAmortDel").scrollIntoViewIfNeeded().catch(() => {});
      await page.screenshot({
        path: path.join(outDir, shot.file.replace(".png", "-tren-frenos.png")),
        fullPage: false,
      });
      await page.locator('[data-oil="tiAceiteMot"]').scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(outDir, shot.file.replace(".png", "-fluidos-aceite.png")),
        fullPage: false,
      });
      await page.locator("#tiPresion").scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(outDir, shot.file.replace(".png", "-toggles-chips.png")),
        fullPage: false,
      });
    }
    await page.screenshot({
      path: path.join(outDir, shot.file),
      fullPage: shot.fullPage ?? false,
    });
    await page.close();
    console.log("  ✓", shot.file);
  }
}

async function capturePc(browser, baseUrl) {
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(`${baseUrl}/index.html`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const file = path.join(outDir, "pc-checklist-peritaje-1366x768.png");
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
  console.log("  ✓ pc-checklist-peritaje-1366x768.png");
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  writePhoneHarness();
  buildPcHarness();

  const phoneSrv = await startStaticServer(outDir);
  const pcSrv = await startStaticServer(pcDist);

  const browser = await chromium.launch();

  try {
    console.log("Capturando app celular (phone.ts harness)…");
    await capturePhone(browser, phoneSrv.base);
    console.log("Capturando checklist PC…");
    await capturePc(browser, pcSrv.base);
  } finally {
    await browser.close();
    phoneSrv.server.close();
    pcSrv.server.close();
  }

  const manifest = {
    generated: new Date().toISOString(),
    source: {
      phone: "workers/catalogo-movil/src/phone.ts (styles + tallerPctField/tallerOilField/renderTallerIngresoForm)",
      pc: "src/components/WorkshopChecklistPanel.tsx via scripts/marketing/taller-pc-qa/",
    },
    files: fs.readdirSync(outDir).filter((f) => f.endsWith(".png")),
  };
  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log("\nListo →", outDir);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});