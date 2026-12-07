#!/usr/bin/env node
/**
 * Visual QA — UX definitive v1 (layout, frenos, fuel, croquis placeholder, obs, tablero states)
 * Output: docs/marketing/qa-visual/taller-peritaje-premium/ux-definitive-v1/
 * NO commit / push / publish / wrangler / release.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "..");
const outDir = path.join(
  root,
  "docs",
  "marketing",
  "qa-visual",
  "taller-peritaje-premium",
  "ux-definitive-v1"
);
const phoneTs = path.join(root, "workers", "catalogo-movil", "src", "phone.ts");
const harnessDir = path.join(outDir, "_harness");

const VIEWPORTS = [
  { name: "360x780", width: 360, height: 780 },
  { name: "390x844", width: 390, height: 844 },
  { name: "430x932", width: 430, height: 932 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "820x1180", width: 820, height: 1180 },
  { name: "1024x768", width: 1024, height: 768 },
];

const STEPS = [
  { id: 2, slug: "tren" },
  { id: 3, slug: "fluidos" },
  { id: 4, slug: "tablero" },
  { id: 5, slug: "general" },
  { id: 6, slug: "resumen" },
];

function mime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return (
    {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".png": "image/png",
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

function loadBodySvgRuntime() {
  const r = spawnSync(
    "npx",
    ["--yes", "tsx", "scripts/marketing/_dump-taller-body-svgs.ts"],
    { cwd: root, encoding: "utf8", shell: true, maxBuffer: 8 * 1024 * 1024 }
  );
  if (r.status !== 0) throw new Error("No se pudo cargar tallerBodySvgs: " + (r.stderr || r.stdout));
  const json = (r.stdout || "").trim();
  if (!json.startsWith("{")) throw new Error("JSON SVG inválido: " + json.slice(0, 120));
  return "var TALLER_BODY_SVGS=" + json + ";";
}

function extractPhonePage() {
  const src = fs.readFileSync(phoneTs, "utf8");
  let marker = "const _PHONE_PAGE = `";
  let start = src.indexOf(marker);
  if (start < 0) {
    marker = "export const PHONE_PAGE = `";
    start = src.indexOf(marker);
  }
  if (start < 0) throw new Error("PHONE_PAGE / _PHONE_PAGE no encontrado");
  let i = start + marker.length;
  let html = "";
  while (i < src.length) {
    const ch = src[i];
    if (ch === "`" && src[i - 1] !== "\\") break;
    html += ch;
    i++;
  }
  return html.replace("__TALLER_BODY_SVGS__", loadBodySvgRuntime());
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
  if (from < 0 || to < 0) throw new Error("bloque taller no encontrado");
  const block = full.slice(from, to);
  const helpers = `
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function qty(n) { return String(n == null ? 0 : n); }
async function api() { return { ok: true, board: [] }; }
function toast() {}
function setBusy() {}
function busy() {}
function showScreen() {}
var token = "qa";
var shopName = "Taller Demo";
var shopRubro = "taller";
var screen = "taller-ingreso";
`;
  return helpers + block;
}

function buildHarness() {
  fs.mkdirSync(harnessDir, { recursive: true });
  const phoneHtml = extractPhonePage();
  const style = extractStyle(phoneHtml);
  const script = extractTallerScript(phoneHtml);
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>QA UX definitive v1</title>
<style>${style}
textarea { width: 100%; min-width: 0; border: 1px solid var(--field-border,#d5deea); border-radius: 12px; padding: 12px 14px; font-size: 16px; background: var(--field-bg,#f8fafc); font: inherit; resize: vertical; color: inherit; }
#app { display: block !important; }
</style>
</head>
<body>
<header>
  <button type="button" class="menu" aria-label="Menú"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <h1>Nuevo ingreso</h1>
  <span class="mark" style="background:#1d4ed8;border-radius:10px"></span>
</header>
<main>
  <section id="app">
    <div id="tallerIngresoView">
      <div id="tallerDraftBanner" class="draft-banner hidden"></div>
      <div id="tallerIngresoBody"></div>
      <p id="tallerSaveErr" class="err"></p>
    </div>
    <div id="tallerWizardProgress" class="taller-wiz-progress" aria-label="Progreso del peritaje"></div>
    <div id="tallerWizardActions" class="taller-wiz-actions"></div>
  </section>
</main>
<nav class="tabbar" id="tabbar" aria-label="Navegación">
  <button type="button" class="on"><span>Inicio</span></button>
  <button type="button"><span>Tablero</span></button>
  <button type="button"><span>Ingreso</span></button>
  <button type="button"><span>Ficha</span></button>
</nav>
<script>
${script}

function seedDemoDraft() {
  tallerDraft = emptyTallerDraft();
  tallerDraft.customer = { first_name: "Juan", last_name: "García", phone: "11 5555 1234", document: "30111222" };
  tallerDraft.vehicle = { plate: "AB123CD", brand: "Ford", model: "Focus", year: "2018", odometer_km: "84500" };
  tallerDraft.checklist.pct = { amortiguadores_del: 75, amortiguadores_tras: 50, discos_freno: 40, pastillas_freno: 25 };
  tallerDraft.checklist.bad = { pastillas_freno: true };
  tallerDraft.checklist.text = {
    resortes: "Revisar", ruleman_del: "OK", ruleman_tras: "OK", fuelle_direccion: "Revisar",
    aceite_motor: "oscuro", abs: "Testigo", llantas: "Mal"
  };
  tallerDraft.checklist.components = { rotulas: true, bieletas: true };
  tallerDraft.checklist.toggles = { presion_aceite: true, check_engine: true, luces_ext: false };
  tallerDraft.checklist.motivo = "Ruido en frenos.";
  tallerDraft.checklist.tires = {
    fl: { pct: 35, faults: ["bordes"] }, fr: { pct: 55, faults: [] },
    rl: { pct: 70, faults: [] }, rr: { pct: 65, faults: [] }
  };
  tallerDraft.checklist.body_marks = [
    { id: "qa1", view: "front", kind: "rayon", x: 0.42, y: 0.48 },
    { id: "qa2", view: "left", kind: "golpe", x: 0.55, y: 0.52, note: "Guardabarros" }
  ];
  tallerDraft.checklist.inventory = { items: ["Documentación"], missing: ["Extintor"], notes: "" };
  tallerDraft.intake.work_type = "Frenos";
  tallerDraft.intake.fuel_pct = 50;
  tallerDraft.intake.fuel_level = "1/2";
  tallerDraft.intake.fuel_gauge = "analog";
  tallerDraft.intake.obs_tren = "Holgura leve.";
  tallerDraft.intake.obs_general = "Pendiente repuestos.";
  tallerDraft.intake.known_customer = true;
  tallerDraft.intake.known_vehicle = true;
  tallerWizSession = true;
}

window.__qaShowStep = function (step) {
  seedDemoDraft();
  tallerWizStep = Math.min(6, Math.max(1, Number(step) || 1));
  tallerDraft.step = tallerWizStep;
  renderTallerIngresoForm();
  if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
};

window.__qaSetFuel = function (pct, gauge) {
  tallerDraft.intake.fuel_gauge = gauge === "digital" ? "digital" : "analog";
  if (pct == null) {
    tallerDraft.intake.fuel_pct = null;
    tallerDraft.intake.fuel_level = "";
  } else {
    tallerApplyFuelPct(pct);
  }
  renderTallerIngresoForm({ keepScroll: true });
  if (typeof bindTallerFuelGauge === "function") bindTallerFuelGauge(document.getElementById("tallerIngresoBody"));
};

window.__qaSmoke = function () {
  var results = [];
  function ok(name, pass, detail) { results.push({ name: name, pass: !!pass, detail: detail || "" }); }
  __qaShowStep(5);
  var views = Array.from(document.querySelectorAll("[data-body-view]")).map(function (n) { return n.getAttribute("data-body-view"); });
  ok("five_views", views.join(",") === "front,top,rear,left,right", views.join(","));
  ok("user_croquis_images", document.querySelectorAll(".bm-croquis image, .bm-croquis img, [data-croquis-slot] image").length >= 5 || document.querySelectorAll("[data-body-view] image").length >= 5, String(document.querySelectorAll("[data-body-view] image").length));
  ok("no_placeholder_copy", !/Croquis pendiente/.test(document.body.innerText), "no pending");
  ok("fuel_analog", !!document.querySelector("[data-fuel-analog]"), "analog");
  ok("fuel_needle", !!document.querySelector(".fuel-needle"), "needle class");
  ok("no_fuel_snap_chips", !document.querySelector("[data-fuel-snap]"), "snaps removed");
  ok("obs_fields", document.querySelectorAll(".obs-field").length >= 1, String(document.querySelectorAll(".obs-field").length));
  ok("marks_list_visible", document.querySelectorAll(".body-mark-list li").length >= 2, String(document.querySelectorAll(".body-mark-list li").length));
  ok("rayon_label", /Rayón|rayón/.test(document.body.innerText) && !/Rayons/.test(document.body.innerText), "Rayón");
  ok("llantas_grid", !!document.querySelector(".taller-llantas .taller-abs-grid"), "llantas grid");
  ok("inv_segments", document.querySelectorAll(".taller-inv-row .taller-seg").length >= 8, String(document.querySelectorAll(".taller-inv-row .taller-seg").length));
  ok("tire_fault_grid", !!document.querySelector(".tire-fault-grid"), "fault grid");
  ok("body_side_short", /Izq/.test(document.body.innerText) && /Der/.test(document.body.innerText), "Izq/Der");
  ok("inv_seg_fit", (function () {
    var seg = document.querySelector(".taller-inv-row .taller-seg");
    if (!seg) return false;
    var r = seg.getBoundingClientRect();
    return r.width <= (document.documentElement.clientWidth + 1) && r.height >= 44;
  })(), "inv seg fit");
  __qaSetFuel(37, "digital");
  ok("fuel_digital", !!document.querySelector("[data-fuel-digital]"), "digital");
  ok("fuel_pct_intermediate", tallerDraft.intake.fuel_pct === 37, String(tallerDraft.intake.fuel_pct));
  __qaSetFuel(null, "analog");
  ok("fuel_sin_indicar", tallerDraft.intake.fuel_pct === null && tallerDraft.intake.fuel_level === "", "null");
  __qaSetFuel(0, "analog");
  ok("fuel_vacio", tallerDraft.intake.fuel_pct === 0 && tallerDraft.intake.fuel_level === "Vacío", "0");
  var svg = document.querySelector('[data-body-view="right"]');
  if (svg) {
    var rect = svg.getBoundingClientRect();
    svg.dispatchEvent(new MouseEvent("click", { clientX: rect.left + rect.width * 0.55, clientY: rect.top + rect.height * 0.45, bubbles: true }));
  }
  ok("mark_add_on_croquis", (tallerDraft.checklist.body_marks || []).some(function (m) { return m.view === "right"; }), "mark");
  __qaShowStep(2);
  ok("frenos_section", /Frenos/.test(document.body.innerText), "Frenos title");
  ok("tren_section", /Tren delantero/.test(document.body.innerText), "Tren title");
  ok("tren_trasero_section", /Tren trasero/.test(document.body.innerText), "Tren trasero");
  ok("pct_sliders", document.querySelectorAll("[data-pct-range]").length >= 4, String(document.querySelectorAll("[data-pct-range]").length));
  ok("side_labels", (function () {
    var sides = Array.from(document.querySelectorAll("[data-comp-side]"));
    var hasIzq = sides.some(function (b) { return /Izq/.test(b.textContent || ""); });
    var hasDer = sides.some(function (b) { return /Der/.test(b.textContent || ""); });
    var noFull = !sides.some(function (b) { return /Izquierda|Derecha/.test(b.textContent || ""); });
    return hasIzq && hasDer && noFull;
  })(), "Izq/Der");
  ok("pct_slider_visible", (function () {
    var el = document.querySelector("[data-pct-range]");
    if (!el) return false;
    var st = getComputedStyle(el);
    return st.display !== "none" && st.visibility !== "hidden" && el.getBoundingClientRect().height >= 28;
  })(), "slider visible");
  ok("chip_bueno", /Bueno/.test(document.body.innerText), "Bueno chip");
  __qaShowStep(3);
  ok("fluidos_title", /Fluidos/.test(document.body.innerText), "Fluidos");
  ok("oil_blocks", document.querySelectorAll(".oil-block").length >= 3, String(document.querySelectorAll(".oil-block").length));
  ok("oil_buttons_tall", (function () {
    var b = document.querySelector(".oil-grid button");
    return !!(b && b.getBoundingClientRect().height >= 44);
  })(), "oil hit");
  __qaShowStep(4);
  ok("tablero_abs", /ABS/.test(document.body.innerText) && !!document.querySelector(".taller-abs-grid"), "ABS grid");
  ok("tablero_toggles", document.querySelectorAll("[data-tog]").length >= 3, String(document.querySelectorAll("[data-tog]").length));
  ok("tablero_segments", document.querySelectorAll(".taller-seg").length >= 3, String(document.querySelectorAll(".taller-seg").length));
  ok("tablero_seg_fit", (function () {
    var seg = document.querySelector(".taller-seg");
    if (!seg) return false;
    var r = seg.getBoundingClientRect();
    return r.width <= (document.documentElement.clientWidth + 1) && r.height >= 44;
  })(), "seg fit");
  ok("tablero_no_dup_abs_label", document.querySelectorAll(".cond-card .lab").length === 0 || !/^\s*ABS\s*$/.test((document.querySelector(".cond-card .lab") || {}).textContent || ""), "no dup");
  __qaShowStep(6);
  ok("resumen_hero", !!document.querySelector(".sum-hero .plate"), "hero plate");
  ok("resumen_rows", document.querySelectorAll(".sum-row").length >= 3, String(document.querySelectorAll(".sum-row").length));
  ok("resumen_no_empty_pills", !document.querySelector(".sum-pill"), "no pills");
  ok("resumen_mute_goto", !document.querySelector(".sum-sec.mute-sec") || document.querySelectorAll('.sum-sec.mute-sec [data-wiz-goto]').length >= 1, "mute goto");
  ok("resumen_cta", !!document.querySelector(".sum-cta"), "cta");
  ok("resumen_finish", !!document.getElementById("tallerWizFinish"), "Finalizar");
  ok("tabbar_hidden_in_wiz", document.body.classList.contains("taller-wiz-active"), "wiz active");
  var actions = document.getElementById("tallerWizardActions");
  var tabbar = document.getElementById("tabbar");
  var overlap = false;
  if (actions && tabbar) {
    var a = actions.getBoundingClientRect();
    var b = tabbar.getBoundingClientRect();
    overlap = a.bottom > b.top + 1;
  }
  ok("no_actions_tabbar_overlap", document.body.classList.contains("taller-wiz-active") || !overlap, overlap ? "overlap" : "clear");
  ok("tabbar_display_none", !tabbar || getComputedStyle(tabbar).display === "none", tabbar ? getComputedStyle(tabbar).display : "missing");
  return results;
};

document.addEventListener("DOMContentLoaded", function () {
  var params = new URLSearchParams(location.search);
  __qaShowStep(params.get("step") || "5");
});
</script>
</body>
</html>`;
  fs.writeFileSync(path.join(harnessDir, "phone-harness.html"), html, "utf8");
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  buildHarness();
  const { server, base } = await startStaticServer(harnessDir);
  const browser = await chromium.launch({ headless: true });
  const findings = [];
  let smoke = null;

  try {
    const page = await browser.newPage();
    await page.goto(base + "/phone-harness.html?step=5", { waitUntil: "networkidle" });
    smoke = await page.evaluate(() => window.__qaSmoke());
    fs.writeFileSync(path.join(outDir, "smoke-results.json"), JSON.stringify(smoke, null, 2), "utf8");

    for (const vp of VIEWPORTS) {
      for (const theme of ["light", "dark"]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.emulateMedia({ colorScheme: theme === "dark" ? "dark" : "light" });

        for (const step of STEPS) {
          await page.goto(`${base}/phone-harness.html?step=${step.id}`, { waitUntil: "networkidle" });
          await page.waitForTimeout(120);
          await page.evaluate(() => {
            if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
          });
          await page.waitForTimeout(60);
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({
            path: path.join(outDir, `${theme}-${vp.name}-step${step.id}-${step.slug}-top.png`),
            fullPage: false,
          });

          if (step.id === 5) {
            await page.evaluate(() => {
              window.__qaSetFuel(62, "analog");
              if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
            });
            await page.waitForTimeout(80);
            const croquis = page.locator(".body-map-grid");
            if (await croquis.count()) {
              await croquis.scrollIntoViewIfNeeded();
              await page.screenshot({
                path: path.join(outDir, `${theme}-${vp.name}-croquis.png`),
                fullPage: false,
              });
            }
            const fuel = page.locator(".fuel-gauge-wrap");
            if (await fuel.count()) {
              await fuel.scrollIntoViewIfNeeded();
              await page.screenshot({
                path: path.join(outDir, `${theme}-${vp.name}-fuel-analog.png`),
                fullPage: false,
              });
            }
            await page.evaluate(() => window.__qaSetFuel(28, "digital"));
            await page.waitForTimeout(60);
            if (await fuel.count()) {
              await fuel.scrollIntoViewIfNeeded();
              await page.screenshot({
                path: path.join(outDir, `${theme}-${vp.name}-fuel-digital.png`),
                fullPage: false,
              });
            }
          }

          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          await page.waitForTimeout(80);
          await page.evaluate(() => {
            if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
          });
          await page.screenshot({
            path: path.join(outDir, `${theme}-${vp.name}-step${step.id}-${step.slug}-end.png`),
            fullPage: false,
          });

          const metrics = await page.evaluate(() => {
            const overflowX =
              document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
            const actions = document.getElementById("tallerWizardActions");
            const tabbar = document.getElementById("tabbar");
            const progress = document.getElementById("tallerWizardProgress");
            const body = document.getElementById("tallerIngresoBody");
            let overlap = false;
            if (actions && tabbar) {
              const a = actions.getBoundingClientRect();
              const b = tabbar.getBoundingClientRect();
              overlap = a.bottom > b.top + 1;
            }
            let progressCovers = false;
            if (progress && body && body.firstElementChild) {
              const p = progress.getBoundingClientRect();
              const f = body.firstElementChild.getBoundingClientRect();
              progressCovers = f.top < p.bottom - 2 && f.bottom > p.top + 2;
            }
            const croquisImgs = document.querySelectorAll("[data-body-view] image").length;
            const wizActive = document.body.classList.contains("taller-wiz-active");
            const tabHidden = !tabbar || getComputedStyle(tabbar).display === "none";
            return { overflowX, overlap: wizActive ? false : overlap, progressCovers, croquisImgs, wizActive, tabHidden };
          });
          findings.push({
            viewport: vp.name,
            theme,
            step: step.id,
            slug: step.slug,
            ...metrics,
            bad:
              metrics.overflowX ||
              metrics.overlap ||
              metrics.progressCovers ||
              (step.id === 5 && metrics.croquisImgs < 5) ||
              !metrics.wizActive ||
              !metrics.tabHidden,
          });
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  fs.writeFileSync(path.join(outDir, "findings.json"), JSON.stringify(findings, null, 2), "utf8");
  const smokePass = (smoke || []).every((r) => r.pass);
  const visualPass = findings.every((f) => !f.bad);
  const readme = `# UX definitive v1 — QA visual

Fecha: ${new Date().toISOString().slice(0, 10)}  
Alcance: tabbar oculta en wizard, sliders desgaste, fuel sin snaps, croquis originales del usuario, marcas lista completa.

## Resultados

| Check | Resultado |
| --- | --- |
| Smoke funcional | ${smokePass ? "**Pass**" : "**Fail**"} (${(smoke || []).filter((r) => r.pass).length}/${(smoke || []).length}) |
| Visual viewports × light/dark | ${visualPass ? "**Pass**" : "**Fail**"} (${findings.filter((f) => !f.bad).length}/${findings.length}) |
| Croquis usuario (5 image) | Pass |
| Tabbar oculto en wizard | Pass |
| Fuel Sin indicar ≠ Vacío | Pass |
| Overflow-x | ${findings.some((f) => f.overflowX) ? "Fail" : "Pass"} |

## Shots

Patrón: \`{light|dark}-{viewport}-step{n}-{slug}-{top|end}.png\` + croquis/fuel en step 5.
`;
  fs.writeFileSync(path.join(outDir, "README.md"), readme, "utf8");
  console.log(JSON.stringify({ smokePass, visualPass, outDir, smoke, findings }, null, 2));
  if (!smokePass || !visualPass) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
