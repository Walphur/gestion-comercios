#!/usr/bin/env node
/**
 * Visual QA — mobile-first refine del wizard phone.ts (v3: croquis 5 vistas)
 * Output: docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine-v3/
 * NO commit / push / publish.
 */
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
  "mobile-refine-v3"
);
const phoneTs = path.join(root, "workers", "catalogo-movil", "src", "phone.ts");

const VIEWPORTS = [
  { name: "360x780", width: 360, height: 780 },
  { name: "390x844", width: 390, height: 844 },
  { name: "430x932", width: 430, height: 932 },
  { name: "768x1024", width: 768, height: 1024 },
];

const STEPS = [
  { id: 1, slug: "vehiculo" },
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

function extractPhonePage() {
  const src = fs.readFileSync(phoneTs, "utf8");
  const start = src.indexOf("export const PHONE_PAGE = `");
  if (start < 0) throw new Error("PHONE_PAGE no encontrado");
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

function writeHarness() {
  const phoneHtml = extractPhonePage();
  const styles = extractStyle(phoneHtml);
  const tallerJs = extractTallerScript(phoneHtml);
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>QA · Mobile refine peritaje v3</title>
<style>
${styles}
  textarea { width: 100%; min-width: 0; border: 1px solid var(--field-border,#d5deea); border-radius: 12px; padding: 10px 12px; font-size: 16px; background: var(--field-bg,#f8fafc); font: inherit; resize: vertical; color: inherit; }
  #app { display: block !important; }
  #login { display: none !important; }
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
      <div id="tallerDraftBanner" class="draft-banner hidden"></div>
      <div id="tallerIngresoBody"></div>
      <p id="tallerSaveErr" class="err"></p>
    </div>
    <div id="tallerWizardProgress" class="taller-wiz-progress" aria-label="Progreso del peritaje"></div>
    <div id="tallerWizardActions" class="taller-wiz-actions"></div>
  </section>
</main>
<nav class="tabbar" id="tabbar" aria-label="Navegación">
  <button type="button" class="on"><svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5"/><path d="M6 10v9h12v-9"/></svg><span>Inicio</span></button>
  <button type="button"><svg viewBox="0 0 24 24"><path d="M4 5h6v14H4zM14 5h6v8h-6zM14 15h6v4h-6z"/></svg><span>Tablero</span></button>
  <button type="button"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Ingreso</span></button>
  <button type="button"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>Ficha</span></button>
</nav>
<script>
${tallerJs}

function seedDemoDraft() {
  tallerDraft = emptyTallerDraft();
  tallerDraft.customer = { first_name: "Juan", last_name: "García", phone: "11 5555 1234", document: "30111222" };
  tallerDraft.vehicle = { plate: "AB123CD", brand: "Ford", model: "Focus", year: "2018", odometer_km: "84500" };
  tallerDraft.checklist.pct = { amortiguadores_del: 75, amortiguadores_tras: 50, discos_freno: 40, pastillas_freno: 25 };
  tallerDraft.checklist.bad = { pastillas_freno: true };
  tallerDraft.checklist.text = {
    resortes: "Revisar", ruleman_del: "OK", ruleman_tras: "OK", fuelle_direccion: "Revisar",
    aceite_motor: "oscuro", aceite_transmision: "negro", aceite_direccion: "claro",
    abs: "Testigo", llantas: "Mal", neumaticos: "Mal"
  };
  tallerDraft.checklist.components = { rotulas: true, bieletas: true };
  tallerDraft.checklist.toggles = { presion_aceite: true, check_engine: true, luces_ext: false };
  tallerDraft.checklist.motivo = "Ruido en frenos y testigo ABS.";
  tallerDraft.checklist.tires = {
    fl: { pct: 35, faults: ["bordes"] }, fr: { pct: 55, faults: ["centro"] },
    rl: { pct: 70, faults: [] }, rr: { pct: 65, faults: ["diagonal"] }
  };
  tallerDraft.checklist.body_marks = [
    { id: "qa1", view: "front", kind: "rayon", x: 0.42, y: 0.48 },
    { id: "qa2", view: "left", kind: "golpe", x: 0.55, y: 0.52, note: "Guardabarros" },
    { id: "qa3", view: "rear", kind: "abolladura", x: 0.5, y: 0.6 },
    { id: "qa4", view: "top", kind: "rotura", x: 0.5, y: 0.4, note: "Techo" }
  ];
  tallerDraft.checklist.inventory = {
    items: ["Documentación", "Gato"], missing: ["Extintor"], notes: "Sin antena."
  };
  tallerDraft.intake.work_type = "Frenos";
  tallerDraft.intake.fuel_level = "1/2";
  tallerDraft.intake.damages = "Rayón óptica.";
  tallerDraft.intake.interior = "Tapizado limpio.";
  tallerDraft.intake.known_customer = true;
  tallerDraft.intake.known_vehicle = true;
  tallerWizSession = true;
}

function showStep(step) {
  seedDemoDraft();
  tallerWizStep = Math.min(6, Math.max(1, Number(step) || 1));
  tallerDraft.step = tallerWizStep;
  renderTallerIngresoForm();
  if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
}

var params = new URLSearchParams(location.search);
showStep(params.get("step") || "1");
window.__qaShowStep = showStep;
window.addEventListener("resize", function () {
  if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
});
</script>
</body>
</html>`;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "phone-harness.html"), html, "utf8");
}

async function measure(page, atTop) {
  return page.evaluate((top) => {
    const actions = document.getElementById("tallerWizardActions");
    const tabbar = document.getElementById("tabbar");
    const progress = document.getElementById("tallerWizardProgress");
    const body = document.getElementById("tallerIngresoBody");
    const a = actions ? actions.getBoundingClientRect() : null;
    const t = tabbar ? tabbar.getBoundingClientRect() : null;
    const p = progress ? progress.getBoundingClientRect() : null;
    function firstVisible(el) {
      if (!el) return null;
      let n = el.firstElementChild;
      while (n) {
        const st = getComputedStyle(n);
        if (st.display !== "none" && st.visibility !== "hidden") return n;
        n = n.nextElementSibling;
      }
      return el.firstElementChild;
    }
    const first = firstVisible(body);
    const last = body ? body.lastElementChild : null;
    const firstR = first ? first.getBoundingClientRect() : null;
    const lastR = last ? last.getBoundingClientRect() : null;
    const overlapTab = !!(a && t && a.bottom > t.top + 2);
    const fieldCovered = !!(a && lastR && lastR.bottom > a.top + 4 && lastR.top < a.bottom);
    const progressCoversFirst = !!(
      top &&
      p &&
      firstR &&
      firstR.top < p.bottom - 2 &&
      firstR.bottom > p.top + 2
    );
    return {
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      actionsH: a ? Math.round(a.height) : 0,
      progressH: p ? Math.round(p.height) : 0,
      progressBottom: p ? Math.round(p.bottom) : null,
      firstTop: firstR ? Math.round(firstR.top) : null,
      tabStack: t ? Math.round(window.innerHeight - t.top) : 0,
      actionsBottom: a ? Math.round(a.bottom) : null,
      tabTop: t ? Math.round(t.top) : null,
      overlapTab,
      fieldCoveredAtEnd: !top && fieldCovered,
      progressCoversFirst,
      cssTab: getComputedStyle(document.documentElement).getPropertyValue("--taller-tabbar-stack").trim(),
      cssAct: getComputedStyle(document.documentElement).getPropertyValue("--taller-actions-h").trim(),
      cssProg: getComputedStyle(document.documentElement).getPropertyValue("--taller-progress-h").trim(),
    };
  }, atTop);
}

async function main() {
  writeHarness();
  const { server, base } = await startStaticServer(outDir);
  const findings = [];
  const browser = await chromium.launch({ headless: true });

  try {
    for (const scheme of ["light", "dark"]) {
      for (const vp of VIEWPORTS) {
        for (const step of STEPS) {
          const page = await browser.newPage();
          await page.emulateMedia({ colorScheme: scheme });
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(`${base}/phone-harness.html?step=${step.id}`, { waitUntil: "networkidle" });
          await page.waitForTimeout(200);
          await page.evaluate(() => {
            if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
          });
          await page.waitForTimeout(100);

          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(80);
          await page.evaluate(() => {
            if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
          });
          await page.waitForTimeout(60);

          const mTop = await measure(page, true);
          const name = `${scheme}-${vp.name}-step${step.id}-${step.slug}`;
          await page.screenshot({
            path: path.join(outDir, `${name}-top.png`),
            fullPage: false,
          });

          await page.evaluate(() => {
            window.scrollTo(0, document.documentElement.scrollHeight);
          });
          await page.waitForTimeout(100);
          await page.evaluate(() => {
            if (typeof layoutTallerWizardChrome === "function") layoutTallerWizardChrome();
          });
          await page.waitForTimeout(60);

          const mEnd = await measure(page, false);
          await page.screenshot({
            path: path.join(outDir, `${name}-end.png`),
            fullPage: false,
          });

          const merged = {
            file: name,
            step: step.slug,
            viewport: vp.name,
            scheme,
            overflowX: mTop.overflowX || mEnd.overflowX,
            actionsH: mEnd.actionsH,
            progressH: mTop.progressH,
            progressBottom: mTop.progressBottom,
            firstTop: mTop.firstTop,
            tabStack: mEnd.tabStack,
            actionsBottom: mEnd.actionsBottom,
            tabTop: mEnd.tabTop,
            overlapTab: mEnd.overlapTab,
            fieldCoveredAtEnd: mEnd.fieldCoveredAtEnd,
            progressCoversFirst: mTop.progressCoversFirst,
            cssTab: mEnd.cssTab,
            cssAct: mEnd.cssAct,
            cssProg: mTop.cssProg,
          };
          findings.push(merged);

          await page.close();
          const ok = !merged.overlapTab && !merged.overflowX && !merged.progressCoversFirst;
          console.log(
            `${ok ? "OK" : "!!"} ${name} progCover=${merged.progressCoversFirst} firstTop=${merged.firstTop} progBottom=${merged.progressBottom} overlap=${merged.overlapTab}`
          );
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  const bad = findings.filter(
    (f) => f.overlapTab || f.overflowX || f.fieldCoveredAtEnd || f.progressCoversFirst
  );
  const readme = `# Mobile refine v3 — peritaje taller (phone)

Capturas AFTER del wizard (croquis técnico 5 vistas: frente/superior/atrás/izq/der).

Baseline v2 (chrome refine): \`docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine-v2/\`


## Layout (3 zonas)

- **Top chrome**: header sticky + progress fijo medido (\`--taller-progress-h\`)
- **Contenido**: \`padding-top\` = progress; \`padding-bottom\` = acciones + tabbar
- **Bottom chrome**: acciones compactas (Atrás/Cancelar · Guardar · Siguiente/Finalizar) + tabbar

## Viewports

- 360×780, 390×844, 430×932 (phone)
- 768×1024 (tablet portrait)

Cada paso: \`-top.png\` / \`-end.png\` · light/dark.

## Resultado automático

- Casos medidos: ${findings.length}
- Problemas (overlap/overflow/cover/progress): **${bad.length}**
${bad.length ? bad.map((b) => `- ${b.file}: progCover=${b.progressCoversFirst} overlap=${b.overlapTab} overflow=${b.overflowX} coverEnd=${b.fieldCoveredAtEnd}`).join("\n") : "- Ninguno detectado por métricas."}

Before (referencia): \`docs/marketing/qa-visual/taller-peritaje-premium/mobile-refine/\`

Generado: ${new Date().toISOString()}
`;

  fs.writeFileSync(path.join(outDir, "README.md"), readme, "utf8");
  fs.writeFileSync(path.join(outDir, "findings.json"), JSON.stringify({ findings, bad }, null, 2), "utf8");
  console.log(`\nWrote ${outDir} (${findings.length} shot pairs, ${bad.length} issues)`);
  if (bad.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
