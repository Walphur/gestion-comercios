/**
 * Plantilla HTML maestra (referencia visual) — layout denso + íconos premium.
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

/** Íconos filled/duotone premium (stroke 1.75, corners redondeados). */
const ICONS = {
  pos: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="14" rx="3" fill="url(#g)" opacity=".2"/><rect x="3" y="4" width="18" height="14" rx="3" stroke="currentColor" stroke-width="1.75"/><path d="M7 9h10M7 13h6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><circle cx="16.5" cy="13" r="1.25" fill="currentColor"/></svg>`,
  scale: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 3v3" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M5 9h14l-1.5 9.5a2 2 0 0 1-2 1.5H8.5a2 2 0 0 1-2-1.5L5 9Z" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M9 13h6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  qr: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="7" height="7" rx="1.5" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><rect x="14" y="3" width="7" height="7" rx="1.5" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><rect x="3" y="14" width="7" height="7" rx="1.5" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><path d="M14 14h3v3h-3zM18 14h3M14 18h2M19 18h2v3h-3v-2" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arca: `<svg viewBox="0 0 24 24" fill="none"><path d="M6 3h12v18H6z" rx="2" fill="url(#g)" opacity=".2"/><rect x="6" y="3" width="12" height="18" rx="2.5" stroke="currentColor" stroke-width="1.75"/><path d="M9 8h6M9 12h6M9 16h4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  printer: `<svg viewBox="0 0 24 24" fill="none"><path d="M7 9V4h10v5" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><rect x="4" y="9" width="16" height="8" rx="2" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><path d="M7 17h10v4H7z" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><circle cx="17" cy="12" r="1" fill="currentColor"/></svg>`,
  store: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 10h16l-1.2 10H5.2L4 10Z" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M3 7h18l-1.5 3H4.5L3 7Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M10 14h4v6h-4z" stroke="currentColor" stroke-width="1.75"/></svg>`,
  box: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 3 21 8v8l-9 5-9-5V8l9-5Z" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M12 12v9M3.5 8.5 12 13l8.5-4.5" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.25" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><circle cx="17" cy="9" r="2.5" stroke="currentColor" stroke-width="1.75"/><path d="M19.5 19a4 4 0 0 0-3-3.85" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="12" width="4" height="8" rx="1.2" fill="url(#g)" opacity=".35" stroke="currentColor" stroke-width="1.5"/><rect x="10" y="7" width="4" height="13" rx="1.2" fill="url(#g)" opacity=".45" stroke="currentColor" stroke-width="1.5"/><rect x="16" y="3" width="4" height="17" rx="1.2" fill="url(#g)" opacity=".55" stroke="currentColor" stroke-width="1.5"/></svg>`,
  tables: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="8" height="7" rx="1.8" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><rect x="13" y="4" width="8" height="7" rx="1.8" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><rect x="3" y="13" width="8" height="7" rx="1.8" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><rect x="13" y="13" width="8" height="7" rx="1.8" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/></svg>`,
  comanda: `<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="2.5" width="14" height="19" rx="2.5" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  kitchen: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75"/><path d="M8 5v14M3 10h18" stroke="currentColor" stroke-width="1.75"/><circle cx="15.5" cy="14.5" r="1.5" fill="currentColor"/></svg>`,
  waiter: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="7" r="3" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75"/><path d="M6 20v-1a5 5 0 0 1 10 0v1" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M16 11.5h4l-1 5h-3" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="18" rx="2.5" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75"/><path d="M8.5 8h7M8.5 12h7M8.5 16h5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none"><rect x="7" y="2.5" width="10" height="19" rx="2.5" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75"/><path d="M11 18.5h2" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" fill="none"><path d="M15 4a4.5 4.5 0 0 0-5.8 6.2L4 15.4V20h4.6l5.2-5.2A4.5 4.5 0 0 0 15 4Z" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75"/><path d="M8 3.5v4M16 3.5v4M3.5 10h17" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><rect x="8" y="13" width="3" height="3" rx=".6" fill="currentColor" opacity=".85"/></svg>`,
  imei: `<svg viewBox="0 0 24 24" fill="none"><rect x="6" y="2.5" width="12" height="19" rx="2.5" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75"/><path d="M9 8h6M9 12h6M9 16h4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  usd: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75"/><path d="M12 6.5v11M9.2 9.2c.7-1 1.9-1.5 2.8-1.5 1.6 0 2.8.9 2.8 2.2S13.6 12 12 12s-2.8.8-2.8 2.1c0 1.3 1.2 2.2 2.8 2.2.9 0 2.1-.5 2.8-1.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  shirt: `<svg viewBox="0 0 24 24" fill="none"><path d="M9 4 12 6.5 15 4l4 2.5v3l-3-1v11H8V8.5l-3 1v-3L9 4Z" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></svg>`,
  nube: `<svg viewBox="0 0 24 24" fill="none"><path d="M7.5 18h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.5-1.5A3.8 3.8 0 0 0 7.5 18Z" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M9 14.5h6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  tooth: `<svg viewBox="0 0 24 24" fill="none"><path d="M8 4c-2 0-3.5 1.8-3.5 4 0 2.2 1 4.2 1.5 6.5.4 1.7.5 3.5 1.5 4.5.8.8 2 .2 2.2-1 .3-1.5.5-3 2.3-3s2 1.5 2.3 3c.2 1.2 1.4 1.8 2.2 1 .9-1 1.1-2.8 1.5-4.5.5-2.3 1.5-4.3 1.5-6.5C19.5 5.8 18 4 16 4c-1.5 0-2.5 1-4 1S9.5 4 8 4Z" fill="url(#g)" opacity=".25" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></svg>`,
  pc: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="12" rx="2" fill="url(#g)" opacity=".2" stroke="currentColor" stroke-width="1.75"/><path d="M8 20h8M12 16v4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`,
};

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
}

