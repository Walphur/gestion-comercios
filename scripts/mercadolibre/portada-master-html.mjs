/**
 * Plantilla HTML maestra (referencia visual obligatoria) para portadas ML 1200×1200.
 */
import path from "node:path";
import { pathToFileURL } from "node:url";
import fs from "node:fs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const MARK = path.join(ROOT, "docs", "branding", "walqo-mark.png");
const WORD = path.join(ROOT, "docs", "branding", "walqo-wordmark-light.png");
const SRC = {
  docs: path.join(ROOT, "docs", "assets", "shots"),
  cap: path.join(ROOT, "marketing", "mercadolibre", "capturas"),
};

function fileUrl(p) {
  return pathToFileURL(p).href;
}

export function resolveShot(ref) {
  if (!ref) return null;
  const [kind, rel] = ref.split(":");
  const abs = path.join(SRC[kind], rel);
  if (!fs.existsSync(abs)) throw new Error(`Falta captura ${ref} → ${abs}`);
  return fileUrl(abs);
}

const ICONS = {
  cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.2 11h10.3l2-8H7"/></svg>`,
  box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-6"/><path d="M22 20V8"/></svg>`,
  tables: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 10h18"/><path d="M9 4v14"/></svg>`,
  kitchen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16"/><path d="M6 6v14"/><path d="M18 6v14"/><path d="M6 12h12"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5Z"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>`,
};

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
}

/**
 * @param {{ rubroLabel, headline, highlight, sub, benefits, modalities, desktop, tablet, phone }} cfg
 */
export function masterCoverHtml(cfg) {
  const desktop = resolveShot(cfg.desktop);
  const tablet = resolveShot(cfg.tablet);
  const phone = cfg.phone ? resolveShot(cfg.phone) : null;
  const mark = fileUrl(MARK);
  const word = fileUrl(WORD);

  const benefits = cfg.benefits
    .slice(0, 4)
    .map((b) => {
      const icon = ICONS[b.icon] || ICONS.cart;
      return `<div class="benefit"><div class="benefit-icon">${icon}</div><span>${esc(b.label)}</span></div>`;
    })
    .join("");

  const mods = [];
  if (cfg.modalities.includes("desktop")) {
    mods.push(`<div class="mod"><span class="mod-ico win"></span><span>Desktop<br/><small>con o sin internet</small></span></div>`);
  }
  if (cfg.modalities.includes("web")) {
    mods.push(`<div class="mod"><span class="mod-ico cloud"></span><span>Web<br/><small>en la nube</small></span></div>`);
  }

  const phoneBlock = phone
    ? `<div class="phone"><div class="phone-notch"></div><div class="phone-screen"><img src="${phone}" alt="" /></div></div>`
    : "";

  return `<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,500;0,600;0,700;1,700;1,800&family=Sora:wght@600;700;800&display=swap" rel="stylesheet" />
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 1200px; overflow: hidden; }
body {
  font-family: "DM Sans", system-ui, sans-serif;
  color: #f8fafc;
  background:
    radial-gradient(ellipse 70% 55% at 78% 42%, rgba(14,165,233,0.22), transparent 58%),
    radial-gradient(ellipse 45% 40% at 12% 18%, rgba(37,99,235,0.28), transparent 55%),
    radial-gradient(ellipse 50% 35% at 90% 88%, rgba(56,189,248,0.12), transparent 50%),
    linear-gradient(160deg, #070d18 0%, #0b1730 42%, #08101c 100%);
  position: relative;
}
body::before {
  content: "";
  position: absolute; inset: 0;
  background:
    linear-gradient(115deg, transparent 40%, rgba(56,189,248,0.07) 48%, transparent 56%),
    linear-gradient(155deg, transparent 55%, rgba(37,99,235,0.1) 62%, transparent 70%);
  pointer-events: none;
}
.frame { position: relative; z-index: 1; width: 1200px; height: 1200px; padding: 48px 52px 44px; }
.top { display: flex; justify-content: space-between; align-items: flex-start; }
.brand { display: flex; flex-direction: column; gap: 10px; }
.brand-row { display: flex; align-items: center; gap: 14px; }
.brand-row img.mark { width: 52px; height: 52px; }
.brand-row img.word { height: 34px; width: auto; }
.brand-tag {
  font-size: 13px; letter-spacing: 0.18em; text-transform: uppercase;
  color: rgba(226,232,240,0.72); font-weight: 600;
}
.rubro-pill {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 12px 18px; border-radius: 999px;
  background: linear-gradient(135deg, rgba(37,99,235,0.55), rgba(14,165,233,0.35));
  border: 1px solid rgba(125,211,252,0.45);
  box-shadow: 0 0 28px rgba(56,189,248,0.25);
  font-weight: 700; font-size: 18px;
}
.rubro-pill .dot {
  width: 10px; height: 10px; border-radius: 50%;
  background: #38bdf8; box-shadow: 0 0 10px #38bdf8;
}
.main { margin-top: 36px; display: grid; grid-template-columns: 1fr 1.15fr; gap: 24px; align-items: center; min-height: 620px; }
.copy { padding-right: 8px; }
h1 {
  font-family: "Sora", sans-serif; font-weight: 800; font-style: italic;
  font-size: 54px; line-height: 1.05; letter-spacing: -0.02em;
}
h1 .hi { color: #38bdf8; font-style: italic; }
.sub {
  margin-top: 18px; font-size: 22px; line-height: 1.4; color: #cbd5e1; font-weight: 500; max-width: 460px;
}
.devices { position: relative; height: 620px; }
.monitor {
  position: absolute; right: 36px; top: 28px; width: 520px;
  background: #0a1220; border-radius: 18px; padding: 14px 14px 18px;
  box-shadow: 0 40px 80px -30px rgba(0,0,0,0.75), 0 0 0 1px rgba(148,163,184,0.25);
}
.monitor .bezel { border-radius: 8px; overflow: hidden; background: #fff; aspect-ratio: 16/10; }
.monitor .bezel img { width: 100%; height: 100%; object-fit: cover; object-position: top left; display: block; }
.monitor .stand {
  width: 70px; height: 22px; margin: 8px auto 0;
  background: linear-gradient(#334155, #1e293b); border-radius: 0 0 8px 8px;
}
.monitor .base {
  width: 160px; height: 10px; margin: 0 auto;
  background: #1e293b; border-radius: 6px;
}
.tablet {
  position: absolute; left: 28px; bottom: 78px; width: 300px;
  background: #0a1220; border-radius: 22px; padding: 16px 12px;
  box-shadow: 0 36px 60px -24px rgba(0,0,0,0.8), 0 0 0 1px rgba(148,163,184,0.3);
  transform: rotate(-2deg);
}
.tablet .screen { border-radius: 10px; overflow: hidden; background: #fff; aspect-ratio: 4/3; }
.tablet .screen img { width: 100%; height: 100%; object-fit: cover; object-position: top left; display: block; }
.phone {
  position: absolute; right: 8px; bottom: 40px; width: 148px;
  background: #0a1220; border-radius: 28px; padding: 12px 8px 10px;
  box-shadow: 0 30px 50px -20px rgba(0,0,0,0.85), 0 0 0 1px rgba(148,163,184,0.35);
  transform: rotate(4deg);
}
.phone-notch {
  width: 48px; height: 6px; border-radius: 4px; background: #1e293b; margin: 0 auto 8px;
}
.phone-screen { border-radius: 16px; overflow: hidden; background: #fff; aspect-ratio: 9/16; }
.phone-screen img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
.bottom {
  position: absolute; left: 52px; right: 52px; bottom: 44px;
  display: flex; justify-content: space-between; align-items: flex-end; gap: 24px;
}
.benefits { display: flex; gap: 14px; }
.benefit {
  width: 150px; display: flex; flex-direction: column; align-items: flex-start; gap: 10px;
}
.benefit-icon {
  width: 56px; height: 56px; border-radius: 14px;
  display: grid; place-items: center;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(148,163,184,0.28);
  color: #e2e8f0;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);
}
.benefit-icon svg { width: 26px; height: 26px; }
.benefit span { font-size: 15px; font-weight: 600; color: #e2e8f0; line-height: 1.25; }
.mods-cta { display: flex; flex-direction: column; align-items: flex-end; gap: 16px; }
.mods { display: flex; gap: 18px; }
.mod { display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 600; color: #cbd5e1; line-height: 1.2; }
.mod small { font-size: 12px; font-weight: 500; color: #94a3b8; }
.mod-ico {
  width: 36px; height: 36px; border-radius: 10px;
  background: rgba(255,255,255,0.06); border: 1px solid rgba(148,163,184,0.25);
  display: inline-block; position: relative;
}
.mod-ico.win::after {
  content: ""; position: absolute; inset: 9px;
  background:
    linear-gradient(#60a5fa,#60a5fa) 0 0/46% 46%,
    linear-gradient(#38bdf8,#38bdf8) 54% 0/46% 46%,
    linear-gradient(#818cf8,#818cf8) 0 54%/46% 46%,
    linear-gradient(#22d3ee,#22d3ee) 54% 54%/46% 46%;
  background-repeat: no-repeat;
}
.mod-ico.cloud::after {
  content: ""; position: absolute; left: 8px; right: 8px; top: 12px; bottom: 10px;
  border: 2px solid #7dd3fc; border-radius: 12px 12px 8px 8px;
  box-shadow: 0 -4px 0 -1px #7dd3fc;
}
.cta {
  display: inline-flex; align-items: center; gap: 10px;
  padding: 14px 22px; border-radius: 999px;
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: #fff; font-weight: 700; font-size: 20px;
  box-shadow: 0 12px 28px -8px rgba(34,197,94,0.55);
}
.cta .check {
  width: 22px; height: 22px; border-radius: 50%; background: rgba(255,255,255,0.2);
  display: grid; place-items: center; font-size: 14px;
}
</style>
</head>
<body>
  <div class="frame">
    <div class="top">
      <div class="brand">
        <div class="brand-row">
          <img class="mark" src="${mark}" alt="" />
          <img class="word" src="${word}" alt="WalQo" />
        </div>
        <div class="brand-tag">Sistema de gestión comercial</div>
      </div>
      <div class="rubro-pill"><span class="dot"></span>${esc(cfg.rubroLabel)}</div>
    </div>

    <div class="main">
      <div class="copy">
        <h1>${esc(cfg.headline)}<br/><span class="hi">${esc(cfg.highlight)}</span></h1>
        <p class="sub">${esc(cfg.sub)}</p>
      </div>
      <div class="devices">
        <div class="monitor">
          <div class="bezel"><img src="${desktop}" alt="" /></div>
          <div class="stand"></div>
          <div class="base"></div>
        </div>
        <div class="tablet"><div class="screen"><img src="${tablet}" alt="" /></div></div>
        ${phoneBlock}
      </div>
    </div>

    <div class="bottom">
      <div class="benefits">${benefits}</div>
      <div class="mods-cta">
        <div class="mods">${mods.join("")}</div>
        <div class="cta"><span class="check">✓</span> Prueba gratis 30 días</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
