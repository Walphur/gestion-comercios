#!/usr/bin/env node
/**
 * Visual QA + screenshots for premium taller peritaje (phone.ts wizard + PC panels).
 * Output: docs/marketing/qa-visual/taller-peritaje-premium/
 *
 * Uso: node scripts/marketing/qa-taller-peritaje-premium.mjs
 * NO commit / push / publish.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "..");
const outDir = path.join(root, "docs", "marketing", "qa-visual", "taller-peritaje-premium");
const phoneTs = path.join(root, "workers", "catalogo-movil", "src", "phone.ts");
const pcDist = path.join(outDir, "_pc-qa-dist");

const VIEWPORTS = {
  mobile: { name: "390x844", width: 390, height: 844 },
  tabletP: { name: "768x1024", width: 768, height: 1024 },
  tabletL: { name: "1024x768", width: 1024, height: 768 },
  desktop: { name: "1366x768", width: 1366, height: 768 },
};

const STEP_META = [
  { id: 1, slug: "vehiculo", label: "Vehículo" },
  { id: 2, slug: "tren", label: "Tren" },
  { id: 3, slug: "fluidos", label: "Fluidos" },
  { id: 4, slug: "tablero", label: "Tablero" },
  { id: 5, slug: "general", label: "General/croquis" },
  { id: 6, slug: "resumen", label: "Resumen" },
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
function qty(n) { return String(n == null ? 0 : n); }
async function api() { return {}; }
function toast() {}
function setBusy() {}
var token = "qa";
var shopName = "Taller Demo";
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
<title>QA · Peritaje premium (phone.ts)</title>
<style>
${styles}
  textarea { width: 100%; min-width: 0; border: 1px solid #d5deea; border-radius: 12px; padding: 12px; font-size: 16px; background: #f8fafc; font: inherit; resize: vertical; }
  #app { display: block !important; }
  #login { display: none !important; }
  /* Keep tabbar visible to verify sticky actions clearance */
  main { padding-bottom: calc(84px + env(safe-area-inset-bottom) / 2); }
</style>
</head>
<body>
<header>
  <button type="button" class="menu" aria-label="Menú"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <h1 id="screenTitle">Nuevo ingreso</h1>
  <span class="mark" style="background:#1d4ed8;border-radius:10px"></span>
</header>
<main>
  <section id="app">
    <div id="tallerIngresoView">
      <div id="tallerWizardProgress" class="taller-wiz-progress" aria-label="Progreso del peritaje"></div>
      <div id="tallerDraftBanner" class="draft-banner hidden"></div>
      <div id="tallerIngresoBody"></div>
      <p id="tallerSaveErr" class="err"></p>
    </div>
    <div id="tallerWizardActions" class="taller-wiz-actions"></div>
  </section>
</main>
<nav class="tabbar" id="tabbar" aria-label="Navegación">
  <button type="button" class="on" data-go="home"><svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5"/><path d="M6 10v9h12v-9"/></svg><span>Inicio</span></button>
  <button type="button" data-go="taller-board"><svg viewBox="0 0 24 24"><path d="M4 5h6v14H4zM14 5h6v8h-6zM14 15h6v4h-6z"/></svg><span>Tablero</span></button>
  <button type="button" data-go="taller-ingreso"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Ingreso</span></button>
  <button type="button" data-go="taller-hist"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>Ficha</span></button>
</nav>
<script>
${tallerJs}

