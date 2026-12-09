#!/usr/bin/env node
/**
 * Genera portadas verticales 1080×1920 (9:16) para Instagram Reels / Historias
 * usando los datos reales por rubro de PORTADA_MASTER.
 *
 * Respeta la zona segura central 4:5 (1080×1350) para que la grilla del perfil
 * de Instagram no corte el titular, la captura ni los beneficios.
 *
 * Uso:
 *   node scripts/mercadolibre/render-portadas-instagram.mjs
 *   node scripts/mercadolibre/render-portadas-instagram.mjs kiosco-almacen
 *
 * Salida:
 *   docs/growth/ig-portadas/<slug>-reel.png
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { LISTINGS } from "./listings.mjs";
import { PORTADA_MASTER } from "./portada-master-data.mjs";
import { resolveShot } from "./portada-master-html.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT_IG = path.join(ROOT, "docs", "growth", "ig-portadas");
const TMP = path.join(ROOT, "marketing", "mercadolibre", ".tmp-portada-ig");
const MARK = path.join(ROOT, "docs", "branding", "walqo-mark.png");
const WORD = path.join(ROOT, "docs", "branding", "walqo-wordmark-light.png");
const onlySlug = process.argv.slice(2).find((a) => !a.startsWith("-"));

function fileUrl(p) {
  return pathToFileURL(p).href;
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
}

function igCoverHtml(cfg) {
  const desktop = resolveShot(cfg.desktop);
  const tablet = resolveShot(cfg.tablet);
  const phone = cfg.phone ? resolveShot(cfg.phone) : null;
  const mark = fileUrl(MARK);
  const word = fileUrl(WORD);

  const chips = cfg.benefits
    .slice(0, 6)
    .map((b) => `<div class="chip"><span class="dot"></span><span>${esc(b.label)}</span></div>`)
    .join("");

  const modBadges = [];
  if (cfg.modalities.includes("desktop")) modBadges.push(`<span class="mod">PC · Con o sin internet</span>`);
  if (cfg.modalities.includes("web")) modBadges.push(`<span class="mod">Web · En la nube</span>`);

  const phoneHtml = phone
    ? `<div class="phone-wrap"><div class="phone-notch"></div><img src="${phone}" alt="" /></div>`
    : `<div class="tablet-wrap"><img src="${tablet}" alt="" /></div>`;

  return `<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,500;0,600;0,700;1,700;1,800&family=Sora:wght@600;700;800&display=swap" rel="stylesheet" />
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1080px; height: 1920px; overflow: hidden; }
body {
  font-family: "DM Sans", system-ui, sans-serif;
  color: #f8fafc;
  background:
    radial-gradient(ellipse 90% 45% at 50% 24%, rgba(14,165,233,0.34), transparent 62%),
    radial-gradient(ellipse 65% 35% at 15% 8%, rgba(37,99,235,0.36), transparent 55%),
    radial-gradient(ellipse 60% 35% at 88% 82%, rgba(56,189,248,0.20), transparent 58%),
    linear-gradient(168deg, #050a14 0%, #091529 48%, #060d1a 100%);
  position: relative;
}
body::before {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(128deg, transparent 36%, rgba(56,189,248,0.08) 50%, transparent 60%),
    linear-gradient(165deg, transparent 58%, rgba(37,99,235,0.12) 70%, transparent 80%);
}
.canvas {
  position: relative; z-index: 1;
  width: 1080px; height: 1920px;
  padding: 250px 56px 260px;
  display: flex; flex-direction: column; justify-content: space-between;
}
.top {
  display: flex; align-items: center; justify-content: space-between;
}
.brand { display: flex; align-items: center; gap: 14px; }
.brand img.mark { width: 54px; height: 54px; }
.brand img.word { height: 34px; width: auto; }
.pill {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 12px 22px; border-radius: 999px;
  background: linear-gradient(135deg, rgba(37,99,235,0.75), rgba(14,165,233,0.48));
  border: 1px solid rgba(125,211,252,0.5);
  font-family: "Sora", sans-serif; font-size: 22px; font-weight: 700;
  letter-spacing: 0.02em; color: #fff;
  box-shadow: 0 10px 28px rgba(14,165,233,0.25);
}
.hero { margin-top: 28px; }
h1 {
  font-family: "Sora", sans-serif;
  font-size: 74px; line-height: 1.04; font-weight: 800;
  letter-spacing: -0.03em; color: #fff;
}
h1 .hl {
  display: block; margin-top: 6px;
  background: linear-gradient(95deg, #38bdf8 0%, #7dd3fc 48%, #e0f2fe 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
}
.sub {
  margin-top: 18px;
  font-size: 27px; line-height: 1.32; font-weight: 500;
  color: rgba(226,232,240,0.88);
}
.stage {
  position: relative;
  margin-top: 34px;
  height: 560px;
  display: flex; align-items: center; justify-content: center;
}
.desktop-card {
  position: absolute; left: 0; top: 12px;
  width: 810px; height: 470px;
  border-radius: 26px; overflow: hidden;
  border: 2px solid rgba(148,163,184,0.34);
  background: #0f172a;
  box-shadow: 0 32px 70px rgba(0,0,0,0.58), 0 0 0 1px rgba(56,189,248,0.18);
}
.desktop-bar {
  height: 30px; padding: 0 16px;
  background: linear-gradient(180deg, #1e293b, #0f172a);
  display: flex; align-items: center; gap: 8px;
  border-bottom: 1px solid rgba(148,163,184,0.2);
}
.desktop-bar i { width: 10px; height: 10px; border-radius: 999px; display: block; background: rgba(148,163,184,0.45); }
.desktop-card img { width: 100%; height: calc(100% - 30px); object-fit: cover; object-position: top left; display: block; }

.phone-wrap {
  position: absolute; right: 0; bottom: 0;
  width: 268px; height: 500px;
  border-radius: 38px; padding: 10px;
  background: linear-gradient(160deg, #334155, #0f172a);
  border: 2px solid rgba(125,211,252,0.55);
  box-shadow: 0 28px 65px rgba(0,0,0,0.65);
}
.phone-notch {
  position: absolute; top: 16px; left: 50%; transform: translateX(-50%);
  width: 84px; height: 14px; border-radius: 999px; background: #020617; z-index: 2;
}
.phone-wrap img {
  width: 100%; height: 100%; border-radius: 28px;
  object-fit: cover; object-position: top center; display: block;
}

.tablet-wrap {
  position: absolute; right: 0; bottom: 0;
  width: 460px; height: 300px;
  border-radius: 22px; padding: 8px;
  background: linear-gradient(160deg, #334155, #0f172a);
  border: 2px solid rgba(125,211,252,0.55);
  box-shadow: 0 28px 65px rgba(0,0,0,0.65);
}
.tablet-wrap img {
  width: 100%; height: 100%; border-radius: 15px;
  object-fit: cover; object-position: top left; display: block;
}

.chips {
  margin-top: 28px;
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.chip {
  display: flex; align-items: center; gap: 12px;
  padding: 15px 18px; border-radius: 18px;
  background: rgba(15,23,42,0.72);
  border: 1px solid rgba(125,211,252,0.26);
  font-size: 24px; font-weight: 700; color: #f1f5f9;
  backdrop-filter: blur(8px);
}
.chip .dot {
  width: 12px; height: 12px; border-radius: 999px; flex-shrink: 0;
  background: linear-gradient(135deg, #38bdf8, #2563eb);
  box-shadow: 0 0 12px rgba(56,189,248,0.75);
}

.footer {
  margin-top: 26px;
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding-top: 20px;
  border-top: 1px solid rgba(148,163,184,0.2);
}
.mods { display: flex; flex-wrap: wrap; gap: 10px; }
.mod {
  padding: 10px 16px; border-radius: 999px;
  background: rgba(30,41,59,0.85);
  border: 1px solid rgba(148,163,184,0.3);
  font-size: 19px; font-weight: 600; color: #e2e8f0;
}
.cta {
  padding: 12px 22px; border-radius: 999px;
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  font-family: "Sora", sans-serif; font-size: 21px; font-weight: 700; color: #fff;
  box-shadow: 0 10px 26px rgba(37,99,235,0.4);
  white-space: nowrap;
}
</style>
</head>
<body>
  <div class="canvas">
    <div>
      <div class="top">
        <div class="brand">
          <img class="mark" src="${mark}" alt="" />
          <img class="word" src="${word}" alt="WalQo" />
        </div>
        <div class="pill">${esc(cfg.rubroLabel)}</div>
      </div>

      <div class="hero">
        <h1>${esc(cfg.headline)}<span class="hl">${esc(cfg.highlight)}</span></h1>
        <p class="sub">${esc(cfg.sub)}</p>
      </div>

      <div class="stage">
        <div class="desktop-card">
          <div class="desktop-bar"><i></i><i></i><i></i></div>
          <img src="${desktop}" alt="" />
        </div>
        ${phoneHtml}
      </div>

      <div class="chips">${chips}</div>
    </div>

    <div class="footer">
      <div class="mods">${modBadges.join("")}</div>
      <div class="cta">walqo.pro</div>
    </div>
  </div>
</body>
</html>`;
}

fs.mkdirSync(OUT_IG, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const browser = await chromium.launch({ channel: "msedge" }).catch(() => chromium.launch());
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const listing of LISTINGS) {
    if (onlySlug && listing.slug !== onlySlug) continue;
    const cfg = PORTADA_MASTER[listing.slug];
    if (!cfg) {
      console.warn(`skip ${listing.slug}: sin PORTADA_MASTER`);
      continue;
    }
    const html = igCoverHtml(cfg);
    const htmlPath = path.join(TMP, `${listing.slug}.html`);
    fs.writeFileSync(htmlPath, html, "utf8");
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const pngOut = path.join(OUT_IG, `${listing.slug}-reel.png`);
    await page.screenshot({ path: pngOut, type: "png" });
    console.log("OK", listing.slug, "→", path.relative(ROOT, pngOut));
  }
} finally {
  await browser.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}
