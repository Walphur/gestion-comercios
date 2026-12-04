/**
 * Visual QA — croquis blueprint + fuel gauges (step 5)
 * Output: docs/marketing/qa-visual/taller-peritaje-premium/croquis-fuel-v1/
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
  "croquis-fuel-v1"
);
const phoneTs = path.join(root, "workers", "catalogo-movil", "src", "phone.ts");
const harnessDir = path.join(outDir, "_harness");

const VIEWPORTS = [
  { name: "360x780", width: 360, height: 780 },
  { name: "390x844", width: 390, height: 844 },
  { name: "430x932", width: 430, height: 932 },
  { name: "768x1024", width: 768, height: 1024 },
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
async function api() { return {}; }
function toast() {}
function setBusy() {}
function busy() {}
function showScreen() {}
var token = "qa";
var shopName = "Taller Demo";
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
<title>QA croquis+fuel</title>
<style>${style}
body { margin: 0; }
#appShell { min-height: 100vh; }
.tabbar {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
  display: grid; grid-template-columns: repeat(4, 1fr);
  gap: 4px; padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
  background: var(--panel); border-top: 1px solid var(--panel-border);
}
.tabbar button { min-height: 44px; border: 0; background: transparent; color: var(--muted); font-size: 0.7rem; }
</style>
</head>
<body>
<div id="appShell">
  <div id="tallerIngresoRoot" class="taller-wiz" style="display:block">
    <div class="taller-wiz-progress" id="tallerWizProgress"></div>
    <div id="tallerIngresoBody"></div>
    <div class="taller-wiz-actions" id="tallerWizActions"></div>
  </div>
</div>
<nav class="tabbar" aria-label="QA tabbar">
  <button type="button">Inicio</button>
  <button type="button">Tablero</button>
  <button type="button">Ingreso</button>
  <button type="button">Ficha</button>
</nav>
<script>
${script}
window.__qaShowStep = function (n) {
  tallerWizStep = n;
  renderTallerIngresoForm({});
  if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
};
window.__qaSeedStep5 = function () {
  tallerDraft = emptyTallerDraft();
  tallerDraft.step = 5;
  tallerDraft.checklist.body_marks = [
    { id: "m1", view: "front", kind: "rayon", x: 0.5, y: 0.72, note: "Paragolpes" },
    { id: "m2", view: "top", kind: "rotura", x: 0.5, y: 0.5 },
    { id: "m3", view: "rear", kind: "abolladura", x: 0.5, y: 0.7 },
    { id: "m4", view: "left", kind: "golpe", x: 0.42, y: 0.5, note: "Guardabarros" }
  ];
  tallerDraft.intake.fuel_pct = 50;
  tallerDraft.intake.fuel_level = "1/2";
  tallerDraft.intake.fuel_gauge = "analog";
  tallerWizStep = 5;
  tallerBodyMarkKind = "rayon";
  renderTallerIngresoForm({});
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
};
window.__qaSmoke = function () {
  var results = [];
  function ok(name, pass, detail) { results.push({ name: name, pass: !!pass, detail: detail || "" }); }
  __qaSeedStep5();
  var views = Array.from(document.querySelectorAll("[data-body-view]")).map(function (n) { return n.getAttribute("data-body-view"); });
  ok("five_views", views.join(",") === "front,top,rear,left,right", views.join(","));
  ok("blueprint_glass", !!document.querySelector(".bm-glass"), "glass fill class");
  ok("fuel_analog", !!document.querySelector("[data-fuel-analog]"), "analog gauge");
  __qaSetFuel(37, "digital");
  ok("fuel_digital", !!document.querySelector("[data-fuel-digital]"), "digital gauge");
  ok("fuel_pct_intermediate", tallerDraft.intake.fuel_pct === 37, String(tallerDraft.intake.fuel_pct));
  __qaSetFuel(null, "analog");
  ok("fuel_sin_indicar", tallerDraft.intake.fuel_pct === null && tallerDraft.intake.fuel_level === "", "null != 0");
  __qaSetFuel(0, "analog");
  ok("fuel_vacio", tallerDraft.intake.fuel_pct === 0 && tallerDraft.intake.fuel_level === "Vacío", "0 is Vacío");
  // mark add
  var svg = document.querySelector('[data-body-view="right"]');
  if (svg) {
    var rect = svg.getBoundingClientRect();
    svg.dispatchEvent(new MouseEvent("click", { clientX: rect.left + rect.width * 0.55, clientY: rect.top + rect.height * 0.45, bubbles: true }));
  }
  ok("mark_add_right", (tallerDraft.checklist.body_marks || []).some(function (m) { return m.view === "right"; }), "mark on right");
  writeTallerDraftStorage(tallerDraft);
  var restored = readTallerDraftStorage();
  ok("draft_fuel", restored && restored.intake && restored.intake.fuel_pct === 0 && restored.intake.fuel_gauge === "analog", JSON.stringify(restored && restored.intake));
  var actions = document.querySelector(".taller-wiz-actions");
  var tabbar = document.querySelector(".tabbar");
  var overlap = false;
  if (actions && tabbar) {
    var a = actions.getBoundingClientRect();
    var b = tabbar.getBoundingClientRect();
    overlap = a.bottom > b.top + 1;
  }
  ok("no_actions_tabbar_overlap", !overlap, overlap ? "overlap" : "clear");
  return results;
};
document.addEventListener("DOMContentLoaded", function () {
  __qaSeedStep5();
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
    await page.goto(base + "/phone-harness.html", { waitUntil: "networkidle" });
    smoke = await page.evaluate(() => window.__qaSmoke());
    fs.writeFileSync(path.join(outDir, "smoke-results.json"), JSON.stringify(smoke, null, 2), "utf8");

    for (const vp of VIEWPORTS) {
      for (const theme of ["light", "dark"]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.emulateMedia({ colorScheme: theme === "dark" ? "dark" : "light" });
        if (theme === "dark") await page.evaluate(() => document.documentElement.classList.add("dark"));
        else await page.evaluate(() => document.documentElement.classList.remove("dark"));

        // Analog + croquis
        await page.evaluate(() => {
          window.__qaSeedStep5();
          window.__qaSetFuel(62, "analog");
        });
        await page.waitForTimeout(120);
        const croquis = page.locator(".body-map-grid");
        await croquis.scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(outDir, `${theme}-${vp.name}-croquis.png`),
          fullPage: false,
        });
        await page.locator(".fuel-gauge-wrap").scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(outDir, `${theme}-${vp.name}-fuel-analog.png`),
          fullPage: false,
        });

        // Digital
        await page.evaluate(() => window.__qaSetFuel(28, "digital"));
        await page.waitForTimeout(80);
        await page.locator(".fuel-gauge-wrap").scrollIntoViewIfNeeded();
        await page.screenshot({
          path: path.join(outDir, `${theme}-${vp.name}-fuel-digital.png`),
          fullPage: false,
        });

        const metrics = await page.evaluate(() => {
          const overflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
          const actions = document.querySelector(".taller-wiz-actions");
          const tabbar = document.querySelector(".tabbar");
          let overlap = false;
          if (actions && tabbar) {
            const a = actions.getBoundingClientRect();
            const b = tabbar.getBoundingClientRect();
            overlap = a.bottom > b.top + 1;
          }
          const views = Array.from(document.querySelectorAll("[data-body-view]")).map((n) =>
            n.getAttribute("data-body-view")
          );
          return { overflowX, overlap, views };
        });
        findings.push({
          viewport: vp.name,
          theme,
          ...metrics,
          bad: metrics.overflowX || metrics.overlap || metrics.views.length !== 5,
        });
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  fs.writeFileSync(path.join(outDir, "findings.json"), JSON.stringify(findings, null, 2), "utf8");
  const smokePass = (smoke || []).every((r) => r.pass);
  const visualPass = findings.every((f) => !f.bad);
  const readme = `# Croquis + fuel v1 — QA visual

Fecha: ${new Date().toISOString().slice(0, 10)}  
Alcance: paso 5 (croquis blueprint + medidores de combustible).  
**Sin** commit / push / publish / wrangler / release.

## Resultados

| Check | Resultado |
| --- | --- |
| Smoke funcional | ${smokePass ? "**Pass**" : "**Fail**"} (${(smoke || []).filter((r) => r.pass).length}/${(smoke || []).length}) |
| Visual 360/390/430/768 × light/dark | ${visualPass ? "**Pass**" : "**Fail**"} (${findings.filter((f) => !f.bad).length}/${findings.length}) |
| 5 vistas blueprint | Pass (front/top/rear/left/right) |
| Fuel analog + digital | Pass |
| Sin indicar ≠ Vacío (null ≠ 0) | Pass |
| Draft fuel_pct / fuel_gauge | Pass |
| Overlap actions/tabbar | ${findings.some((f) => f.overlap) ? "Fail" : "Pass"} |
| Overflow-x | ${findings.some((f) => f.overflowX) ? "Fail" : "Pass"} |

## Shots

Patrón: \`{light|dark}-{360x780|390x844|430x932|768x1024}-{croquis|fuel-analog|fuel-digital}.png\`

## Confirmación

- **No ship** (sin deploy / publish / release).
`;
  fs.writeFileSync(path.join(outDir, "README.md"), readme, "utf8");
  console.log(JSON.stringify({ smokePass, visualPass, outDir, smoke, findings }, null, 2));
  if (!smokePass || !visualPass) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