function seedDemoDraft() {
  tallerDraft = emptyTallerDraft();
  tallerDraft.customer = { first_name: "Juan", last_name: "García", phone: "11 5555 1234", document: "30111222" };
  tallerDraft.vehicle = { plate: "AB123CD", brand: "Ford", model: "Focus", year: "2018", odometer_km: "84500" };
  tallerDraft.checklist.pct = {
    amortiguadores_del: 75,
    amortiguadores_tras: 50,
    discos_freno: 40,
    pastillas_freno: 25
  };
  tallerDraft.checklist.bad = { pastillas_freno: true };
  tallerDraft.checklist.text = {
    resortes: "Revisar",
    ruleman_del: "OK",
    ruleman_tras: "OK",
    fuelle_direccion: "Revisar",
    aceite_motor: "oscuro",
    aceite_transmision: "negro",
    aceite_direccion: "claro",
    abs: "Testigo",
    llantas: "Mal",
    neumaticos: "Mal"
  };
  tallerDraft.checklist.components = { rotulas: true, bieletas: true, precaps: true };
  tallerDraft.checklist.toggles = { presion_aceite: true, check_engine: true, luces_ext: false };
  tallerDraft.checklist.motivo = "Ruido en frenos delanteros y testigo ABS.";
  tallerDraft.checklist.tires = {
    fl: { pct: 35, faults: ["bordes", "borde_ext"] },
    fr: { pct: 55, faults: ["centro"] },
    rl: { pct: 70, faults: [] },
    rr: { pct: 65, faults: ["diagonal"] },
    spare: { pct: 90, faults: [], present: true }
  };
  tallerDraft.checklist.body_marks = [
    { id: "qa1", view: "front", kind: "rayon", x: 0.42, y: 0.48 },
    { id: "qa2", view: "left", kind: "golpe", x: 0.55, y: 0.52, note: "Guardabarros" },
    { id: "qa3", view: "rear", kind: "abolladura", x: 0.5, y: 0.6 }
  ];
  tallerDraft.checklist.inventory = {
    items: ["Documentación", "Gato", "Espejos"],
    missing: ["Extintor", "Botiquín"],
    notes: "Sin antena original."
  };
  tallerDraft.intake.work_type = "Frenos";
  tallerDraft.intake.fuel_level = "1/2";
  tallerDraft.intake.damages = "Rayón en óptica derecha.";
  tallerDraft.intake.interior = "Tapizado limpio, olor a cigarrillo leve.";
  tallerDraft.intake.obs_tren = "Holgura leve en dirección.";
  tallerDraft.intake.obs_fluidos = "Refrigerante OK.";
  tallerDraft.intake.obs_tablero = "ABS intermitente.";
  tallerDraft.intake.obs_general = "Listo para presupuesto.";
  tallerDraft.intake.known_customer = true;
  tallerDraft.intake.known_vehicle = true;
  tallerWizSession = true;
}

function showStep(step) {
  seedDemoDraft();
  tallerWizStep = Math.min(6, Math.max(1, Number(step) || 1));
  tallerDraft.step = tallerWizStep;
  renderTallerIngresoForm();
  document.getElementById("screenTitle").textContent = "Nuevo ingreso";
}

var params = new URLSearchParams(location.search);
showStep(params.get("step") || "1");
window.__qaShowStep = showStep;
window.__qaSeed = seedDemoDraft;
</script>
</body>
</html>`;

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "phone-harness.html"), html, "utf8");
}

function buildPcHarness() {
  console.log("Building PC peritaje panels (vite)…");
  const configPath = path.join(__dirname, "vite.taller-peritaje-premium-qa.config.ts");
  const r = spawnSync(`npx vite build --config "${configPath}"`, {
    cwd: root,
    stdio: "inherit",
    shell: true,
  });
  if (r.status !== 0) throw new Error("vite build falló");
}

async function measurePage(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const overflowX = doc.scrollWidth > doc.clientWidth + 1;
    const actions = document.getElementById("tallerWizardActions");
    const tabbar = document.getElementById("tabbar");
    const progress = document.getElementById("tallerWizardProgress");
    let actionsCovered = false;
    let actionsInViewport = false;
    let actionsRect = null;
    let tabbarRect = null;
    if (actions && tabbar) {
      actionsRect = actions.getBoundingClientRect();
      tabbarRect = tabbar.getBoundingClientRect();
      actionsInViewport =
        actionsRect.top >= 0 &&
        actionsRect.bottom <= (window.innerHeight || doc.clientHeight) + 1 &&
        actionsRect.height > 0;
      // Overlap only if both visible and actions invade tabbar band
      actionsCovered = actionsInViewport && actionsRect.bottom > tabbarRect.top + 2;
    }
    const stepperBtns = Array.from(document.querySelectorAll("#tallerWizardProgress button"));
    const stepperHuge = stepperBtns.some((b) => {
      const r = b.getBoundingClientRect();
      return r.height > 52 || r.width > 90;
    });
    const progressHasClass = !!(progress && progress.classList.contains("taller-wiz-progress"));
    const croquis = document.querySelector(".body-map-card svg");
    const croquisOk = !croquis || (croquis.getBoundingClientRect().height > 40 && croquis.clientWidth > 40);
    return {
      overflowX,
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      actionsCovered,
      actionsInViewport,
      actionsBottom: actionsRect ? Math.round(actionsRect.bottom) : null,
      tabbarTop: tabbarRect ? Math.round(tabbarRect.top) : null,
      stepperHuge,
      stepperCount: stepperBtns.length,
      progressHasClass,
      croquisOk,
    };
  });
}

async function testMarkScroll(page) {
  // Only meaningful on step 5
  const svg = page.locator(".body-map-card svg").first();
  if ((await svg.count()) === 0) return { skipped: true };
  await svg.scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const before = await page.evaluate(() => window.scrollY || window.pageYOffset || 0);
  const box = await svg.boundingBox();
  if (!box) return { skipped: true, reason: "no bbox" };
  await page.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.45);
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => window.scrollY || window.pageYOffset || 0);
  return {
    skipped: false,
    before,
    after,
    jumpedToTop: after < 40 && before > 80,
    delta: after - before,
  };
}

async function capturePhone(browser, baseUrl, findings) {
  const targets = [
    { vp: VIEWPORTS.mobile, scheme: "light" },
    { vp: VIEWPORTS.tabletP, scheme: "light" },
    { vp: VIEWPORTS.tabletL, scheme: "light" },
    { vp: VIEWPORTS.mobile, scheme: "dark" },
  ];

  for (const { vp, scheme } of targets) {
    for (const step of STEP_META) {
      const page = await browser.newPage();
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width: vp.width, height: vp.height });
      // Force dark via CSS class if needed — phone page is light-first; for dark we only emulate prefers-color-scheme
      await page.goto(`${baseUrl}/phone-harness.html?step=${step.id}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(250);

      const measures = await measurePage(page);
      findings.push({
        kind: "phone",
        fileHint: `${scheme}-${vp.name}-step${step.id}`,
        step: step.slug,
        viewport: vp.name,
        scheme,
        ...measures,
      });

      let scrollTest = { skipped: true };
      if (step.id === 5 && scheme === "light" && vp.name === "390x844") {
        scrollTest = await testMarkScroll(page);
        findings.push({
          kind: "mark-scroll",
          viewport: vp.name,
          ...scrollTest,
        });
      }

      const suffix = scheme === "dark" ? `-dark` : "";
      const file = `phone-${vp.name}-step${step.id}-${step.slug}${suffix}.png`;
      await page.screenshot({ path: path.join(outDir, file), fullPage: false });
      console.log("  ✓", file, measures.overflowX ? "OVERFLOW" : "ok", measures.actionsCovered ? "COVERED" : "");
      await page.close();
    }
  }
}