export function masterCoverHtml(cfg) {
  const desktop = resolveShot(cfg.desktop);
  const tablet = resolveShot(cfg.tablet);
  const phone = cfg.phone ? resolveShot(cfg.phone) : null;
  const mark = fileUrl(MARK);
  const word = fileUrl(WORD);
  const hasPhone = Boolean(phone);

  const benefits = cfg.benefits
    .slice(0, 6)
    .map((b) => {
      const icon = ICONS[b.icon] || ICONS.pos;
      return `<div class="benefit"><div class="benefit-icon">${icon}</div><span>${esc(b.label)}</span></div>`;
    })
    .join("");

  const mods = [];
  if (cfg.modalities.includes("desktop")) {
    mods.push(`<div class="mod"><span class="mod-ico win" aria-hidden="true"></span><div><b>Desktop</b><small>con o sin internet</small></div></div>`);
  }
  if (cfg.modalities.includes("web")) {
    mods.push(`<div class="mod"><span class="mod-ico cloud" aria-hidden="true"></span><div><b>Web</b><small>en la nube</small></div></div>`);
  }

  const phoneBlock = hasPhone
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
    radial-gradient(ellipse 75% 60% at 72% 38%, rgba(14,165,233,0.28), transparent 58%),
    radial-gradient(ellipse 50% 42% at 8% 12%, rgba(37,99,235,0.32), transparent 52%),
    radial-gradient(ellipse 40% 30% at 92% 92%, rgba(56,189,248,0.14), transparent 50%),
    linear-gradient(155deg, #060b16 0%, #0a1528 45%, #070f1c 100%);
  position: relative;
}
body::before {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(118deg, transparent 38%, rgba(56,189,248,0.08) 50%, transparent 58%),
    linear-gradient(160deg, transparent 50%, rgba(37,99,235,0.12) 62%, transparent 72%);
}
.frame { position: relative; z-index: 1; width: 1200px; height: 1200px; padding: 36px 40px 32px; display: flex; flex-direction: column; }
.top { display: flex; justify-content: space-between; align-items: flex-start; flex-shrink: 0; }
.brand-row { display: flex; align-items: center; gap: 12px; }
.brand-row img.mark { width: 48px; height: 48px; }
.brand-row img.word { height: 30px; width: auto; }
.brand-tag { margin-top: 8px; font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: rgba(226,232,240,0.7); font-weight: 600; }
.rubro-pill {
  display: inline-flex; align-items: center; gap: 10px; padding: 11px 16px; border-radius: 999px;
  background: linear-gradient(135deg, rgba(37,99,235,0.65), rgba(14,165,233,0.4));
  border: 1px solid rgba(125,211,252,0.5); box-shadow: 0 0 24px rgba(56,189,248,0.28);
  font-weight: 700; font-size: 17px;
}
.rubro-pill .dot { width: 9px; height: 9px; border-radius: 50%; background: #38bdf8; box-shadow: 0 0 10px #38bdf8; }
.main {
  flex: 1; min-height: 0; margin-top: 18px;
  display: grid; grid-template-columns: 0.78fr 1.32fr; gap: 10px; align-items: stretch;
}
.copy { display: flex; flex-direction: column; justify-content: flex-start; padding-top: 8px; gap: 0; }
h1 {
  font-family: "Sora", sans-serif; font-weight: 800; font-style: italic;
  font-size: 44px; line-height: 1.05; letter-spacing: -0.02em;
}
h1 .hi { color: #38bdf8; }
.sub { margin-top: 12px; font-size: 18px; line-height: 1.35; color: #cbd5e1; font-weight: 500; max-width: 420px; }
.copy .benefits { margin-top: 22px; max-width: none; }
.devices { position: relative; min-height: 560px; }
.monitor {
  position: absolute; right: ${hasPhone ? "20px" : "0"}; top: 0; width: ${hasPhone ? "560px" : "610px"};
  background: #0a1220; border-radius: 16px; padding: 11px 11px 12px;
  box-shadow: 0 36px 70px -24px rgba(0,0,0,0.8), 0 0 0 1px rgba(148,163,184,0.28);
}
.monitor .bezel { border-radius: 7px; overflow: hidden; background: #fff; aspect-ratio: 16/10; }
.monitor .bezel img { width: 100%; height: 100%; object-fit: cover; object-position: top left; display: block; }
.monitor .stand { width: 64px; height: 16px; margin: 5px auto 0; background: linear-gradient(#334155,#1e293b); border-radius: 0 0 7px 7px; }
.monitor .base { width: 148px; height: 8px; margin: 0 auto; background: #1e293b; border-radius: 5px; }
.tablet {
  position: absolute; left: -4px; bottom: 4px; width: ${hasPhone ? "340px" : "390px"};
  background: #0a1220; border-radius: 20px; padding: 13px 10px;
  box-shadow: 0 32px 56px -20px rgba(0,0,0,0.85), 0 0 0 1px rgba(148,163,184,0.32);
  transform: rotate(-2.5deg);
}
.tablet .screen { border-radius: 9px; overflow: hidden; background: #fff; aspect-ratio: 4/3; }
.tablet .screen img { width: 100%; height: 100%; object-fit: cover; object-position: top left; display: block; }
.phone {
  position: absolute; right: -4px; bottom: 0; width: 178px;
  background: #0a1220; border-radius: 26px; padding: 11px 8px 9px;
  box-shadow: 0 28px 48px -16px rgba(0,0,0,0.9), 0 0 0 1px rgba(148,163,184,0.35);
  transform: rotate(3.5deg);
}
.phone-notch { width: 52px; height: 5px; border-radius: 4px; background: #1e293b; margin: 0 auto 7px; }
.phone-screen { border-radius: 15px; overflow: hidden; background: #fff; aspect-ratio: 9/16; }
.phone-screen img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
.bottom {
  flex-shrink: 0; margin-top: 12px;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding-top: 12px; border-top: 1px solid rgba(148,163,184,0.14);
}
.benefits {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;
  width: 100%;
}
.benefit {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 11px; border-radius: 12px;
  background: rgba(255,255,255,0.055); border: 1px solid rgba(148,163,184,0.24);
}
.benefit-icon {
  width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
  display: grid; place-items: center; color: #e0f2fe;
  background: linear-gradient(145deg, rgba(56,189,248,0.22), rgba(37,99,235,0.14));
  border: 1px solid rgba(125,211,252,0.32);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.1);
}
.benefit-icon svg { width: 21px; height: 21px; }
.benefit span { font-size: 13.5px; font-weight: 650; color: #f1f5f9; line-height: 1.15; }
.mods-cta { display: contents; }
.mods { display: flex; gap: 16px; }
.mod { display: flex; align-items: center; gap: 8px; color: #cbd5e1; }
.mod b { display: block; font-size: 14px; font-weight: 700; color: #e2e8f0; }
.mod small { display: block; font-size: 11px; color: #94a3b8; font-weight: 500; }
.mod-ico {
  width: 34px; height: 34px; border-radius: 9px; position: relative;
  background: rgba(255,255,255,0.06); border: 1px solid rgba(148,163,184,0.25);
}
.mod-ico.win::after {
  content: ""; position: absolute; inset: 8px;
  background:
    linear-gradient(#60a5fa,#60a5fa) 0 0/46% 46%,
    linear-gradient(#38bdf8,#38bdf8) 54% 0/46% 46%,
    linear-gradient(#818cf8,#818cf8) 0 54%/46% 46%,
    linear-gradient(#22d3ee,#22d3ee) 54% 54%/46% 46%;
  background-repeat: no-repeat;
}
.mod-ico.cloud::after {
  content: ""; position: absolute; left: 7px; right: 7px; top: 11px; bottom: 9px;
  border: 2px solid #7dd3fc; border-radius: 10px 10px 7px 7px; box-shadow: 0 -3px 0 -1px #7dd3fc;
}
.cta {
  display: inline-flex; align-items: center; gap: 9px; padding: 13px 20px; border-radius: 999px;
  background: linear-gradient(135deg, #22c55e, #16a34a); color: #fff; font-weight: 700; font-size: 18px;
  box-shadow: 0 12px 28px -8px rgba(34,197,94,0.55);
}
.cta .check {
  width: 20px; height: 20px; border-radius: 50%; background: rgba(255,255,255,0.22);
  display: grid; place-items: center; font-size: 12px;
}
</style>
</head>
<body>
  <svg width="0" height="0" aria-hidden="true" style="position:absolute">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#38bdf8"/><stop offset="1" stop-color="#2563eb"/>
      </linearGradient>
    </defs>
  </svg>
  <div class="frame">
    <div class="top">
      <div>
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
        <div class="benefits">${benefits}</div>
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
      <div class="mods-cta">
        <div class="mods">${mods.join("")}</div>
        <div class="cta"><span class="check">✓</span> Prueba gratis 30 días</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