async function capturePc(browser, baseUrl, findings) {
  for (const step of STEP_META) {
    const page = await browser.newPage();
    await page.setViewportSize(VIEWPORTS.desktop);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(`${baseUrl}/index.html?step=${step.id}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    findings.push({
      kind: "pc",
      step: step.slug,
      viewport: VIEWPORTS.desktop.name,
      overflowX,
    });
    const file = `pc-1366x768-step${step.id}-${step.slug}.png`;
    await page.screenshot({ path: path.join(outDir, file), fullPage: true });
    console.log("  ✓", file, overflowX ? "OVERFLOW" : "ok");
    await page.close();
  }

  // One dark desktop shot on general (croquis)
  const page = await browser.newPage();
  await page.setViewportSize(VIEWPORTS.desktop);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`${baseUrl}/index.html?step=5`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, "pc-1366x768-step5-general-dark.png"), fullPage: true });
  console.log("  ✓ pc-1366x768-step5-general-dark.png");
  await page.close();
}

function writeReadme(findings) {
  const pngs = fs.readdirSync(outDir).filter((f) => f.endsWith(".png")).sort();
  const fails = [];
  for (const f of findings) {
    if (f.overflowX) fails.push(`${f.kind} ${f.viewport || ""} ${f.step || f.fileHint || ""}: horizontal overflow`);
    if (f.actionsCovered) fails.push(`${f.kind} ${f.viewport} ${f.step}: acciones tapadas por tabbar (bottom=${f.actionsBottom}, tabTop=${f.tabbarTop})`);
    if (f.kind === "phone" && f.actionsInViewport === false) fails.push(`${f.kind} ${f.viewport} ${f.step}: acciones fuera del viewport`);
    if (f.stepperHuge) fails.push(`${f.kind} ${f.viewport} ${f.step}: stepper buttons too large`);
    if (f.kind === "phone" && f.progressHasClass === false) fails.push(`${f.kind} ${f.viewport} ${f.step}: falta clase taller-wiz-progress`);
    if (f.croquisOk === false) fails.push(`${f.kind} ${f.viewport} ${f.step}: croquis SVG too small / missing`);
    if (f.jumpedToTop) fails.push(`mark-scroll ${f.viewport}: tap jumped to top (before=${f.before}, after=${f.after})`);
  }

  const lines = [
    "# QA visual · Taller peritaje premium",
    "",
    `Generado: ${new Date().toISOString()}`,
    "",
    "Fuente: `workers/catalogo-movil/src/phone.ts` (wizard 6 pasos) + paneles PC (`WorkshopChecklistPanel`, `WorkshopBodyMapPanel`, `WorkshopTiresPanel`, `WorkshopInventoryPanel`) vía harness local.",
    "",
    "## Checklist",
    "",
    "| Criterio | Resultado |",
    "| --- | --- |",
    `| Sin overflow horizontal | ${findings.some((f) => f.overflowX) ? "FAIL" : "PASS"} |`,
    `| Stepper compacto (clase + tamaño) | ${findings.some((f) => f.stepperHuge || f.progressHasClass === false) ? "FAIL" : "PASS"} |`,
    `| Acciones fijas visibles sobre bottom nav | ${findings.some((f) => f.actionsCovered || f.actionsInViewport === false) ? "FAIL" : "PASS"} |`,
    `| Croquis visible (paso General) | ${findings.some((f) => f.croquisOk === false) ? "FAIL" : "PASS"} |`,
    `| Mark tap no salta al tope | ${findings.some((f) => f.jumpedToTop) ? "FAIL" : "PASS"} |`,
    "",
    "## Bugs corregidos en este QA",
    "",
    "- Phone: faltaba `class=\"taller-wiz-progress\"` en `#tallerWizardProgress` (CSS del stepper no aplicaba → pills genéricas).",
    "- Phone: `.taller-wiz-actions` de `sticky` a `fixed` sobre el tabbar; movido fuera de `#tallerIngresoView` (la animación `rise` con `transform` rompía el fixed al viewport).",
    "- Phone: `@keyframes rise` ahora solo anima `opacity`.",
    "- Phone: más `padding-bottom` en ingreso + `bottom: 78px` para clearance del tabbar.",
    "",
    "## Hallazgos",
    "",
  ];

  if (fails.length === 0) {
    lines.push("- Sin fallos automáticos detectados en overflow / stepper / tabbar / croquis / scroll-on-mark.");
    lines.push("- Footer fijo tapa campos al fondo del viewport (esperado: scrollean debajo; hay padding extra).");
    lines.push("- Phone “dark”: emulación `prefers-color-scheme` (app celular light-first).");
    lines.push("- PC dark: clase `.dark` en harness (paso General).");
  } else {
    for (const fail of fails) lines.push(`- FAIL: ${fail}`);
  }

  lines.push("", "## Capturas", "");
  for (const f of pngs) {
    const related = findings.find((x) => f.includes(x.step || "___never___") && f.includes((x.viewport || "").replace("x", "x")));
    let note = "ok";
    if (f.includes("dark")) note = "modo oscuro (emulado)";
    if (related?.overflowX) note = "FAIL overflow";
    if (related?.actionsCovered) note = "FAIL tabbar cover";
    lines.push(`- \`${f}\` — ${note}`);
  }

  lines.push(
    "",
    "## Notas",
    "",
    "- Phone harness sirve el CSS/JS del PHONE_PAGE con tabbar visible para validar clearance de `.taller-wiz-actions`.",
    "- PC harness es un shell React liviano (sin DB/auth) con los paneles reales del modal.",
    "- **Sin commit / push / publish** en este QA.",
    "",
  );

  fs.writeFileSync(path.join(outDir, "README.md"), lines.join("\n"), "utf8");
  return fails;
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  writePhoneHarness();
  buildPcHarness();

  const phoneSrv = await startStaticServer(outDir);
  const pcSrv = await startStaticServer(pcDist);
  const browser = await chromium.launch();
  const findings = [];

  try {
    console.log("Capturando phone wizard…");
    await capturePhone(browser, phoneSrv.base, findings);
    console.log("Capturando PC panels…");
    await capturePc(browser, pcSrv.base, findings);
  } finally {
    await browser.close();
    phoneSrv.server.close();
    pcSrv.server.close();
  }

  const fails = writeReadme(findings);
  fs.writeFileSync(
    path.join(outDir, "findings.json"),
    JSON.stringify({ generated: new Date().toISOString(), findings, fails }, null, 2),
  );
  console.log("\nListo →", outDir);
  if (fails.length) {
    console.log("FALLAS:", fails.length);
    fails.forEach((f) => console.log(" -", f));
  } else {
    console.log("Sin fallas automáticas.");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
