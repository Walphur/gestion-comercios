import { BODY_SVG_BY_VIEW } from "./tallerBodySvgs";

const _PHONE_PAGE = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#1d4ed8" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="WalQo" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="icon" href="/apple-touch-icon.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<title>WalQo</title>
<style>
  :root {
    color-scheme: light dark;
    --bar: calc(62px + env(safe-area-inset-top));
    --bg: #eef2f6;
    --ink: #0f172a;
    --muted: #64748b;
    --panel: #fff;
    --panel-border: #e2e8f0;
    --field-bg: #f8fafc;
    --field-border: #cbd5e1;
    /* Medidos en runtime (layoutTallerWizardChrome); fallbacks seguros */
    --taller-tabbar-stack: calc(72px + env(safe-area-inset-bottom));
    --taller-actions-h: 108px;
    --taller-progress-h: 72px;
    --taller-top-chrome: calc(var(--bar) + var(--taller-progress-h));
    --taller-kb-inset: 0px;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; min-height: 100%; min-height: 100dvh; overflow-x: hidden; }
  html {
    background: #1d4ed8;
    scroll-padding-top: calc(var(--taller-top-chrome) + 16px);
    scroll-padding-bottom: calc(var(--taller-actions-h) + var(--taller-tabbar-stack) + var(--taller-kb-inset) + 20px);
  }
  body {
    font-family: "Segoe UI", system-ui, sans-serif;
    background: var(--bg);
    color: var(--ink);
    min-width: 0;
    overscroll-behavior-y: none;
  }
  header {
    position: sticky;
    top: 0;
    z-index: 40;
    background: #1d4ed8;
    color: #fff;
    min-height: var(--bar);
    padding: calc(10px + env(safe-area-inset-top)) 12px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  body.busy header::after {
    content: "";
    position: absolute;
    left: 0; right: 0; bottom: 0;
    height: 2px;
    background: #fb923c;
  }
  header h1 { margin: 0; flex: 1; font-size: 1.15rem; font-weight: 700; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mark {
    width: 36px; height: 36px; flex: 0 0 36px;
    background: #000; border-radius: 10px; padding: 0; overflow: hidden;
    display: block;
  }
  .mark img { width: 100%; height: 100%; display: block; object-fit: cover; }
  button.menu {
    width: 40px; height: 40px; flex: 0 0 40px; padding: 0;
    background: transparent; color: #fff; border-radius: 10px;
    display: grid; place-items: center;
  }
  button.menu svg { width: 22px; height: 22px; display: block; }
  .backdrop { position: fixed; left: 0; right: 0; bottom: 0; top: var(--bar); background: rgba(15, 23, 42, 0.4); z-index: 30; }
  .drawer {
    position: fixed; top: var(--bar); left: 0; bottom: 0; width: min(280px, 86vw);
    background: #fff; z-index: 31; overflow: auto;
    padding: 8px 10px calc(12px + env(safe-area-inset-bottom));
    box-shadow: 8px 0 24px rgba(15, 23, 42, 0.12);
    animation: slide .16s ease;
  }
  .drawer-shop { margin: 8px 12px 4px; font-weight: 700; font-size: 1rem; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .drawer .sec { margin: 12px 12px 4px; font-size: 0.7rem; letter-spacing: 0.08em; color: #64748b; font-weight: 700; }
  .drawer button {
    width: 100%; text-align: left; background: transparent; color: #0f172a; margin: 2px 0;
    display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  }
  .drawer button svg { width: 20px; height: 20px; flex: 0 0 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .drawer button.on { background: #1d4ed8; color: #fff; }
  .drawer button.quiet { color: #64748b; margin-top: 10px; }
  .tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .tile {
    width: 100%; min-width: 0;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    background: #fff; color: #1d4ed8; border-radius: 14px; padding: 10px 4px;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  }
  .tile b { display: block; max-width: 100%; font-size: 0.72rem; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tile svg { width: 22px; height: 22px; }
  .tile.green { color: #16a34a; }
  .tile.amber { color: #d97706; }
  .tile svg, .tabbar svg, .cartfab svg {
    width: 28px; height: 28px; display: block;
    fill: none; stroke: currentColor; stroke-width: 1.8;
    stroke-linecap: round; stroke-linejoin: round;
  }
  main { padding: 12px 14px calc(84px + env(safe-area-inset-bottom) / 2); max-width: 640px; margin: 0 auto; min-width: 0; overflow-x: hidden; }
  main.notabs { padding-bottom: 18px; }
  /* Zona scroll: top = progress fijo bajo header; bottom = acciones + tabbar + teclado */
  #tallerIngresoView:not(.hidden) {
    padding-top: calc(var(--taller-progress-h) + 18px);
    padding-bottom: calc(var(--taller-actions-h) + var(--taller-tabbar-stack) + var(--taller-kb-inset) + 36px);
    scroll-margin-top: calc(var(--taller-progress-h) + 12px);
  }
  #tallerIngresoBody .tablero-group,
  #tallerIngresoBody .wiz-group,
  #tallerIngresoBody .taller-section,
  #tallerIngresoBody .cond-card,
  #tallerIngresoBody .pct-block,
  #tallerIngresoBody .obs-field {
    scroll-margin-top: calc(var(--taller-progress-h) + 18px);
    scroll-margin-bottom: calc(var(--taller-actions-h) + 24px);
  }
  .card {
    background: #fff;
    border-radius: 16px;
    padding: 14px;
    margin-bottom: 12px;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
    min-width: 0;
  }
  label { display: block; font-size: 0.78rem; color: #475569; margin-bottom: 4px; }
  input, button, a.primary { font: inherit; }
  input {
    width: 100%;
    min-width: 0;
    border: 1px solid #d5deea;
    border-radius: 12px;
    padding: 12px;
    font-size: 16px;
    background: #f8fafc;
  }
  button, a.primary {
    border: 0;
    border-radius: 12px;
    padding: 12px 14px;
    font-size: 0.95rem;
    font-weight: 650;
    cursor: pointer;
    text-decoration: none;
    text-align: center;
  }
  button.primary, a.primary { background: #1d4ed8; color: #fff; width: 100%; display: block; }
  button.ghost { background: #e8eef6; color: #0f2744; }
  button.textbtn {
    background: transparent;
    color: #1d4ed8;
    padding: 8px 0;
    width: auto;
    font-size: 0.85rem;
  }
  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    background: #fff;
    border-radius: 14px;
    padding: 0 12px;
    margin-bottom: 10px;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
    min-width: 0;
  }
  .search span { color: #94a3b8; display: grid; place-items: center; }
  .search svg { width: 18px; height: 18px; display: block; }
  .search input { border: 0; background: transparent; padding: 12px 0; box-shadow: none; }
  button.add {
    width: 100%;
    margin-bottom: 12px;
    box-shadow: none;
  }
  .grow { flex: 1; min-width: 0; }
  .name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { color: #64748b; font-size: 0.85rem; margin-top: 2px; }
  .err { color: #b91c1c; font-size: 0.85rem; margin-top: 8px; }
  .note { color: #475569; font-size: 0.82rem; line-height: 1.45; }
  .banner { background: #fff7ed; color: #9a3412; border-radius: 12px; padding: 10px 12px; font-size: 0.82rem; margin-bottom: 12px; }
  .grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; min-width: 0; }
  .span2 { grid-column: 1 / -1; min-width: 0; }
  .pcard {
    position: relative;
    background: #fff;
    border-radius: 12px;
    padding: 10px 10px 12px;
    min-width: 0;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
    display: flex;
    flex-direction: column;
  }
  .pcard.open { grid-column: 1 / -1; }
  button.pcard { width: 100%; color: inherit; background: #fff; }
  .pname {
    font-weight: 650;
    font-size: 0.86rem;
    line-height: 1.25;
    min-height: 2.15em;
    padding-right: 34px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .pmeta { color: #64748b; font-size: 0.75rem; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ask, .stock.on { color: #15803d; font-size: 0.72rem; font-weight: 650; margin-top: 6px; }
  .stock.off { color: #b91c1c; font-size: 0.72rem; font-weight: 650; margin-top: 6px; }
  button.round {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 999px;
    background: #f1f5f9;
    color: #334155;
    display: grid;
    place-items: center;
  }
  button.round svg { display: block; }
  .groupline { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; min-width: 0; padding: 6px 2px 0; }
  .groupline strong {
    min-width: 0; font-size: 0.92rem;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .groupline .textbtn { flex: 0 0 auto; padding-top: 0; }
  .editor { padding: 0 0 12px; }
  .editor > .primary { margin-top: 12px; }
  .hidden { display: none !important; }
  .tabs { display: flex; gap: 8px; margin-bottom: 12px; background: #fff; padding: 4px; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); }
  .tabs button { flex: 1; min-width: 0; background: transparent; color: #334155; }
  .tabs button.on { background: #1d4ed8; color: #fff; }
  .kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .kpi { background: #fff; border-radius: 16px; padding: 12px; min-width: 0; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); }
  .kpi b { display: block; font-size: 1.15rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hero-stat {
    background: #1e3a8a;
    color: #fff; border-radius: 18px; padding: 16px; margin-bottom: 12px; min-width: 0;
  }
  .hero-stat .meta { color: rgba(255,255,255,.72); }
  .hero-stat b {
    display: block; margin-top: 4px; font-weight: 750; letter-spacing: -0.03em;
    font-size: clamp(1.45rem, 7vw, 2rem);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .delta { margin-top: 6px; font-size: 0.85rem; font-weight: 650; color: rgba(255,255,255,.82); }
  .delta.up { color: #bbf7d0; }
  .delta.down { color: #fecaca; }
  .chart { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin-top: 10px; }
  .chart button {
    width: 100%; min-width: 0; height: 108px; padding: 0; border-radius: 8px;
    background: transparent; color: #64748b; font-size: 0.68rem; font-weight: 700;
    display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 6px;
  }
  .chart .plot { width: 100%; height: 82px; display: flex; align-items: flex-end; justify-content: center; }
  .chart i {
    display: block; width: min(18px, 70%); min-height: 4px;
    border-radius: 7px 7px 3px 3px; background: #e2e8f0;
  }
  .chart button.has i { background: #93c5fd; min-height: 8px; }
  .chart button.on { color: #1d4ed8; }
  .chart button.on i { background: #1d4ed8; }
  .chart button.empty i { height: 4px !important; background: #e2e8f0; }
  .chart em { font-style: normal; line-height: 1; }
  .bar { height: 8px; background: #e2e8f0; border-radius: 99px; overflow: hidden; margin-top: 6px; }
  .bar span { display: block; height: 100%; background: #1d4ed8; }
  .line { display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-top: 1px solid #e2e8f0; min-width: 0; }
  .line span { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .line strong { flex-shrink: 0; }
  .price { font-size: 1.12rem; font-weight: 750; margin-top: 8px; color: #0f172a; letter-spacing: -0.02em; }
  .stepper { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
  .stepper button { width: 44px; height: 44px; padding: 0; font-size: 1.35rem; border-radius: 14px; }
  .stepper .count { flex: 1; text-align: center; font-weight: 700; font-size: 1.15rem; }
  .panel { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
  .install { width: 100%; margin-top: 10px; }
  .install-card { border: 1px solid #dbe7ff; }
  #leave { margin-top: 4px; background: transparent; color: #64748b; }
  .scan {
    position: fixed; inset: 0; z-index: 40; background: #0f172a;
    display: flex; flex-direction: column; gap: 10px;
    padding: calc(12px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom));
  }
  .scan video { width: 100%; flex: 1; min-height: 0; object-fit: cover; border-radius: 16px; background: #000; }
  .scan .note { color: #e2e8f0; margin: 0; }
  .tabbar {
    position: fixed; z-index: 25;
    left: 50%; transform: translateX(-50%);
    bottom: calc(5px + env(safe-area-inset-bottom) / 2);
    width: min(640px, calc(100% - 28px));
    min-width: 0;
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
    background: #0f172a; color: #94a3b8;
    padding: 8px 6px;
    border-radius: 26px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.22);
  }
  .tabbar button {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
    background: transparent; color: inherit; border-radius: 10px;
    padding: 6px 2px 4px; font-size: 0.68rem; font-weight: 650; line-height: 1.1; min-width: 0;
  }
  .tabbar button span { min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tabbar svg { width: 22px; height: 22px; }
  .tabbar button.on { color: #fb923c; }
  /* Durante el wizard de peritaje: sin tabbar (libera espacio; Atrás/Guardar/Siguiente alcanzan) */
  body.taller-wiz-active #tabbar { display: none !important; }
  body.taller-wiz-active {
    --taller-tabbar-stack: calc(10px + env(safe-area-inset-bottom));
  }
  body.taller-wiz-active #tallerIngresoView:not(.hidden) {
    padding-bottom: calc(var(--taller-actions-h) + var(--taller-tabbar-stack) + var(--taller-kb-inset) + 28px);
  }
  body.taller-wiz-active .taller-wiz-actions {
    bottom: calc(8px + env(safe-area-inset-bottom) + var(--taller-kb-inset));
  }
  .pct-slider-wrap {
    margin-top: 4px;
    padding: 4px 0;
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
  }
  .pct-slider {
    -webkit-appearance: none; appearance: none;
    display: block; width: 100%; height: 44px; margin: 0; padding: 0;
    background: transparent; cursor: pointer; touch-action: none;
  }
  .pct-slider:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
  .pct-slider::-webkit-slider-runnable-track {
    height: 14px; border-radius: 999px; background: #e2e8f0;
  }
  .pct-slider::-webkit-slider-thumb {
    -webkit-appearance: none; appearance: none;
    width: 32px; height: 32px; border-radius: 999px;
    background: #0f172a; border: 3px solid #fff; box-shadow: 0 1px 4px rgba(15,23,42,.35);
    margin-top: -9px; cursor: pointer;
  }
  .pct-slider::-moz-range-track { height: 14px; border-radius: 999px; background: #e2e8f0; border: 0; }
  .pct-slider::-moz-range-thumb {
    width: 32px; height: 32px; border-radius: 999px; background: #0f172a; border: 3px solid #fff;
    box-shadow: 0 1px 4px rgba(15,23,42,.35); cursor: pointer;
  }
  @media (prefers-color-scheme: dark) {
    .pct-slider::-webkit-slider-runnable-track, .pct-slider::-moz-range-track { background: #334155; }
    .pct-slider::-webkit-slider-thumb, .pct-slider::-moz-range-thumb { background: #f8fafc; border-color: #0f172a; }
  }
  .cartfab {
    position: fixed; z-index: 24;
    right: max(16px, calc(50vw - 304px));
    bottom: calc(82px + env(safe-area-inset-bottom) / 2);
    width: 58px; height: 58px; padding: 0; border-radius: 999px;
    background: #111827; color: #fff;
    display: grid; place-items: center;
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.35);
  }
  .cartfab svg { width: 26px; height: 26px; }
  .cartfab .badge {
    position: absolute; top: -4px; right: -4px;
    min-width: 22px; height: 22px; padding: 0 5px; border-radius: 999px;
    background: #f97316; color: #fff; font-size: 0.72rem; font-weight: 750; line-height: 22px;
  }
  .cart-screen {
    background: #111827; color: #e5e7eb; border-radius: 22px; padding: 14px 14px 18px; min-width: 0;
    min-height: calc(100dvh - var(--bar) - 92px - env(safe-area-inset-bottom) / 2);
  }
  #sellList { padding-bottom: 72px; }
  #sellList .pname { min-height: 0; padding-right: 0; }
  #sellList .price { margin-top: 6px; font-size: 1.02rem; }
  .toast {
    position: fixed; z-index: 35;
    left: 50%; transform: translateX(-50%);
    width: min(612px, calc(100% - 28px));
    bottom: calc(84px + env(safe-area-inset-bottom) / 2);
    background: #0f172a; color: #fff;
    border-radius: 14px; padding: 12px 14px; font-size: 0.86rem;
  }
  .toast.bad { background: #7f1d1d; }
  /* Solo opacity: un transform en el contenedor rompe position:fixed de .taller-wiz-actions */
  @keyframes rise { from { opacity: 0; } to { opacity: 1; } }
  @keyframes slide { from { transform: translateX(-10px); } to { transform: none; } }
  #homeView:not(.hidden), #sellView:not(.hidden), #productsView:not(.hidden), #reportsView:not(.hidden), #cartView:not(.hidden), #turnosView:not(.hidden),
  #tallerHistView:not(.hidden), #tallerBoardView:not(.hidden), #tallerIngresoView:not(.hidden) {
    animation: rise .16s ease;
  }
  .taller-actions { display: grid; gap: 10px; margin-bottom: 14px; }
  .taller-actions .row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .taller-actions button { min-height: 48px; }
  .taller-actions .primary { min-height: 54px; font-size: 1.02rem; }
  .taller-home-hero {
    background: #0f172a; color: #fff; border-radius: 18px; padding: 16px 16px 14px;
    box-shadow: 0 8px 20px rgba(15, 23, 42, 0.18);
  }
  .taller-home-hero .meta { color: rgba(255,255,255,.7); font-size: 0.78rem; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; }
  .taller-home-hero .big { font-size: 2.1rem; font-weight: 800; line-height: 1.1; margin-top: 4px; letter-spacing: -0.02em; }
  .taller-home-hero .hint { color: rgba(255,255,255,.72); font-size: 0.82rem; margin-top: 6px; }
  .taller-kpi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .taller-kpi {
    background: #fff; border-radius: 16px; padding: 12px; min-width: 0;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
    border: 1px solid #e2e8f0; text-align: left;
  }
  .taller-kpi .lab { color: #64748b; font-size: 0.74rem; font-weight: 700; line-height: 1.25; }
  .taller-kpi .num { display: block; margin-top: 4px; font-size: 1.45rem; font-weight: 800; color: #0f172a; font-variant-numeric: tabular-nums; }
  .taller-kpi.warn { border-color: #fde68a; background: #fffbeb; border-left: 4px solid #d97706; }
  .taller-kpi.warn .num { color: #b45309; }
  .taller-kpi.work { border-color: #e2e8f0; background: #f8fafc; border-left: 4px solid #64748b; }
  .taller-kpi.work .num { color: #334155; }
  .taller-kpi.wait { border-color: #fed7aa; background: #fff7ed; border-left: 4px solid #c2410c; }
  .taller-kpi.wait .num { color: #c2410c; }
  .taller-kpi.ok { border-color: #bbf7d0; background: #f0fdf4; border-left: 4px solid #15803d; }
  .taller-kpi.ok .num { color: #15803d; }
  .taller-home-note { margin: 8px 0 0; color: #64748b; font-size: 0.78rem; line-height: 1.35; }
  .taller-board-filters { display: grid; gap: 8px; margin-bottom: 12px; }
  .taller-board-filters .search { margin: 0; }
  .taller-filter-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .taller-filter-chips button {
    width: auto; min-height: 42px; padding: 10px 14px; border-radius: 999px;
    font-size: 0.8rem; font-weight: 700; color: #cbd5e1;
    background: #111827; border: 1px solid #334155;
  }
  .taller-filter-chips button.on { background: #0f172a; color: #fff; border-color: #94a3b8; }
  .taller-sync-banner {
    background: #fff7ed; border: 1px solid #fdba74; color: #9a3412;
    border-radius: 14px; padding: 10px 12px; font-size: 0.82rem; margin-bottom: 10px; line-height: 1.35;
  }
  .taller-sync-banner strong { display: block; margin-bottom: 2px; }
  .taller-card {
    background: #1f2937; border-radius: 16px; padding: 14px 14px 12px; margin-bottom: 10px;
    border: 1px solid #334155; min-width: 0;
  }
  .taller-card.sync-err { border-color: #f87171; background: #7f1d1d; }
  body.rubro-taller #homeBody .hero-stat,
  body.rubro-taller #homeBody .kpis,
  body.rubro-taller #homeBody .card { display: none; }
  .wiz-card, .oil-block, .taller-section + .taller-chipgrid {
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  }
  #tallerIngresoBody label { font-weight: 650; color: #334155; margin-top: 2px; }
  #tallerIngresoBody input, #tallerIngresoBody textarea {
    border: 1px solid #cbd5e1; background: #fff;
  }
  #tallerIngresoBody input:focus, #tallerIngresoBody textarea:focus {
    outline: 2px solid #93c5fd; outline-offset: 1px; border-color: #60a5fa;
  }
  .taller-lookup-grid {
    display: grid; grid-template-columns: 1fr; gap: 10px; margin-bottom: 12px;
  }
  @media (min-width: 560px) {
    .taller-lookup-grid { grid-template-columns: 1fr 1fr; }
  }
  .taller-lookup-field { min-width: 0; }
  .taller-lookup-field .hint {
    margin: 4px 0 0; color: #64748b; font-size: 0.78rem; line-height: 1.35;
  }
  .taller-lookup-field .hint.ok { color: #15803d; }
  .taller-lookup-field .hint.warn { color: #b45309; }
  .taller-titular-card {
    margin: 0 0 12px; padding: 12px 14px; border-radius: 14px;
    border: 1px solid #86efac; background: #f0fdf4;
    border-left: 4px solid #15803d; min-width: 0;
  }
  .taller-titular-card.hidden { display: none; }
  .taller-titular-card .eyebrow {
    color: #64748b; font-size: 0.72rem; font-weight: 700;
    letter-spacing: 0.06em; text-transform: uppercase;
  }
  .taller-titular-card .name {
    margin-top: 4px; font-size: 1.05rem; font-weight: 800; color: #0f172a;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .taller-titular-card .meta {
    margin-top: 4px; color: #475569; font-size: 0.86rem;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .taller-vehicle-pick { margin: 0 0 12px; min-width: 0; }
  .taller-vehicle-pick.hidden { display: none; }
  .taller-vehicle-pick .lab {
    margin: 0 0 8px; font-weight: 700; color: #334155; font-size: 0.88rem;
  }
  .taller-vehicle-list { display: grid; gap: 8px; }
  .taller-vehicle-list button {
    display: grid; gap: 2px; text-align: left; min-width: 0; min-height: 52px;
    padding: 12px 14px; border-radius: 14px; border: 1px solid #cbd5e1;
    background: #fff; color: #0f172a;
  }
  .taller-vehicle-list button.on {
    border-color: #0f172a; box-shadow: inset 0 0 0 1px #0f172a; background: #f1f5f9;
  }
  .taller-vehicle-list .plate {
    font-weight: 800; letter-spacing: 0.04em; font-size: 0.98rem;
  }
  .taller-vehicle-list .sub {
    color: #64748b; font-size: 0.8rem;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .taller-vehicle-rest {
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px; min-width: 0;
  }
  .taller-vehicle-rest .span2 { grid-column: 1 / -1; }
  .taller-card .head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; min-width: 0; }
  .taller-card .plate { font-weight: 800; font-size: 1.12rem; color: #fff; letter-spacing: 0.02em; line-height: 1.2; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .taller-card .vehicle { color: #e2e8f0; font-size: 0.92rem; font-weight: 600; margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .taller-card .meta { color: #94a3b8; margin-top: 4px; font-size: 0.82rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .taller-card .row-meta { display: flex; flex-wrap: wrap; gap: 6px 10px; margin-top: 8px; color: #94a3b8; font-size: 0.78rem; }
  .taller-card .row-meta .ot { color: #e2e8f0; font-weight: 700; }
  .taller-card .next {
    margin-top: 10px; padding-top: 10px; border-top: 1px solid #334155;
    color: #e2e8f0; font-size: 0.84rem; font-weight: 600; line-height: 1.35;
  }
  .taller-card .next span { color: #94a3b8; font-weight: 600; }
  .hist-fiche { display: grid; gap: 12px; min-width: 0; }
  .hist-hero {
    background: #0f172a; color: #fff; border-radius: 18px; padding: 16px 14px 14px;
    border: 1px solid #1e293b; min-width: 0;
  }
  .hist-hero .plate { font-size: 1.35rem; font-weight: 800; letter-spacing: 0.04em; line-height: 1.15; }
  .hist-hero .veh { margin-top: 4px; color: #e2e8f0; font-weight: 650; font-size: 0.95rem; }
  .hist-hero .owner { margin-top: 8px; color: #94a3b8; font-size: 0.82rem; line-height: 1.35; }
  .hist-hero .facts {
    display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px;
  }
  .hist-hero .fact {
    background: #1e293b; color: #cbd5e1; border-radius: 999px; padding: 4px 10px;
    font-size: 0.72rem; font-weight: 700;
  }
  .hist-sec-title {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    margin: 4px 0 8px; font-size: 0.78rem; font-weight: 800; letter-spacing: 0.06em;
    text-transform: uppercase; color: #64748b;
  }
  .hist-sec-title .n { color: #94a3b8; font-variant-numeric: tabular-nums; }
  .hist-item {
    background: #1f2937; border-radius: 14px; padding: 12px 12px 10px; margin-bottom: 8px;
    border: 1px solid #334155; min-width: 0;
  }
  .hist-item .top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; min-width: 0; }
  .hist-item .code { font-weight: 800; color: #fff; font-size: 0.95rem; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hist-item .body { color: #e2e8f0; font-size: 0.86rem; font-weight: 600; margin-top: 4px; line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
  .hist-item .meta { color: #94a3b8; margin-top: 6px; font-size: 0.78rem; line-height: 1.35; }
  .hist-item .obs { margin-top: 8px; padding-top: 8px; border-top: 1px solid #334155; color: #cbd5e1; font-size: 0.78rem; line-height: 1.4; }
  .hist-kind {
    display: inline-block; border-radius: 999px; padding: 2px 9px; font-size: 0.68rem; font-weight: 800;
    letter-spacing: 0.02em; white-space: nowrap;
  }
  .hist-kind.peritaje { background: #1e3a5f; color: #bfdbfe; }
  .hist-kind.orden { background: #334155; color: #e2e8f0; }
  .hist-kind.reparacion { background: #14532d; color: #bbf7d0; }
  .hist-empty { color: #64748b; font-size: 0.82rem; margin: 0 0 8px; }
  .badge-ok { background: #14532d; color: #bbf7d0; }
  .badge-work { background: #334155; color: #e2e8f0; }
  .badge-wait { background: #7c2d12; color: #fed7aa; }
  .taller-chipgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  /* Una columna en celular: cada pieza ocupa el ancho y Izq/Der entran cómodos */
  .taller-comp-grid { display: grid; grid-template-columns: 1fr; gap: 8px; min-width: 0; }
  @media (min-width: 640px) {
    .taller-comp-grid { grid-template-columns: 1fr 1fr; }
  }
  .taller-chip {
    display: flex; align-items: center; gap: 8px; min-height: 44px;
    background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;
    padding: 10px 12px; color: #475569; font-size: 0.82rem; font-weight: 650;
    box-shadow: 0 1px 2px rgba(15,23,42,.03);
  }
  .taller-chip.on { border-color: #fca5a5; background: #fef2f2; color: #b91c1c; }
  .taller-chip input { width: 18px; height: 18px; accent-color: #dc2626; }
  .taller-comp-card {
    display: flex; flex-direction: column; gap: 8px; min-width: 0;
    background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;
    padding: 10px 12px; color: #475569; box-shadow: 0 1px 2px rgba(15,23,42,.03);
  }
  .taller-comp-card.on { border-color: #fca5a5; background: #fef2f2; color: #b91c1c; }
  .taller-comp-card .comp-name { font-size: 0.82rem; font-weight: 700; }
  .taller-comp-sides { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; min-width: 0; }
  .taller-comp-side {
    min-width: 0; min-height: 44px; padding: 8px 6px; border-radius: 10px; border: 1px solid #e2e8f0;
    background: #fff; color: #64748b; font-size: 0.8rem; font-weight: 750; line-height: 1.1;
  }
  .taller-comp-side.on { border-color: #fca5a5; background: #fee2e2; color: #b91c1c; }
  .taller-comp-side input { display: none; }
  .taller-section {
    margin: 16px 0 8px; font-weight: 800; color: var(--ink); font-size: 0.95rem; line-height: 1.25;
  }
  .taller-section .sub {
    display: block; margin-top: 2px; font-size: 0.74rem; font-weight: 550; color: var(--muted);
  }
  .wiz-group {
    background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px;
    padding: 12px; margin-bottom: 12px; min-width: 0;
    box-shadow: 0 1px 2px rgba(15,23,42,.04);
  }
  .wiz-group > .ttl {
    font-weight: 800; font-size: 0.8rem; letter-spacing: 0.04em; text-transform: uppercase;
    color: var(--ink); margin: 0 0 10px;
  }
  .wiz-group.found {
    border-left: 4px solid #15803d; background: #f0fdf4;
  }
  #tallerIngresoBody .note { margin: 0 0 10px; font-size: 0.78rem; line-height: 1.4; color: var(--muted); }
  #tallerIngresoBody label { margin-top: 8px; font-size: 0.8rem; font-weight: 650; color: var(--ink); }
  #tallerIngresoBody input, #tallerIngresoBody textarea { padding: 10px 12px; }
  #tallerIngresoBody textarea,
  .obs-field textarea {
    min-height: 88px; line-height: 1.45; resize: vertical; width: 100%; min-width: 0;
    border: 1px solid var(--field-border); border-radius: 12px; padding: 12px 14px;
    font-size: 16px; background: var(--field-bg); color: var(--ink);
    field-sizing: content;
  }
  .obs-field { margin: 12px 0 4px; min-width: 0; }
  .obs-field .obs-lab {
    display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 6px;
  }
  .obs-field .obs-lab span { font-size: 0.82rem; font-weight: 700; color: var(--ink); }
  .obs-field .obs-lab .cnt { font-size: 0.72rem; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
  .pct-block, .cond-card, .oil-block, .tire-block { padding: 12px; margin-bottom: 10px; border-radius: 12px; }
  .cond-card > .lab { font-weight: 750; font-size: 0.92rem; margin-bottom: 8px; color: var(--ink); }
  .pct-tone {
    display: inline-flex; align-items: center; gap: 4px; margin-top: 6px;
    font-size: 0.72rem; font-weight: 700; border-radius: 999px; padding: 2px 8px;
  }
  .pct-tone.ok { background: #dcfce7; color: #166534; }
  .pct-tone.warn { background: #fef3c7; color: #92400e; }
  .pct-tone.bad { background: #fee2e2; color: #991b1b; }
  .tablero-group {
    margin-bottom: 16px; padding: 12px; border-radius: 14px;
    background: var(--panel); border: 1px solid var(--panel-border);
    box-shadow: 0 1px 2px rgba(15,23,42,.04);
  }
  .tablero-group > .ttl {
    font-weight: 800; font-size: 0.95rem; letter-spacing: 0.01em; text-transform: none;
    color: var(--ink); margin: 0 0 4px; line-height: 1.25;
  }
  .tablero-group > .sub {
    color: var(--muted); font-size: 0.76rem; font-weight: 550; margin: 0 0 10px; line-height: 1.35;
  }
  .sum-block { padding: 12px; margin-bottom: 10px; border-radius: 14px; }
  .sum-block .sum-lead { font-size: 1.05rem; font-weight: 800; letter-spacing: 0.02em; margin-bottom: 4px; }
  .sum-block .sum-sub { color: var(--muted); font-size: 0.82rem; line-height: 1.4; margin-top: 2px; }
  .sum-block .sum-kv { display: grid; gap: 4px; margin-top: 8px; font-size: 0.82rem; }
  .sum-block .sum-kv div { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .sum-block .sum-kv b { font-weight: 700; color: var(--ink); }
  .sum-hero {
    background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px;
    padding: 14px 14px 12px; margin-bottom: 14px; color: var(--ink);
    box-shadow: 0 1px 2px rgba(15,23,42,.04);
  }
  .sum-hero .plate {
    font-size: 1.35rem; font-weight: 800; letter-spacing: 0.04em; line-height: 1.15;
    font-variant-numeric: tabular-nums; margin: 0 0 4px;
  }
  .sum-hero .meta { color: var(--muted); font-size: 0.84rem; line-height: 1.4; margin: 0; }
  .sum-hero .client {
    margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--panel-border);
    font-size: 0.9rem; font-weight: 700; line-height: 1.3;
  }
  .sum-hero .client-meta { color: var(--muted); font-size: 0.78rem; font-weight: 550; margin-top: 2px; line-height: 1.35; }
  .sum-sec { margin: 0 0 14px; min-width: 0; }
  .sum-sec-ttl {
    display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
    font-size: 0.82rem; font-weight: 800; letter-spacing: 0.02em; margin: 0 0 8px; color: var(--ink);
  }
  .sum-sec-ttl .n { font-variant-numeric: tabular-nums; color: var(--muted); font-weight: 700; }
  .sum-sec.urgent .sum-sec-ttl { color: #991b1b; }
  .sum-sec.warn-sec .sum-sec-ttl { color: #92400e; }
  .sum-sec.ok-sec .sum-sec-ttl { color: #166534; }
  .sum-sec.mute-sec .sum-sec-ttl { color: #475569; }
  .sum-list { display: grid; gap: 6px; min-width: 0; }
  .sum-row {
    display: flex; align-items: flex-start; gap: 10px; width: 100%; min-width: 0;
    min-height: 44px; padding: 10px 12px; border-radius: 12px; text-align: left;
    border: 1px solid var(--panel-border); background: var(--panel); color: var(--ink);
    font-size: 0.84rem; font-weight: 650; line-height: 1.3; touch-action: manipulation;
  }
  .sum-row .dot {
    width: 8px; height: 8px; border-radius: 999px; margin-top: 6px; flex-shrink: 0; background: #94a3b8;
  }
  .sum-row.ok .dot { background: #16a34a; }
  .sum-row.warn .dot { background: #d97706; }
  .sum-row.bad .dot { background: #dc2626; }
  .sum-row.mute .dot { background: #94a3b8; }
  .sum-row.ok { background: #f0fdf4; border-color: #bbf7d0; }
  .sum-row.warn { background: #fffbeb; border-color: #fde68a; }
  .sum-row.bad { background: #fef2f2; border-color: #fecaca; }
  .sum-row.mute { background: #f8fafc; border-color: #e2e8f0; }
  .sum-row .txt { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .sum-row .go { flex-shrink: 0; font-size: 0.72rem; font-weight: 700; color: #2563eb; margin-top: 2px; }
  .sum-kv-card {
    background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px;
    padding: 12px; margin-bottom: 10px; color: var(--ink);
  }
  .sum-kv-card h4 { margin: 0 0 8px; font-size: 0.88rem; font-weight: 800; }
  .sum-kv-card .sum-sub { color: var(--muted); font-size: 0.82rem; line-height: 1.4; margin: 0 0 4px; }
  @media (prefers-color-scheme: dark) {
    .sum-sec.urgent .sum-sec-ttl { color: #fecaca; }
    .sum-sec.warn-sec .sum-sec-ttl { color: #fde68a; }
    .sum-sec.ok-sec .sum-sec-ttl { color: #bbf7d0; }
    .sum-sec.mute-sec .sum-sec-ttl { color: #94a3b8; }
    .sum-row.ok { background: #14532d; border-color: #166534; color: #bbf7d0; }
    .sum-row.warn { background: #422006; border-color: #92400e; color: #fde68a; }
    .sum-row.bad { background: #450a0a; border-color: #991b1b; color: #fecaca; }
    .sum-row.mute { background: #1e293b; border-color: #334155; color: #e2e8f0; }
    .sum-row .go { color: #93c5fd; }
    .wiz-group.found { background: #14532d; border-left-color: #86efac; }
    .pct-tone.ok { background: #14532d; color: #bbf7d0; }
    .pct-tone.warn { background: #78350f; color: #fde68a; }
    .pct-tone.bad { background: #7f1d1d; color: #fecaca; }
  }
  .taller-toggle { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; border-top: 1px solid #334155; }
  .taller-toggle:first-of-type { border-top: 0; }
  .pct-block { background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px; padding: 12px; margin-bottom: 10px; box-shadow: 0 1px 2px rgba(15,23,42,.04); color: var(--ink); }
  .pct-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--ink); font-size: 0.9rem; font-weight: 650; }
  .pct-head .pct-val { color: var(--muted); font-variant-numeric: tabular-nums; font-weight: 700; }
  .pct-fill { height: 10px; border-radius: 999px; background: #e2e8f0; overflow: hidden; margin: 10px 0 8px; }
  .pct-fill > i { display: block; height: 100%; border-radius: 999px; background: #22c55e; }
  .pct-fill.warn > i { background: #f59e0b; }
  .pct-fill.bad > i { background: #ef4444; }
  .pct-chips { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
  .pct-chips button {
    min-height: 44px; padding: 8px 2px; border-radius: 10px; font-size: 0.78rem; font-weight: 750;
    font-variant-numeric: tabular-nums; background: #f8fafc; color: #64748b; border: 1px solid #e2e8f0;
    touch-action: manipulation;
  }
  .pct-chips button.on { background: #0f172a; color: #fff; border-color: #0f172a; }
  .pct-block input[type=range] { width: 100%; accent-color: #22c55e; }
  .chip-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
  @media (min-width: 420px) { .chip-row.cols-4, .chip-row.cols-5 { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .chip-row.flex-wrap { display: flex; flex-wrap: wrap; }
  .chip-row button {
    width: 100%; min-height: 44px; padding: 10px 10px; border-radius: 12px; font-size: 0.8rem; font-weight: 700;
    background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; touch-action: manipulation;
  }
  .chip-row.flex-wrap button { width: auto; }
  .chip-row button.on { background: #0f172a; color: #fff; border-color: #0f172a; box-shadow: none; }
  .chip-row button.on.ok { background: #dcfce7; color: #166534; border-color: #86efac; }
  .chip-row button.on.warn { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
  .chip-row button.on.bad { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }
  .cond-card {
    background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px; padding: 12px; margin-bottom: 10px; min-width: 0; color: var(--ink);
  }
  .oil-block { background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px; padding: 12px; margin-bottom: 10px; box-shadow: 0 1px 2px rgba(15,23,42,.04); color: var(--ink); }
  .oil-block .lab { color: var(--ink); font-weight: 650; font-size: 0.9rem; }
  .oil-block .val { color: #64748b; font-size: 0.78rem; margin-top: 4px; }
  .oil-track { height: 12px; border-radius: 999px; background: #e2e8f0; overflow: hidden; margin: 10px 0; }
  .oil-track > i { display: block; height: 100%; border-radius: 999px; }
  .oil-grid {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px;
  }
  @media (min-width: 480px) {
    .oil-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  }
  .oil-grid button {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    min-height: 56px; padding: 10px 4px; border-radius: 12px; font-size: 0.72rem; color: #475569; font-weight: 700;
    background: #f8fafc; border: 1px solid #e2e8f0; touch-action: manipulation;
  }
  .oil-grid button.on { border-color: #0f172a; box-shadow: 0 0 0 2px rgba(15,23,42,.12); background: #fff; }
  .oil-swatch { width: 100%; max-width: 28px; height: 18px; border-radius: 6px; border: 1px solid rgba(0,0,0,.35); }
  .badge-soft { display: inline-block; border-radius: 999px; padding: 2px 10px; font-size: 0.75rem; background: #334155; color: #e2e8f0; }
  .badge-warn { background: #78350f; color: #fde68a; }
  .taller-wiz-progress {
    position: fixed; left: 50%; transform: translateX(-50%);
    top: var(--bar); z-index: 28;
    width: min(640px, 100%);
    box-sizing: border-box;
    margin: 0; padding: 8px 12px 10px;
    border-radius: 0 0 14px 14px;
    background: var(--panel); border: 1px solid var(--panel-border); border-top: 0;
    box-shadow: 0 6px 16px rgba(15,23,42,.08);
  }
  .taller-wiz-progress.hidden { display: none; }
  .taller-wiz-progress .wiz-meta {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; min-width: 0;
  }
  .taller-wiz-progress .wiz-meta strong {
    font-size: 0.88rem; font-weight: 750; color: var(--ink); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .taller-wiz-progress .wiz-meta span { flex-shrink: 0; font-size: 0.72rem; font-weight: 650; color: var(--muted); font-variant-numeric: tabular-nums; }
  .taller-wiz-progress .wiz-track { display: flex; align-items: center; gap: 3px; min-width: 0; }
  .taller-wiz-progress button {
    flex: 1; min-width: 0; min-height: 32px; padding: 0; border-radius: 9px; font-size: 0.68rem; font-weight: 750;
    background: #f1f5f9; color: #64748b; line-height: 1;
  }
  .taller-wiz-progress button .n {
    display: inline-flex; width: 18px; height: 18px; align-items: center; justify-content: center;
    border-radius: 999px; font-size: 0.62rem; background: rgba(15,23,42,.06);
  }
  .taller-wiz-progress button.on { background: #0f172a; color: #fff; }
  .taller-wiz-progress button.on .n { background: rgba(255,255,255,.18); }
  .taller-wiz-progress button.done { background: #dcfce7; color: #166534; }
  .taller-wiz-progress button.done .n { background: rgba(22,101,52,.12); }
  .taller-wiz-progress .wiz-seg {
    display: none; width: 6px; height: 2px; border-radius: 999px; background: #e2e8f0; flex-shrink: 0;
  }
  @media (min-width: 480px) {
    .taller-wiz-progress .wiz-seg { display: block; }
    .taller-wiz-progress .wiz-seg.done { background: #22c55e; }
  }
  .taller-wiz-head { display: none; }
  .taller-wiz-actions {
    display: grid; grid-template-columns: auto auto 1fr; gap: 6px; align-items: stretch;
    position: fixed; z-index: 24;
    left: 50%; transform: translateX(-50%);
    width: min(640px, calc(100% - 16px));
    bottom: var(--taller-tabbar-stack);
    box-sizing: border-box;
    background: color-mix(in srgb, var(--bg) 92%, transparent);
    backdrop-filter: blur(8px);
    border: 1px solid var(--panel-border);
    border-radius: 14px;
    padding: 8px;
    margin: 0 0 6px;
    box-shadow: 0 -4px 20px rgba(15, 23, 42, 0.1);
  }
  .taller-wiz-actions .span2 { grid-column: auto; }
  .taller-wiz-actions button { min-height: 44px; font-size: 0.86rem; font-weight: 650; }
  .taller-wiz-actions .ghost {
    background: var(--panel); color: var(--ink); border: 1px solid var(--panel-border);
    min-width: 0; padding: 0 12px; font-size: 0.82rem;
  }
  .taller-wiz-actions .primary {
    min-height: 44px; font-size: 0.92rem; font-weight: 750; border-radius: 12px;
  }
  @supports not (background: color-mix(in srgb, white 50%, transparent)) {
    .taller-wiz-actions { background: var(--bg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .taller-wiz-progress button, .inv-card, .cond-card, .body-kind-row button { transition: none !important; }
  }
  /* Dark: contraste del wizard (prefers-color-scheme) */
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0b1220;
      --ink: #e2e8f0;
      --muted: #94a3b8;
      --panel: #111827;
      --panel-border: #334155;
      --field-bg: #0f172a;
      --field-border: #475569;
    }
    body { background: var(--bg); color: var(--ink); }
    .card, .wiz-card, .pct-block, .tire-block, .cond-card, .oil-block,
    .sum-block, .body-map-card, .body-mark-edit, .draft-banner,
    .taller-titular-card, .taller-vehicle-list button {
      background: var(--panel); border-color: var(--panel-border); color: var(--ink);
      box-shadow: none;
    }
    .taller-wiz-progress button { background: #1e293b; color: #94a3b8; }
    .taller-wiz-progress button.on { background: #f8fafc; color: #0f172a; }
    .taller-wiz-progress button.done { background: #14532d; color: #bbf7d0; }
    .taller-wiz-actions .ghost { background: #1e293b; color: #e2e8f0; border-color: #334155; }
    #tallerIngresoBody label { color: #cbd5e1; }
    #tallerIngresoBody input, #tallerIngresoBody textarea,
    input, textarea {
      background: var(--field-bg); border-color: var(--field-border); color: var(--ink);
    }
    .note, .hint, .taller-section, .body-map-card .lab { color: var(--muted); }
    .taller-section { color: #e2e8f0; }
    .pct-chips button, .chip-row button, .body-kind-row button, .oil-grid button, .inv-card {
      background: #1e293b; border-color: #334155; color: #94a3b8;
    }
    .pct-chips button.on, .chip-row button.on { background: #f8fafc; color: #0f172a; border-color: #f8fafc; }
    .chip-row button.on.ok { background: #14532d; color: #bbf7d0; border-color: #166534; }
    .chip-row button.on.warn { background: #78350f; color: #fde68a; border-color: #92400e; }
    .chip-row button.on.bad { background: #7f1d1d; color: #fecaca; border-color: #991b1b; }
    .inv-card.presente { background: #14532d; border-color: #166534; color: #bbf7d0; }
    .inv-card.faltante { background: #7f1d1d; border-color: #991b1b; color: #fecaca; }
    .inv-card .name { color: inherit; }
    .sum-pill.ok { background: #14532d; color: #bbf7d0; }
    .sum-pill.warn { background: #78350f; color: #fde68a; }
    .sum-pill.bad { background: #7f1d1d; color: #fecaca; }
    .sum-pill.mute { background: #1e293b; color: #94a3b8; }
    .draft-banner { background: #422006; border-color: #92400e; color: #fde68a; }
    .body-map-card { background: #0f172a; border-color: #475569; }
    .body-map-card svg { color: #cbd5e1; }
    .body-map-card svg .bm-glass { fill: transparent; }
    .body-mark-list li { background: #1e293b; border-color: #334155; color: #e2e8f0; }
    .body-mark-list li.on { border-color: #60a5fa; background: #1e3a5f; }
    .body-mark-edit { background: #111827; border-color: #334155; }
    .obs-field .obs-lab span { color: #e2e8f0; }
    .tablero-group { background: var(--panel); border-color: var(--panel-border); }
    .tablero-group > .ttl { color: #f1f5f9; }
    .tablero-group > .sub { color: #94a3b8; }
    .pct-head, .tire-block .ttl, .cond-card > .lab, .oil-block > .lab { color: #f1f5f9 !important; }
    .pct-head .pct-val, .tire-block .ttl .tabular, .tire-block .sub, .tire-faults .lab { color: #94a3b8 !important; }
    .fuel-digital { background: rgba(255,255,255,.08); }
    .fuel-digital .fill { background: #22c55e; }
    .fuel-meta button.on { border-color: #f8fafc; background: #f8fafc; color: #0f172a; }
    .fuel-analog { color: #e2e8f0; }
    .pct-fill { background: #334155; }
    .taller-chip { background: #1e293b; border-color: #334155; color: #94a3b8; }
    .taller-chip.on { background: #7f1d1d; border-color: #fca5a5; color: #fecaca; }
    .taller-comp-card { background: #1e293b; border-color: #334155; color: #94a3b8; }
    .taller-comp-card.on { background: #7f1d1d; border-color: #fca5a5; color: #fecaca; }
    .taller-comp-side { background: #0f172a; border-color: #334155; color: #94a3b8; }
    .taller-comp-side.on { background: #7f1d1d; border-color: #fca5a5; color: #fecaca; }
    .taller-lookup-field .hint.ok { color: #86efac; }
    .taller-titular-card { border-color: #166534; border-left-color: #86efac; background: #14532d; color: #bbf7d0; }
    .taller-titular-card .name { color: #f0fdf4; }
    .taller-titular-card .meta, .taller-titular-card .eyebrow { color: #86efac; }
    .taller-vehicle-list button.on { background: #1e293b; border-color: #93c5fd; box-shadow: inset 0 0 0 1px #93c5fd; }
  }
  .wiz-card {
    background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px;
    padding: 12px; margin-bottom: 10px; color: var(--ink); box-shadow: 0 1px 2px rgba(15,23,42,.04);
  }
  .wiz-card .ttl { font-weight: 750; font-size: 0.92rem; margin-bottom: 8px; line-height: 1.25; }
  .wiz-card .hint { color: var(--muted); font-size: 0.78rem; margin-top: 6px; }
  .taller-tog-list { display: grid; gap: 0; min-width: 0; }
  .taller-tog-row {
    padding: 12px 0; border-top: 1px solid var(--panel-border); min-width: 0;
  }
  .taller-tog-row:first-child { border-top: 0; padding-top: 2px; }
  .taller-tog-row .lab {
    font-weight: 750; font-size: 0.88rem; color: var(--ink); margin: 0 0 8px; line-height: 1.25;
  }
  .taller-seg {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; min-width: 0;
    border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #f1f5f9;
  }
  .taller-seg button {
    min-height: 48px; min-width: 0; margin: 0; padding: 8px 4px; border: 0; border-radius: 0;
    border-right: 1px solid #e2e8f0; background: transparent; color: #64748b;
    font-size: 0.78rem; font-weight: 750; line-height: 1.15; touch-action: manipulation;
  }
  .taller-seg button:last-child { border-right: 0; }
  .taller-seg button.on { background: #0f172a; color: #fff; }
  .taller-seg button.on.ok { background: #dcfce7; color: #166534; }
  .taller-seg button.on.bad { background: #fee2e2; color: #991b1b; }
  .taller-abs-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; min-width: 0;
  }
  .taller-abs-grid button {
    min-height: 48px; padding: 10px 8px; border-radius: 12px; font-size: 0.84rem; font-weight: 750;
    background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; touch-action: manipulation;
  }
  .taller-abs-grid button.on { background: #0f172a; color: #fff; border-color: #0f172a; }
  .taller-abs-grid button.on.ok { background: #dcfce7; color: #166534; border-color: #86efac; }
  .taller-abs-grid button.on.warn { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
  .taller-abs-grid button.on.bad { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }
  .taller-abs-grid button.span2 { grid-column: 1 / -1; }
  .taller-llantas { margin-bottom: 10px; min-width: 0; }
  .taller-llantas .lab { font-weight: 750; font-size: 0.88rem; color: var(--ink); margin: 0 0 8px; }
  .tablero-group .tire-block {
    background: transparent; border: 0; border-top: 1px solid var(--panel-border);
    border-radius: 0; box-shadow: none; padding: 12px 0; margin: 0;
  }
  .tablero-group .tire-block:first-of-type { border-top: 0; padding-top: 4px; }
  .tire-fault-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; min-width: 0;
  }
  .tire-fault-grid button {
    min-height: 44px; padding: 8px 6px; border-radius: 12px; font-size: 0.74rem; font-weight: 700;
    background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; touch-action: manipulation;
  }
  .tire-fault-grid button.on { background: #0f172a; color: #fff; border-color: #0f172a; }
  .tire-fault-grid button.on.bad { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }
  .taller-spare-btn {
    min-height: 44px; width: 100%; margin: 0 0 8px; padding: 10px 12px; border-radius: 12px;
    border: 1px dashed #cbd5e1; background: #f8fafc; color: #334155; font-weight: 700; font-size: 0.82rem;
  }
  .taller-spare-btn.on { border-style: solid; border-color: #0f172a; background: #0f172a; color: #fff; }
  .taller-inv-list { display: grid; gap: 0; min-width: 0; }
  .taller-inv-row {
    padding: 12px 0; border-top: 1px solid var(--panel-border); min-width: 0;
  }
  .taller-inv-row:first-child { border-top: 0; padding-top: 2px; }
  .taller-inv-row .lab {
    display: flex; align-items: center; gap: 8px; font-weight: 750; font-size: 0.88rem;
    color: var(--ink); margin: 0 0 8px; line-height: 1.25; min-width: 0;
  }
  .taller-inv-row .lab svg { width: 18px; height: 18px; flex-shrink: 0; stroke: currentColor; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; color: var(--muted); }
  @media (prefers-color-scheme: dark) {
    .taller-seg { background: #0f172a; border-color: #334155; }
    .taller-seg button { color: #94a3b8; border-right-color: #334155; }
    .taller-seg button.on { background: #f8fafc; color: #0f172a; }
    .taller-seg button.on.ok { background: #14532d; color: #bbf7d0; }
    .taller-seg button.on.bad { background: #7f1d1d; color: #fecaca; }
    .taller-abs-grid button { background: #0f172a; border-color: #334155; color: #94a3b8; }
    .taller-abs-grid button.on { background: #f8fafc; color: #0f172a; border-color: #f8fafc; }
    .taller-abs-grid button.on.ok { background: #14532d; color: #bbf7d0; border-color: #166534; }
    .taller-abs-grid button.on.warn { background: #78350f; color: #fde68a; border-color: #92400e; }
    .taller-abs-grid button.on.bad { background: #7f1d1d; color: #fecaca; border-color: #991b1b; }
    .tire-fault-grid button { background: #0f172a; border-color: #334155; color: #94a3b8; }
    .tire-fault-grid button.on { background: #f8fafc; color: #0f172a; border-color: #f8fafc; }
    .tire-fault-grid button.on.bad { background: #7f1d1d; color: #fecaca; border-color: #991b1b; }
    .taller-spare-btn { background: #0f172a; border-color: #475569; color: #94a3b8; }
    .taller-spare-btn.on { background: #f8fafc; color: #0f172a; border-color: #f8fafc; }
  }
  .sum-cta {
    margin: 12px 0 4px; padding: 12px 14px; border-radius: 14px;
    background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a;
    font-size: 0.84rem; font-weight: 650; line-height: 1.4;
  }
  @media (prefers-color-scheme: dark) {
    .sum-cta { background: #1e3a8a; border-color: #1d4ed8; color: #dbeafe; }
    .sum-pill.ok { background: #14532d; color: #bbf7d0; }
    .sum-pill.warn { background: #78350f; color: #fde68a; }
    .sum-pill.bad { background: #7f1d1d; color: #fecaca; }
    .sum-pill.mute { background: #1e293b; color: #94a3b8; }
  }
  .sum-block { background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px; padding: 12px; margin-bottom: 10px; color: var(--ink); }
  .sum-block h4 { margin: 0 0 8px; font-size: 0.9rem; }
  .draft-banner {
    background: #fffbeb; border: 1px solid #fde68a; color: #92400e;
    border-radius: 12px; padding: 10px 12px; font-size: 0.82rem; margin-bottom: 10px;
  }
  /* Los sliders de desgaste (.pct-slider) deben verse y responder al dedo */
  .tire-block { background: var(--panel); border: 1px solid var(--panel-border); border-radius: 14px; padding: 12px; margin-bottom: 10px; min-width: 0; box-shadow: 0 1px 2px rgba(15,23,42,.04); color: var(--ink); }
  .tire-block .ttl { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--ink); font-weight: 700; font-size: 0.9rem; }
  .tire-block .ttl .tabular { color: var(--muted); font-variant-numeric: tabular-nums; }
  .tire-block .sub { color: var(--muted); font-size: 0.72rem; font-weight: 500; }
  .tire-faults { margin-top: 8px; }
  .tire-faults .lab { color: var(--muted); font-size: 0.72rem; margin-bottom: 4px; font-weight: 650; }
  .body-kind-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin: 8px 0 10px; }
  @media (min-width: 480px) { .body-kind-row { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
  .body-kind-row button {
    min-height: 44px; padding: 6px 4px; border-radius: 12px; font-size: 0.68rem; font-weight: 700;
    background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; line-height: 1.15;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  }
  .body-kind-row button .g { font-size: 0.95rem; line-height: 1; }
  .body-kind-row button.on { border-color: #0f172a; background: #0f172a; color: #fff; }
  .body-map-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; min-width: 0; }
  @media (min-width: 520px) {
    .body-map-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  .body-map-card {
    background: var(--field-bg); border: 1px solid var(--panel-border); border-radius: 14px; padding: 8px; min-width: 0; color: var(--ink);
    box-shadow: none;
  }
  .body-map-card .lab { text-align: center; font-size: 0.74rem; font-weight: 750; color: var(--muted); margin-bottom: 4px; }
  .body-map-card svg {
    display: block; width: 100%; height: auto; color: var(--ink);
    touch-action: manipulation; cursor: crosshair; -webkit-tap-highlight-color: transparent; pointer-events: auto;
  }
  .body-map-card svg .bm-glass { fill: transparent; }
  .body-map-card svg * { pointer-events: none; }
  .body-map-card svg [data-mark-id],
  .body-map-card svg [data-mark-id] * { pointer-events: auto; cursor: pointer; }
  .fuel-gauge-wrap { margin-bottom: 10px; min-width: 0; }
  .fuel-gauge-toggle {
    display: inline-flex; gap: 4px; padding: 3px; border-radius: 12px;
    border: 1px solid var(--panel-border); background: var(--field-bg); margin: 6px 0 10px;
  }
  .fuel-gauge-toggle button {
    border: 0; background: transparent; color: var(--muted); font-size: 0.72rem; font-weight: 700;
    padding: 8px 10px; border-radius: 10px; min-height: 40px;
  }
  .fuel-gauge-toggle button.on { background: var(--panel); color: var(--ink); box-shadow: 0 1px 2px rgba(15,23,42,.08); }
  .fuel-analog {
    display: block; width: 100%; max-width: 240px; margin: 0 auto; touch-action: none; user-select: none;
    color: var(--ink); overflow: visible;
  }
  /* La aguja usa transform SVG (rotate cx cy); no CSS — el origin en px rompe al escalar el viewBox */
  .fuel-analog .fuel-needle line {
    transition: opacity 0.15s ease-out;
  }
  @media (prefers-reduced-motion: reduce) {
    .fuel-analog .fuel-needle line { transition: none; }
  }
  .fuel-digital {
    position: relative; height: 40px; border-radius: 10px; border: 1px solid var(--panel-border);
    background: rgba(15,23,42,.08); overflow: hidden; touch-action: none; user-select: none;
  }
  .fuel-digital .reserve { position: absolute; inset: 0 auto 0 0; width: 12%; background: rgba(220,38,38,.35); pointer-events: none; }
  .fuel-digital .segs { position: absolute; inset: 0; display: flex; pointer-events: none; }
  .fuel-digital .segs i { flex: 1; min-width: 0; border-right: 1px solid rgba(255,255,255,.35); }
  .fuel-digital .segs i:last-child { border-right: 0; }
  .fuel-digital .fill {
    position: absolute; left: 4px; top: 4px; bottom: 4px; border-radius: 6px;
    background: #16a34a; pointer-events: none; transition: width 0.15s ease-out;
  }
  .fuel-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
  .fuel-meta .lab { font-size: 0.78rem; color: var(--muted); font-variant-numeric: tabular-nums; }
  .fuel-meta button {
    border: 1px solid var(--panel-border); background: var(--field-bg); color: var(--muted);
    border-radius: 999px; padding: 6px 12px; font-size: 0.72rem; font-weight: 700; min-height: 36px;
  }
  .fuel-meta button.on { border-color: #0f172a; background: #0f172a; color: #fff; }
  .body-mark-counts { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 8px; }
  .body-mark-counts span {
    display: inline-flex; align-items: center; gap: 4px; border-radius: 8px; padding: 4px 8px;
    font-size: 0.7rem; font-weight: 700; border: 1px solid #e2e8f0; background: #f8fafc; color: #475569;
  }
  .body-mark-edit {
    background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px; margin-top: 8px; min-width: 0;
  }
  .body-mark-edit .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
  .body-mark-list { margin: 8px 0 0; padding: 0; list-style: none; }
  .body-mark-list li { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; padding: 8px 10px; margin-bottom: 6px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; color: #0f172a; font-size: 0.78rem; }
  .body-mark-list li.on { border-color: #2563eb; background: #eff6ff; }
  .body-mark-list button { width: auto; min-height: 36px; padding: 6px 10px; background: transparent; color: #dc2626; border: 0; font-size: 0.75rem; }
  .inv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 6px 0 10px; min-width: 0; }
  @media (min-width: 480px) { .inv-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .inv-card {
    min-height: 72px; padding: 10px; border-radius: 14px; text-align: left;
    border: 1px solid #e2e8f0; background: #f8fafc; color: #64748b;
    display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 0;
  }
  .inv-card svg { width: 18px; height: 18px; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .inv-card .name { font-size: 0.78rem; font-weight: 700; color: #0f172a; line-height: 1.2; }
  .inv-card .st { font-size: 0.68rem; font-weight: 650; }
  .inv-card.presente { background: #f0fdf4; border-color: #86efac; color: #15803d; }
  .inv-card.faltante { background: #fef2f2; border-color: #fca5a5; color: #b91c1c; }
  .inv-card.presente .name, .inv-card.faltante .name { color: inherit; }
  .cart-top { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
  .cart-top h2 { flex: 1; margin: 0; text-align: center; font-size: 1.15rem; }
  .cart-top button { width: 40px; height: 40px; padding: 0; background: transparent; color: #fff; display: grid; place-items: center; }
  #cartClear { width: auto; padding: 0 8px; font-size: 0.85rem; }
  .cart-card { background: #1f2937; border-radius: 16px; padding: 12px; margin-bottom: 12px; min-width: 0; }
  .cart-line { display: flex; align-items: center; gap: 8px; padding: 10px 0; border-top: 1px solid #334155; min-width: 0; }
  .cart-line:first-child { border-top: 0; }
  .cart-line .grow { flex: 1; min-width: 0; }
  .cart-line .name { color: #fff; }
  .cart-line .meta { color: #94a3b8; }
  .qtybox { display: flex; align-items: center; gap: 6px; background: #111827; border-radius: 12px; padding: 2px; }
  .qtybox button { width: 32px; height: 32px; padding: 0; background: transparent; color: #fb923c; }
  .qtybox span { min-width: 1.2rem; text-align: center; font-weight: 700; }
  .sum { display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; color: #cbd5e1; }
  .sum.big { color: #fff; font-size: 1.35rem; font-weight: 750; }
  .pays { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .pays button { background: #111827; color: #cbd5e1; border-radius: 14px; padding: 10px 4px; font-size: 0.72rem; }
  .pays button.on { background: transparent; color: #fb923c; box-shadow: inset 0 0 0 2px #f97316; }
  .chips { display: flex; gap: 8px; flex-wrap: wrap; }
  .chips button { width: auto; background: #111827; color: #e5e7eb; border-radius: 999px; padding: 8px 12px; }
  .payrow { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.4fr); gap: 8px; }
  .payrow .ghost { background: #1f2937; color: #fff; }
  .cobrar { background: #f97316; color: #fff; box-shadow: 0 8px 18px rgba(249, 115, 22, 0.35); }
  .daynav { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
  .statuses { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .statuses button { width: auto; padding: 8px 10px; font-size: 0.78rem; background: #e8eef6; color: #0f2744; }
  .statuses button.on { background: #1d4ed8; color: #fff; }
  .who { color: #475569; font-size: 0.9rem; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .badge-web { display: inline-block; background: #dbeafe; color: #1e3a8a; border-radius: 999px; padding: 2px 8px; font-size: 0.72rem; font-weight: 700; margin-left: 6px; vertical-align: 1px; }
</style>
</head>
<body>
<header>
  <button type="button" id="menuBtn" class="menu" aria-label="Menú"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <h1 id="screenTitle">Inicio</h1>
  <span class="mark"><img src="/apple-touch-icon.png" alt="WalQo" /></span>
</header>
<div id="backdrop" class="backdrop hidden"></div>
<nav id="drawer" class="drawer hidden">
  <p id="shop" class="drawer-shop"></p>
  <button type="button" data-go="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5"/><path d="M6 10v9h12v-9"/></svg>Inicio</button>
  <div class="sec">NEGOCIO</div>
  <button type="button" data-go="sell"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/><path d="M3 4h2l2.2 11h11.3l1.8-8H7"/></svg>Vender</button>
  <button type="button" data-go="products"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5 12 12 4 7.5z"/><path d="M4 7.5V16.5L12 21l8-4.5V7.5"/><path d="M12 12v9"/></svg>Inventario</button>
  <button type="button" data-go="reports"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15v-4"/><path d="M12 15V8"/><path d="M16 15v-6"/></svg>Reportes</button>
  <button type="button" id="drawerTurnos" class="hidden" data-go="turnos"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>Turnos</button>
  <div id="drawerTallerSec" class="hidden">
    <div class="sec">TALLER</div>
    <button type="button" data-go="taller-hist"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>Historial</button>
    <button type="button" data-go="taller-board"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6v14H4zM14 5h6v8h-6zM14 15h6v4h-6z"/></svg>Tablero</button>
    <button type="button" data-go="taller-ingreso"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Nuevo ingreso</button>
  </div>
  <button type="button" id="drawerLeave" class="quiet">Salir de este celular</button>
</nav>
<main>
  <section id="login" class="card">
    <p class="note">En la compu, entrá a Configuración → App del celular y copiá el código.</p>
    <label for="code" style="margin-top:12px">Código</label>
    <input id="code" inputmode="text" autocapitalize="characters" autocomplete="off" maxlength="8" placeholder="Ej. K7MQ2P" />
    <button class="primary" id="enter" style="margin-top:12px">Entrar</button>
    <p id="loginErr" class="err"></p>
  </section>
  <section id="app" class="hidden">
    <div id="iosInstall" class="card install-card hidden">
      <strong>Dejar WalQo en el inicio</strong>
      <p class="note">Chrome en el iPhone no puede guardar la página. Este botón instala el ícono, como una app.</p>
      <a id="iosGo" class="primary install" href="/instalar">Instalar en el iPhone</a>
      <p class="note">Cuando diga Perfil descargado, tocá Cerrar. Después abrí Configuración, General, VPN y gestión de dispositivos, WalQo e Instalar. Si dice que no está firmado, es de tu comercio: instalalo igual.</p>
    </div>
    <button type="button" id="install" class="primary install hidden">Instalar en el celular</button>
    <div id="homeView">
      <div id="turnosEntry" class="hidden" style="margin-bottom:12px">
        <button type="button" class="primary" data-go="turnos">Turnos de hoy</button>
      </div>
      <div id="tallerEntry" class="taller-actions hidden">
        <button type="button" class="primary" data-go="taller-ingreso">+ Nuevo ingreso / peritaje</button>
        <div class="row">
          <button type="button" class="ghost" data-go="taller-board">Tablero</button>
          <button type="button" class="ghost" data-go="taller-hist">Historial</button>
        </div>
        <div id="tallerHomeStats"></div>
      </div>
      <div id="homeBody"></div>
    </div>
    <div id="tallerHistView" class="hidden">
      <p class="note">Ficha por patente: vehículo, cliente, peritajes y órdenes.</p>
      <div class="search">
        <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
        <input id="tallerPlateQ" placeholder="Ingresá patente" autocapitalize="characters" aria-label="Patente" />
      </div>
      <button type="button" class="primary" id="tallerHistBtn" style="margin-top:10px;min-height:52px">Buscar ficha</button>
      <div id="tallerHistBody" style="margin-top:14px"></div>
    </div>
    <div id="tallerBoardView" class="hidden">
      <p class="note">Autos en el taller. Se actualiza con la PC abierta.</p>
      <div class="taller-board-filters">
        <div class="search">
          <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
          <input id="tallerBoardQ" placeholder="Patente, cliente u OT" autocapitalize="characters" />
        </div>
        <div class="taller-filter-chips" id="tallerBoardStatusFilters" role="group" aria-label="Filtrar por estado"></div>
      </div>
      <div id="tallerBoardBody"></div>
    </div>
    <div id="tallerIngresoView" class="hidden">
      <div id="tallerDraftBanner" class="draft-banner hidden"></div>
      <div id="tallerIngresoBody"></div>
      <p id="tallerSaveErr" class="err"></p>
    </div>
    <!-- Chrome fijo fuera del view: progress + acciones anclados al viewport -->
    <div id="tallerWizardProgress" class="taller-wiz-progress hidden" aria-label="Progreso del peritaje"></div>
    <div id="tallerWizardActions" class="taller-wiz-actions hidden"></div>
    <div id="turnosView" class="hidden">
      <div class="daynav">
        <button type="button" id="turnosPrev" class="ghost">Anterior</button>
        <button type="button" id="turnosToday" class="ghost">Hoy</button>
        <button type="button" id="turnosNext" class="ghost">Siguiente</button>
      </div>
      <p id="turnosDate" class="note"></p>
      <p class="note">Las reservas de la web quedan guardadas aunque la compu esté cerrada. Cuando WalQo está abierto, entran a la agenda.</p>
      <div id="turnosBody"></div>
    </div>
    <div id="sellView" class="hidden">
      <button type="button" id="openCart" class="cartfab" aria-label="Abrir carrito">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/><path d="M3 4h2l2.2 11h11.3l1.8-8H7"/></svg>
        <span id="cartCount" class="badge hidden">0</span>
        <strong id="cartPreview" class="hidden">$ 0,00</strong>
      </button>
      <div class="search">
        <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
        <input id="sellQ" placeholder="Buscar para vender" />
      </div>
      <button type="button" id="sellScan" class="ghost add">Escanear y agregar</button>
      <p id="sellNote" class="note hidden"></p>
      <div id="sellList"></div>
    </div>
    <div id="cartView" class="cart-screen hidden">
      <div class="cart-top">
        <button type="button" data-go="sell" aria-label="Volver"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6 9 12l6 6"/></svg></button>
        <span style="flex:1"></span>
        <button type="button" id="cartClear">Vaciar</button>
      </div>
      <div id="cartBody"></div>
    </div>
    <div id="productsView" class="hidden">
    <div class="search">
      <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
      <input id="q" placeholder="Buscar producto" />
    </div>
    <button type="button" id="scanBtn" class="ghost add">Escanear código</button>
    <button type="button" id="addBtn" class="primary add">+ Producto</button>
    <div id="createBox" class="card hidden">
      <strong>Producto nuevo</strong>
      <label for="nName" style="margin-top:10px">Nombre</label>
      <input id="nName" />
      <label for="nBarcode" style="margin-top:8px">Código de barras</label>
      <input id="nBarcode" inputmode="numeric" />
      <label for="nPrice" style="margin-top:8px">Precio</label>
      <input id="nPrice" inputmode="decimal" />
      <label for="nCost" style="margin-top:8px">Costo</label>
      <input id="nCost" inputmode="decimal" />
      <label for="nStock" style="margin-top:8px">Cantidad</label>
      <input id="nStock" inputmode="decimal" value="0" />
      <button class="primary" id="create" style="margin-top:12px">Agregar</button>
      <p id="createErr" class="err"></p>
    </div>
    <p id="hint" class="note" style="margin-top:0">Lo que cambiás acá llega a la compu si WalQo está abierto.</p>
    <div id="conflicts"></div>
    <div id="list"></div>
    </div>
    <div id="reportsView" class="hidden">
      <p class="note">El detalle del día. Los números salen de la compu con WalQo abierto.</p>
      <div id="reportBody"></div>
    </div>
    <button class="ghost" id="leave" style="width:100%">Salir de este celular</button>
    <nav class="tabbar" id="tabbar">
      <button type="button" data-go="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5"/><path d="M6 10v9h12v-9"/></svg><span>Inicio</span></button>
      <button type="button" data-tab="sell" data-go="sell"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/><path d="M3 4h2l2.2 11h11.3l1.8-8H7"/></svg><span>Vender</span></button>
      <button type="button" data-tab="products" data-go="products"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5 12 12 4 7.5z"/><path d="M4 7.5V16.5L12 21l8-4.5V7.5"/><path d="M12 12v9"/></svg><span>Productos</span></button>
      <button type="button" data-tab="reports" data-go="reports"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15v-4"/><path d="M12 15V8"/><path d="M16 15v-6"/></svg><span>Reportes</span></button>
      <button type="button" data-tab="taller-ingreso" data-go="taller-ingreso" class="hidden"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Ingreso</span></button>
      <button type="button" data-tab="taller-board" data-go="taller-board" class="hidden"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6v14H4zM14 5h6v8h-6zM14 15h6v4h-6z"/></svg><span>Tablero</span></button>
      <button type="button" data-tab="turnos" data-go="turnos" class="hidden"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg><span>Turnos</span></button>
    </nav>
  </section>
</main>
<div id="toast" class="toast hidden" role="status"></div>
<div id="scanBox" class="scan hidden">
  <video id="scanVideo" playsinline autoplay muted></video>
  <p id="scanMsg" class="note">Apuntá al código de barras.</p>
  <button type="button" id="scanClose" class="ghost">Cerrar</button>
</div>
<script>
var TOKEN_KEY = "walqo_catalog_token";
var API_ORIGIN = "https://gestion-catalogo-movil.walphur.workers.dev";
function nativeApp() {
  try {
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) return true;
  } catch (e) {}
  var protocol = location.protocol || "";
  return protocol === "capacitor:" || protocol === "ionic:";
}
function apiBase() {
  return nativeApp() ? API_ORIGIN : "";
}
var token = localStorage.getItem(TOKEN_KEY) || "";
var catalog = [];
var shopRubro = "";
var shopPeritajeSections = { tren: true, frenos: true, fluidos: true, tablero: true, estado: true };
function parsePeritajeSections(raw) {
  var out = { tren: true, frenos: true, fluidos: true, tablero: true, estado: true };
  if (!raw || typeof raw !== "object") return out;
  ["tren", "frenos", "fluidos", "tablero", "estado"].forEach(function (k) {
    if (typeof raw[k] === "boolean") out[k] = raw[k];
  });
  return out;
}
function tallerStepEnabled(id) {
  if (id === 1 || id === 6) return true;
  if (id === 2) return !!(shopPeritajeSections.tren || shopPeritajeSections.frenos);
  if (id === 3) return !!shopPeritajeSections.fluidos;
  if (id === 4) return !!shopPeritajeSections.tablero;
  if (id === 5) return !!shopPeritajeSections.estado;
  return true;
}
function tallerActiveWizSteps() {
  return TALLER_WIZ_STEPS.filter(function (s) { return tallerStepEnabled(s.id); }).map(function (s) {
    if (s.id !== 2) return s;
    var tren = shopPeritajeSections.tren;
    var frenos = shopPeritajeSections.frenos;
    if (tren && frenos) return { id: 2, short: "Tren", title: "Tren de rodaje y frenos" };
    if (tren) return { id: 2, short: "Tren", title: "Tren de rodaje" };
    return { id: 2, short: "Frenos", title: "Frenos" };
  });
}
function tallerNextStep(from, dir) {
  var active = tallerActiveWizSteps();
  var idx = -1;
  for (var i = 0; i < active.length; i++) {
    if (active[i].id === from) { idx = i; break; }
  }
  if (idx < 0) return active[0] ? active[0].id : 1;
  var next = active[idx + dir];
  return next ? next.id : from;
}
function tallerClampStep(step) {
  var n = Math.min(6, Math.max(1, Number(step) || 1));
  if (tallerStepEnabled(n)) return n;
  var active = tallerActiveWizSteps();
  return active[0] ? active[0].id : 1;
}
var turnosDate = "";
function $(id) { return document.getElementById(id); }
function money(n) {
  var v = Number(n || 0);
  try { return v.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  catch (e) { return String(v); }
}
function qty(n) {
  var v = Number(n || 0);
  if (Math.abs(v - Math.round(v)) < 0.0001) return String(Math.round(v));
  return String(Math.round(v * 1000) / 1000);
}
async function api(path, opts) {
  opts = opts || {};
  var headers = { "content-type": "application/json" };
  if (token) headers.authorization = "Bearer " + token;
  var res;
  try {
    res = await fetch(apiBase() + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
  } catch (e) {
    throw new Error("Sin conexión con WalQo. Revisá internet.");
  }
  var data = {};
  try { data = await res.json(); } catch (e) { data = {}; }
  if (res.status === 401) { logout(); throw new Error("El código venció. Pedí uno nuevo en la compu."); }
  if (!res.ok || data.ok === false) throw new Error(data.error || "No se pudo guardar");
  return data;
}
function showApp(on) {
  $("login").classList.toggle("hidden", on);
  $("app").classList.toggle("hidden", !on);
}
function logout() {
  token = "";
  localStorage.removeItem(TOKEN_KEY);
  showApp(false);
}
function stepper(id, variantId, stock) {
  return '<div class="stepper" data-base="' + qty(stock) + '" data-pending="0">'
    + '<button type="button" class="ghost" data-act="delta" data-id="' + esc(id) + '" data-var="' + esc(variantId) + '" data-d="-1">−</button>'
    + '<div class="count">' + qty(stock) + "</div>"
    + '<button type="button" class="ghost" data-act="delta" data-id="' + esc(id) + '" data-var="' + esc(variantId) + '" data-d="1">+</button>'
    + "</div>";
}
function resetStepper(panel) {
  var step = panel ? panel.querySelector(".stepper") : null;
  if (!step) return;
  step.setAttribute("data-pending", "0");
  var countEl = step.querySelector(".count");
  if (countEl) countEl.textContent = qty(Number(step.getAttribute("data-base")) || 0);
}
async function savePendingStock(card, productId, variantId) {
  var step = card ? card.querySelector(".stepper") : null;
  var pending = step ? Number(step.getAttribute("data-pending")) || 0 : 0;
  if (!pending) return;
  await api("/v1/phone/stock", {
    method: "POST",
    body: { sync_id: productId, variant_sync_id: variantId || "", delta: pending }
  });
}
function pencil() {
  return '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
}
function roundBtn(panel) {
  return '<button type="button" class="round" data-act="toggle" data-open="' + esc(panel) + '" aria-label="Editar">' + pencil() + "</button>";
}
function productCard(title, price, stock, panel, editor) {
  var n = Number(stock) || 0;
  var tag = n > 0
    ? '<div class="stock on">En el local · ' + qty(n) + "</div>"
    : '<div class="stock off">Sin stock</div>';
  return '<article class="pcard"><div class="pname">' + esc(title) + "</div>"
    + '<div class="price">$ ' + money(price) + "</div>"
    + tag
    + roundBtn(panel)
    + editor
    + "</article>";
}
function render() {
  var q = ($("q").value || "").trim().toLowerCase();
  var html = "";
  var shown = catalog.filter(function (p) {
    if (!q) return true;
    var blob = (p.name || "") + " " + (p.sku || "") + " " + (p.barcode || "");
    (p.variants || []).forEach(function (v) { blob += " " + (v.label || "") + " " + (v.sku || ""); });
    return blob.toLowerCase().indexOf(q) >= 0 || productHitsCode(p, q);
  });
  shown.forEach(function (p) {
    var variants = p.variants || [];
    if (p.has_variants && variants.length) {
      var namePanel = "name-" + p.sync_id;
      html += '<article class="span2" data-id="' + esc(p.sync_id) + '">'
        + '<div class="groupline"><strong>' + esc(p.name) + "</strong>"
        + '<button type="button" class="textbtn" data-act="toggle" data-open="' + esc(namePanel) + '">Editar</button></div>'
        + '<div class="editor panel hidden" data-panel="' + esc(namePanel) + '">'
        + "<label>Nombre</label>"
        + '<input data-name="' + esc(p.sync_id) + '" value="' + esc(p.name) + '" />'
        + "<label>Costo</label>"
        + '<input data-pcost="' + esc(p.sync_id) + '" value="' + (p.cost || 0) + '" inputmode="decimal" />'
        + "<label>Código de barras</label>"
        + '<input data-barcode="' + esc(p.sync_id) + '" value="' + esc(p.barcode || "") + '" inputmode="text" />'
        + '<button type="button" class="primary" data-act="save" data-id="' + esc(p.sync_id) + '" data-keep="' + p.price + '">Guardar</button>'
        + "</div></article>";
      variants.forEach(function (v) {
        var price = v.price != null ? v.price : p.price;
        var panel = "price-" + v.sync_id;
        var editor = '<div class="editor panel hidden" data-panel="' + esc(panel) + '">'
          + "<label>Precio de este modelo</label>"
          + '<input data-price="' + esc(v.sync_id) + '" value="' + price + '" inputmode="decimal" />'
          + stepper(p.sync_id, v.sync_id, v.stock)
          + '<button type="button" class="primary" data-act="vprice" data-id="' + esc(p.sync_id) + '" data-var="' + esc(v.sync_id) + '">Guardar</button>'
          + "</div>";
        html += productCard(v.label || "Modelo", price, v.stock, panel, editor);
      });
    } else {
      var editPanel = "edit-" + p.sync_id;
      var editor2 = '<div class="editor panel hidden" data-panel="' + esc(editPanel) + '">'
        + "<label>Nombre</label>"
        + '<input data-name="' + esc(p.sync_id) + '" value="' + esc(p.name) + '" />'
        + "<label>Precio</label>"
        + '<input data-pprice="' + esc(p.sync_id) + '" value="' + p.price + '" inputmode="decimal" />'
        + "<label>Costo</label>"
        + '<input data-pcost="' + esc(p.sync_id) + '" value="' + (p.cost || 0) + '" inputmode="decimal" />'
        + "<label>Código de barras</label>"
        + '<input data-barcode="' + esc(p.sync_id) + '" value="' + esc(p.barcode || "") + '" inputmode="text" />'
        + stepper(p.sync_id, "", p.stock)
        + '<button type="button" class="primary" data-act="save" data-id="' + esc(p.sync_id) + '">Guardar</button>'
        + "</div>";
      html += productCard(p.name, p.price, p.stock, editPanel, editor2);
    }
  });
  $("list").innerHTML = html
    ? '<div class="grid">' + html + "</div>"
    : '<div class="card note">No hay productos para mostrar.</div>';
}
function editing() {
  var el = document.activeElement;
  return !!(el && el.closest && (el.closest("#list") || el.closest("#createBox")));
}
function releaseFocus() {
  var el = document.activeElement;
  if (el && el.blur) el.blur();
}
function paintLiveStock(card, n) {
  if (!card) return;
  var countEl = card.querySelector(".count");
  if (countEl) countEl.textContent = qty(n);
  var tag = card.querySelector(".stock");
  if (!tag) return;
  if (n > 0) {
    tag.className = "stock on";
    tag.textContent = "En el local · " + qty(n);
  } else {
    tag.className = "stock off";
    tag.textContent = "Sin stock";
  }
}
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
var toastTimer = null;
var busyN = 0;
function toast(text, bad) {
  var el = $("toast");
  if (!el) return;
  el.textContent = text;
  el.className = bad ? "toast bad" : "toast";
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.classList.add("hidden"); }, 3200);
}
function busy(on) {
  busyN += on ? 1 : -1;
  if (busyN < 0) busyN = 0;
  document.body.classList.toggle("busy", busyN > 0);
}
function updateTabbarForRubro() {
  var taller = shopRubro === "taller";
  document.body.classList.toggle("rubro-taller", taller);
  var bar = $("tabbar");
  if (!bar) return;
  Array.prototype.forEach.call(bar.querySelectorAll("button[data-tab]"), function (btn) {
    var tab = btn.getAttribute("data-tab") || "";
    var show = taller
      ? tab === "taller-ingreso" || tab === "taller-board" || tab === "turnos"
      : tab === "sell" || tab === "products" || tab === "reports";
    btn.classList.toggle("hidden", !show);
  });
}
async function load() {
  busy(true);
  try {
  var data = await api("/v1/catalog");
  catalog = data.products || [];
  shopRubro = data.rubro || "";
  shopPeritajeSections = parsePeritajeSections(data.peritaje_sections);
  var showTurnos = shopRubro === "estetica" || shopRubro === "clinica" || shopRubro === "taller";
  var showTaller = shopRubro === "taller";
  $("drawerTurnos").classList.toggle("hidden", !showTurnos);
  $("turnosEntry").classList.toggle("hidden", !showTurnos);
  if ($("drawerTallerSec")) $("drawerTallerSec").classList.toggle("hidden", !showTaller);
  if ($("tallerEntry")) $("tallerEntry").classList.toggle("hidden", !showTaller);
  updateTabbarForRubro();
  $("shop").textContent = data.business_name || (showTaller ? "Taller" : "Productos del comercio");
  var box = $("conflicts");
  var items = data.conflicts || [];
  box.innerHTML = items.length
    ? '<div class="banner">La compu y el celular cambiaron lo mismo. Quedó el cambio que llegó último. ' + items.length + " para revisar en la compu.</div>"
    : "";
  if (!editing()) render();
  if (screen === "sell" && document.activeElement !== $("sellQ")) renderSell();
  if (showTaller && screen === "home") loadTallerHome().catch(function () {});
  } finally {
    busy(false);
  }
}
$("enter").onclick = async function () {
  $("loginErr").textContent = "";
  try {
    var data = await api("/v1/claim", { method: "POST", body: { code: $("code").value } });
    token = data.token;
    localStorage.setItem(TOKEN_KEY, token);
    showApp(true);
    showScreen("home");
  } catch (e) {
    $("loginErr").textContent = e.message || "No se pudo entrar";
  }
};
$("leave").onclick = function () { logout(); };
$("q").oninput = function () { render(); };
var scanStream = null;
var scanTimer = null;
var scanReader = null;
var scanLock = false;
function normCode(code) {
  return String(code || "").replace(/\s/g, "");
}
function digits(code) {
  return String(code || "").replace(/\D/g, "");
}
function sameCode(a, b) {
  var left = normCode(a).toLowerCase();
  var right = normCode(b).toLowerCase();
  if (left && left === right) return true;
  var x = digits(a);
  var y = digits(b);
  if (!x || !y || x.length < 6 || y.length < 6) return false;
  if (x === y) return true;
  var long = x.length >= y.length ? x : y;
  var short = x.length >= y.length ? y : x;
  if (long.length - short.length === 1 && long.charAt(0) === "0" && long.slice(1) === short) return true;
  return false;
}
function productHitsCode(p, code) {
  if (sameCode(p.barcode, code) || sameCode(p.sku, code)) return true;
  var hit = false;
  (p.variants || []).forEach(function (v) {
    if (sameCode(v.sku, code) || sameCode(v.barcode, code)) hit = true;
  });
  return hit;
}
function findByCode(code) {
  if (!normCode(code) && !digits(code)) return null;
  for (var i = 0; i < catalog.length; i++) {
    if (productHitsCode(catalog[i], code)) return catalog[i];
  }
  return null;
}
function stopScan() {
  if (scanTimer) clearInterval(scanTimer);
  scanTimer = null;
  if (scanReader && scanReader.reset) scanReader.reset();
  scanReader = null;
  if (scanStream) scanStream.getTracks().forEach(function (t) { t.stop(); });
  scanStream = null;
  var video = $("scanVideo");
  if (video) video.srcObject = null;
  $("scanBox").classList.add("hidden");
}
function loadZxing() {
  return new Promise(function (resolve, reject) {
    if (window.ZXing && window.ZXing.BrowserMultiFormatReader) { resolve(window.ZXing); return; }
    var s = document.createElement("script");
    s.src = nativeApp()
      ? "zxing.min.js"
      : "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
    s.onload = function () { resolve(window.ZXing); };
    s.onerror = function () { reject(new Error("No se pudo abrir el lector.")); };
    document.head.appendChild(s);
  });
}
async function onCode(code) {
  if (scanLock) return;
  scanLock = true;
  var found = findByCode(code);
  var mode = scanMode;
  scanMode = "stock";
  stopScan();
  if (mode === "barcode") {
    var field = $("nBarcode");
    if (field) field.value = normCode(code) || digits(code);
    scanLock = false;
    return;
  }
  if (mode === "cart") {
    var scanned = normCode(code) || digits(code);
    $("sellQ").value = scanned;
    showScreen("sell");
    var note = $("sellNote");
    if (note) note.className = "banner";
    if (!found) {
      if (note) note.textContent = "No hay un producto con el código " + scanned + ".";
    } else if (found.has_variants && (found.variants || []).length) {
      if (note) note.textContent = found.name + " tiene modelos. Tocá el que va al carrito.";
    } else {
      addToCart(found, null);
      if (note) note.textContent = "Se agregó " + found.name + ".";
    }
    renderSell();
    scanLock = false;
    return;
  }
  if (!found) {
    showScreen("new");
    $("nBarcode").value = normCode(code);
    $("createErr").textContent = "Ese código no está cargado. Completá el producto.";
    $("nName").focus();
    scanLock = false;
    return;
  }
  showScreen("products");
  $("q").value = normCode(code) || digits(code) || found.name;
  render();
  $("conflicts").innerHTML = '<div class="banner">' + esc(found.has_variants
    ? found.name + " tiene modelos. Tocá el que querés ver."
    : "Encontrado: " + found.name + ".") + "</div>";
  scanLock = false;
}
$("scanClose").onclick = function () { scanLock = false; scanMode = "stock"; stopScan(); };
$("nBarcode").onfocus = function () {
  scanMode = "barcode";
  this.blur();
  $("scanBtn").onclick();
};
$("sellQ").oninput = function () { renderSell(); };
$("sellScan").onclick = function () { scanMode = "cart"; $("scanBtn").onclick(); };
$("openCart").onclick = function () { showScreen("cart"); };
$("cartClear").onclick = function () {
  if (!cart.length) return;
  if (!window.confirm("¿Vaciar el carrito?")) return;
  cart = [];
  paidInput = "";
  paintCartCount();
  renderCart();
};
$("sellList").onclick = function (ev) {
  var btn = ev.target.closest("[data-act='addcart']");
  if (!btn) return;
  var id = btn.getAttribute("data-id");
  var variantId = btn.getAttribute("data-var") || "";
  var product = null;
  catalog.forEach(function (p) { if (p.sync_id === id) product = p; });
  if (!product) return;
  var variant = null;
  (product.variants || []).forEach(function (v) { if (v.sync_id === variantId) variant = v; });
  addToCart(product, variant);
  var note = $("sellNote");
  if (note) {
    note.className = "banner";
    note.textContent = "Se agregó " + (variant ? product.name + " · " + (variant.label || "Modelo") : product.name) + ".";
  }
};
$("cartView").onclick = async function (ev) {
  var btn = ev.target.closest("button");
  if (!btn || btn.id === "cartClear") return;
  if (btn.getAttribute("data-go")) return;
  var pay = btn.getAttribute("data-pay");
  if (pay) { payMethod = pay; renderCart(); return; }
  var chip = btn.getAttribute("data-chip");
  if (chip) { paidInput = chip; renderCart(); return; }
  var key = btn.getAttribute("data-cqty");
  if (key) {
    var delta = Number(btn.getAttribute("data-d"));
    cart.forEach(function (i) { if (i.key === key) i.qty += delta; });
    cart = cart.filter(function (i) { return i.qty > 0; });
    renderCart();
    return;
  }
  if (btn.id !== "cobrar") return;
  var err = $("cartErr");
  err.textContent = "";
  if (!cart.length) { err.textContent = "Agregá un producto."; return; }
  if (payMethod === "fiado") {
    err.textContent = (usesCuentaCorriente() ? "La cuenta corriente" : "El fiado") + " se anota en la compu, con un cliente. Elegí otro medio.";
    return;
  }
  btn.disabled = true;
  try {
    var data = await api("/v1/phone/sale", {
      method: "POST",
      body: {
        payment_method: payMethod,
        paid: payMethod === "efectivo" ? Number(String(paidInput).replace(",", ".")) || 0 : cartTotal(),
        items: cart.map(function (i) {
          return { sync_id: i.sync_id, variant_sync_id: i.variant_sync_id, qty: i.qty };
        })
      }
    });
    cart = [];
    paidInput = "";
    paintCartCount();
    showScreen("sell");
    toast("Venta enviada. Se anota en la caja cuando WalQo está abierto.");
    watchSale(data.id);
  } catch (e) {
    err.textContent = e.message || "No se pudo cobrar";
    btn.disabled = false;
  }
};
function watchSale(id) {
  if (!id) return;
  var run = async function () {
    var status = { status: "pending", error: "", change_due: 0 };
    for (var n = 0; n < 12; n++) {
      await new Promise(function (r) { setTimeout(r, 3000); });
      try {
        status = await api("/v1/phone/sale?id=" + encodeURIComponent(id));
      } catch (e) {
        toast(e.message || "No se pudo confirmar la venta.", true);
        return;
      }
      if (status.status === "done" || status.status === "error") break;
    }
    if (status.status === "done") {
      var change = Number(status.change_due) || 0;
      toast(change > 0.001 ? "Quedó en la caja. Vuelto $ " + money(change) : "Quedó en la caja de la compu.");
      load().catch(function () {});
    } else if (status.status === "error") {
      toast(status.error || "La compu no pudo anotar la venta.", true);
    } else {
      toast("Abrí WalQo en la compu, con la caja abierta, para que entre la venta.", true);
    }
  };
  run();
}
$("scanBtn").onclick = async function () {
  if (scanMode !== "cart" && scanMode !== "barcode") scanMode = "stock";
  scanLock = false;
  $("scanMsg").textContent = "Apuntá al código de barras.";
  $("scanBox").classList.remove("hidden");
  try {
    if (window.BarcodeDetector) {
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      var video = $("scanVideo");
      video.srcObject = scanStream;
      await video.play();
      var detector = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code", "itf"] });
      scanTimer = setInterval(function () {
        detector.detect(video).then(function (codes) {
          if (codes && codes[0] && codes[0].rawValue) onCode(codes[0].rawValue);
        }).catch(function () {});
      }, 400);
      return;
    }
    var lib = await loadZxing();
    scanReader = new lib.BrowserMultiFormatReader();
    scanReader.decodeFromVideoDevice(undefined, "scanVideo", function (result) {
      if (result) onCode(result.getText());
    });
  } catch (e) {
    $("scanMsg").textContent = (e && e.message) || "El celular no dejó usar la cámara.";
  }
};
$("addBtn").onclick = function () {
  var box = $("createBox");
  var hidden = box.classList.toggle("hidden");
  $("addBtn").textContent = hidden ? "+ Producto" : "Cerrar";
  $("addBtn").setAttribute("aria-label", hidden ? "Producto nuevo" : "Cerrar");
  if (!hidden) $("nName").focus();
};
$("create").onclick = async function () {
  $("createErr").textContent = "";
  if (!$("nName").value.trim()) {
    $("createErr").textContent = "Escribí el nombre del producto.";
    $("nName").focus();
    return;
  }
  try {
    await api("/v1/phone/product", {
      method: "POST",
      body: {
        name: $("nName").value,
        barcode: $("nBarcode").value,
        price: Number(String($("nPrice").value).replace(",", ".")) || 0,
        cost: Number(String($("nCost").value).replace(",", ".")) || 0,
        stock: Number(String($("nStock").value).replace(",", ".")) || 0
      }
    });
    $("nName").value = "";
    $("nBarcode").value = "";
    $("nPrice").value = "";
    $("nCost").value = "";
    $("nStock").value = "0";
    $("createBox").classList.add("hidden");
    $("addBtn").textContent = "+ Producto";
    releaseFocus();
    await load();
    toast("Producto agregado. Llega a la compu si WalQo está abierto.");
  } catch (e) {
    $("createErr").textContent = e.message || "No se pudo agregar";
  }
};
$("list").onclick = async function (ev) {
  var btn = ev.target.closest("button");
  if (!btn) return;
  var id = btn.getAttribute("data-id");
  var act = btn.getAttribute("data-act");
  var card = btn.closest("article");
  if (act === "toggle" && card) {
    var open = btn.getAttribute("data-open");
    var panels = card.querySelectorAll("[data-panel]");
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].getAttribute("data-panel") === open) {
        var show = panels[i].classList.toggle("hidden") === false;
        card.classList.toggle("open", show);
        if (!show) resetStepper(panels[i]);
        var input = panels[i].querySelector("input");
        if (show && input) input.focus();
      }
    }
    return;
  }
  try {
    if (act === "delta") {
      var step = btn.closest(".stepper");
      if (!step) return;
      var pending = (Number(step.getAttribute("data-pending")) || 0) + (Number(btn.getAttribute("data-d")) || 0);
      step.setAttribute("data-pending", String(pending));
      var countEl = step.querySelector(".count");
      if (countEl) countEl.textContent = qty((Number(step.getAttribute("data-base")) || 0) + pending);
      return;
    } else if (act === "save") {
      var priceInput = card.querySelector("[data-pprice]");
      var costInput = card.querySelector("[data-pcost]");
      var price = priceInput
        ? Number(String(priceInput.value).replace(",", ".")) || 0
        : Number(btn.getAttribute("data-keep")) || 0;
      var body = {
        sync_id: id,
        name: card.querySelector("[data-name]").value,
        price: price
      };
      if (costInput) body.cost = Number(String(costInput.value).replace(",", ".")) || 0;
      var barcodeInput = card.querySelector("[data-barcode]");
      if (barcodeInput) body.barcode = barcodeInput.value;
      await api("/v1/phone/product", {
        method: "POST",
        body: body
      });
      await savePendingStock(card, id, "");
      releaseFocus();
      await load();
      toast("Guardado. Llega a la compu si WalQo está abierto.");
    } else if (act === "vprice") {
      var card2 = btn.closest("article");
      var vid = btn.getAttribute("data-var");
      var input = card2.querySelector('[data-price="' + vid + '"]');
      await api("/v1/phone/variant", {
        method: "POST",
        body: { product_sync_id: id, sync_id: vid, price: Number(String(input.value).replace(",", ".")) }
      });
      await savePendingStock(card2, id, vid);
      releaseFocus();
      await load();
      toast("Guardado. Llega a la compu si WalQo está abierto.");
    }
  } catch (e) {
    toast(e.message || "No se pudo guardar", true);
  }
};
var PAY = { efectivo: "Efectivo", "débito": "Débito", "crédito": "Crédito", debito: "Débito", credito: "Crédito", transferencia: "Transferencia", qr: "QR", mercadopago: "Mercado Pago", payway: "Payway", fiado: "Fiado", sanluisena: "Sanluiseña" };
function usesCuentaCorriente() { return ["ropa", "ferreteria", "farmacia", "petshop", "taller"].indexOf(shopRubro) >= 0; }
function payName(id) { if (id === "fiado" && usesCuentaCorriente()) return "Cuenta corriente"; return PAY[id] || id || "Otro"; }
function dayLabel(iso) {
  if (!iso) return "";
  var p = String(iso).slice(0, 10).split("-");
  if (p.length < 3) return iso;
  return p[2] + "/" + p[1];
}
function lines(rows, nameFn, valueFn) {
  if (!rows || !rows.length) return '<p class="note">Nada en este período.</p>';
  return rows.map(function (row) {
    return '<div class="line"><span>' + esc(nameFn(row)) + '</span><strong>' + valueFn(row) + '</strong></div>';
  }).join("");
}
var chartPick = "";
function weekDayName(iso) {
  var p = String(iso || "").slice(0, 10).split("-");
  if (p.length < 3) return "";
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  return ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"][d.getDay()] || "";
}
function pickedDay(days) {
  var pick = chartPick;
  var found = null;
  (days || []).forEach(function (d) { if (d.day === pick) found = d; });
  if (!found && days && days.length) found = days[days.length - 1];
  return found;
}
function veces(n) {
  var c = Number(n) || 0;
  return c === 1 ? "1 venta" : c + " ventas";
}
function dayCaption(chosen) {
  if (!chosen) return "Sin días cargados";
  var c = Number(chosen.count) || 0;
  return weekDayName(chosen.day) + " " + dayLabel(chosen.day) + " · $ " + money(chosen.total) + " · " + (c ? veces(c) : "sin ventas");
}
function columnChart(days, pick) {
  var max = 1;
  (days || []).forEach(function (d) { if (Number(d.total) > max) max = Number(d.total); });
  return '<div class="chart">' + (days || []).map(function (d) {
    var total = Number(d.total) || 0;
    var h = total > 0 ? Math.max(16, Math.round((total / max) * 100)) : 4;
    var cls = (d.day === pick ? "on " : "") + (total > 0 ? "has" : "empty");
    return '<button type="button" data-day="' + esc(d.day) + '" class="' + cls + '">'
      + '<span class="plot"><i style="height:' + h + '%"></i></span><em>' + weekDayName(d.day) + "</em></button>";
  }).join("") + "</div>";
}
function shareBars(rows, labelFn, valueFn, amountFn) {
  if (!rows || !rows.length) return "";
  var max = 1;
  rows.forEach(function (r) { if (Number(amountFn(r)) > max) max = Number(amountFn(r)); });
  return rows.map(function (r) {
    var w = Math.max(4, Math.round((Number(amountFn(r)) / max) * 100));
    return '<div class="line"><span>' + esc(labelFn(r)) + "</span><strong>" + valueFn(r) + '</strong></div><div class="bar"><span style="width:' + w + '%"></span></div>';
  }).join("");
}
function onChartClick(event) {
  var btn = event.target.closest ? event.target.closest("[data-day]") : null;
  if (!btn) return;
  chartPick = btn.getAttribute("data-day") || "";
  renderHome();
  if (lastReport) renderReport(lastReport);
}
function renderReport(report) {
  if (!report) {
    $("reportBody").innerHTML = '<div class="card note">Todavía no hay reportes. Abrí WalQo en la compu y esperá un momento.</div>';
    return;
  }
  var days = report.days || [];
  var chosen = pickedDay(days);
  var caption = dayCaption(chosen);
  var trend = vsYesterday(report.today_total, report.yesterday_total);
  $("reportBody").innerHTML =
    '<div class="kpis" style="margin-bottom:12px"><div class="kpi"><div class="meta">HOY</div><b>$ ' + money(report.today_total) + '</b><div class="meta">' + (Number(report.today_count) ? veces(report.today_count) : "Sin ventas") + '</div></div>'
    + '<div class="kpi"><div class="meta">AYER</div><b>$ ' + money(report.yesterday_total) + '</b><div class="meta">' + trend.text + "</div></div></div>"
    + '<div class="card"><strong>Últimos 7 días</strong><div class="meta" style="margin-top:4px">' + caption + "</div>" + columnChart(days, chosen ? chosen.day : "") + "</div>"
    + '<div class="card"><strong>Métodos de pago · hoy</strong>' + (shareBars(report.payments, function (r) { return payName(r.method) + " · " + r.count; }, function (r) { return "$ " + money(r.total); }, function (r) { return r.total; }) || '<p class="note">Nada en este período.</p>') + "</div>"
    + '<div class="card"><strong>Por empleado · hoy</strong>' + lines(report.employees, function (r) { return r.name + " · " + r.count; }, function (r) { return "$ " + money(r.total); }) + "</div>"
    + '<div class="card"><strong>Top productos · hoy</strong>' + (shareBars(report.top_products, function (r) { return r.name; }, function (r) { return qty(r.qty); }, function (r) { return r.qty; }) || '<p class="note">Nada en este período.</p>') + "</div>"
    + '<div class="card"><strong>Para pedir</strong>' + lines(report.low_stock, function (r) { return r.name; }, function (r) { return qty(r.stock) + " / mín " + qty(r.min_stock); }) + "</div>"
    + '<div class="card"><strong>Últimas ventas</strong>' + lines(report.recent_sales, function (r) { return dayLabel(r.at) + " " + String(r.at || "").slice(11, 16) + " · " + payName(r.payment_method); }, function (r) { return "$ " + money(r.total); }) + "</div>";
  $("reportBody").onclick = onChartClick;
}
async function loadReports() {
  busy(true);
  try {
    var data = await api("/v1/reports");
    lastReport = data.report || null;
    reportState = lastReport ? "ready" : "empty";
    renderReport(lastReport);
    renderHome();
  } catch (e) {
    reportState = lastReport ? "ready" : "error";
    renderHome();
    throw e;
  } finally {
    busy(false);
  }
}
var lastReport = null;
var reportState = "loading";
var screen = "home";
var cart = [];
var payMethod = "efectivo";
var paidInput = "";
var scanMode = "stock";
function cartTotal() {
  var t = 0;
  cart.forEach(function (i) { t += i.qty * i.price; });
  return Math.round(t * 100) / 100;
}
function paintCartCount() {
  var n = 0;
  cart.forEach(function (i) { n += i.qty; });
  if ($("cartCount")) {
    $("cartCount").textContent = String(n);
    $("cartCount").classList.toggle("hidden", n < 1);
  }
  if ($("cartPreview")) $("cartPreview").textContent = "$ " + money(cartTotal());
  if ($("openCart")) $("openCart").setAttribute("aria-label", "Carrito, " + n + " productos, $ " + money(cartTotal()));
}
function addToCart(p, variant) {
  var variantId = variant ? variant.sync_id : "";
  var key = p.sync_id + "|" + variantId;
  var price = variant && variant.price != null ? variant.price : p.price;
  var name = variant ? p.name + " · " + (variant.label || "Modelo") : p.name;
  var found = null;
  cart.forEach(function (i) { if (i.key === key) found = i; });
  if (found) found.qty += 1;
  else cart.push({ key: key, sync_id: p.sync_id, variant_sync_id: variantId, name: name, price: Number(price) || 0, qty: 1 });
  paintCartCount();
}
function renderSell() {
  var q = ($("sellQ").value || "").trim().toLowerCase();
  var html = "";
  catalog.forEach(function (p) {
    var blob = (p.name || "") + " " + (p.barcode || "") + " " + (p.sku || "");
    (p.variants || []).forEach(function (v) { blob += " " + (v.label || "") + " " + (v.sku || "") + " " + (v.barcode || ""); });
    if (q && blob.toLowerCase().indexOf(q) < 0 && !productHitsCode(p, q)) return;
    if (p.has_variants && (p.variants || []).length) {
      (p.variants || []).forEach(function (v) {
        var price = v.price != null ? v.price : p.price;
        html += '<button type="button" class="pcard" data-act="addcart" data-id="' + esc(p.sync_id) + '" data-var="' + esc(v.sync_id) + '" style="text-align:left">'
          + '<div class="pname">' + esc(v.label || "Modelo") + "</div>"
          + '<div class="meta">' + esc(p.name) + "</div>"
          + '<div class="price">$ ' + money(price) + "</div>"
          + '<div class="pmeta">Stock: ' + qty(v.stock) + "</div></button>";
      });
    } else {
      html += '<button type="button" class="pcard" data-act="addcart" data-id="' + esc(p.sync_id) + '" data-var="" style="text-align:left">'
        + '<div class="pname">' + esc(p.name) + "</div>"
        + '<div class="price">$ ' + money(p.price) + "</div>"
        + '<div class="pmeta">Stock: ' + qty(p.stock) + "</div></button>";
    }
  });
  $("sellList").innerHTML = html
    ? '<div class="grid">' + html + "</div>"
    : '<div class="card note">' + (q ? "No hay un producto con esa búsqueda." : "No hay productos para vender.") + "</div>";
}
function payButtons() {
  var methods = [
    ["efectivo", "Efectivo"],
    ["débito", "Débito"],
    ["transferencia", "Transfer"],
    ["fiado", usesCuentaCorriente() ? "Cta. cte." : "Fiado"]
  ];
  return methods.map(function (m) {
    return '<button type="button" data-pay="' + m[0] + '"' + (payMethod === m[0] ? ' class="on"' : "") + ">" + m[1] + "</button>";
  }).join("");
}
function cashChips(total) {
  var list = [total];
  var thou = Math.ceil(total / 1000) * 1000;
  var five = Math.ceil(total / 5000) * 5000;
  if (thou > total + 0.001) list.push(thou);
  if (five > thou + 0.001) list.push(five);
  return list.map(function (n) {
    return '<button type="button" data-chip="' + n + '">$ ' + money(n) + "</button>";
  }).join("");
}
function renderCart() {
  paintCartCount();
  if (!cart.length) {
    $("cartBody").innerHTML = '<div class="cart-card note">El carrito está vacío.</div>';
    return;
  }
  var total = cartTotal();
  var lines = cart.map(function (i) {
    return '<div class="cart-line"><div class="grow"><div class="name">' + esc(i.name) + "</div>"
      + '<div class="meta">$ ' + money(i.price) + " / unidad</div></div>"
      + '<div class="qtybox"><button type="button" data-cqty="' + esc(i.key) + '" data-d="-1">−</button><span>' + qty(i.qty) + '</span><button type="button" data-cqty="' + esc(i.key) + '" data-d="1">+</button></div>'
      + '<strong>$ ' + money(i.qty * i.price) + "</strong></div>";
  }).join("");
  var cash = payMethod === "efectivo"
    ? '<div class="meta" style="margin:8px 0 4px">EFECTIVO RECIBIDO</div><input id="paidBox" inputmode="decimal" value="' + esc(paidInput) + '" />'
      + '<div class="chips" style="margin-top:8px">' + cashChips(total) + "</div>"
    : "";
  $("cartBody").innerHTML = '<div class="cart-card"><div class="meta">' + cart.length + " ítems</div>" + lines + "</div>"
    + '<div class="cart-card"><div class="sum"><span>Subtotal</span><span>$ ' + money(total) + "</span></div>"
    + '<div class="sum big"><span>TOTAL</span><span>$ ' + money(total) + "</span></div></div>"
    + '<div class="cart-card"><div class="meta">MÉTODO DE PAGO</div><div class="pays" style="margin-top:8px">' + payButtons() + "</div>" + cash + "</div>"
    + '<p id="cartErr" class="err"></p>'
    + '<div class="payrow"><button type="button" class="ghost" data-go="sell">Volver</button>'
    + '<button type="button" class="cobrar" id="cobrar">Cobrar $ ' + money(total) + "</button></div>";
  var box = $("paidBox");
  if (box) box.oninput = function () { paidInput = box.value; };
}
function vsYesterday(today, yesterday) {
  var a = Number(today) || 0;
  var b = Number(yesterday) || 0;
  if (a === 0 && b === 0) return { cls: "", text: "Todavía sin ventas" };
  if (b === 0) return { cls: "up", text: "Sin ventas ayer" };
  var pct = Math.round(((a - b) / b) * 100);
  if (pct === 0) return { cls: "", text: "Igual que ayer" };
  return { cls: pct > 0 ? "up" : "down", text: (pct > 0 ? "+" : "") + pct + "% vs ayer" };
}
function renderHome() {
  var box = $("homeBody");
  if (!box) return;
  if (!lastReport) {
    box.innerHTML = reportState === "error"
      ? '<div class="card note">No se pudieron cargar los números. Revisá la conexión y que WalQo esté abierto en la compu.</div>'
      : reportState === "empty"
        ? '<div class="card note">Todavía no llegaron los números. Abrí WalQo en la compu y esperá un momento.</div>'
        : '<div class="card note">Cargando los números…</div>';
    return;
  }
  var report = lastReport;
  var days = report.days || [];
  var chosen = pickedDay(days);
  var trend = vsYesterday(report.today_total, report.yesterday_total);
  var hasSales = Number(report.today_count) > 0;
  var avg = hasSales ? Number(report.today_total) / Number(report.today_count) : 0;
  var low = (report.low_stock || []).length;
  var caption = dayCaption(chosen);
  var countLine = hasSales ? veces(report.today_count) + " · " + trend.text : trend.text;
  var pay = shareBars(report.payments, function (r) { return payName(r.method); }, function (r) { return "$ " + money(r.total); }, function (r) { return r.total; });
  var top = shareBars((report.top_products || []).slice(0, 5), function (r) { return r.name; }, function (r) { return qty(r.qty); }, function (r) { return r.qty; });
  var recent = (report.recent_sales || []).slice(0, 4);
  box.innerHTML =
    '<div class="hero-stat"><div class="meta">VENTAS DE HOY</div><b>$ ' + money(report.today_total) + '</b>'
    + '<div class="delta ' + trend.cls + '">' + countLine + "</div></div>"
    + '<div class="card"><strong>Últimos 7 días</strong><div class="meta" style="margin-top:4px">' + caption + "</div>" + columnChart(days, chosen ? chosen.day : "") + "</div>"
    + '<div class="kpis" style="margin-bottom:12px">'
    + '<div class="kpi"><div class="meta">TICKET PROMEDIO</div><b>' + (hasSales ? "$ " + money(avg) : "—") + '</b><div class="meta">' + (hasSales ? "hoy" : "sin ventas") + "</div></div>"
    + '<div class="kpi"><div class="meta">BAJO STOCK</div><b>' + low + '</b><div class="meta">' + (low ? "para pedir" : "ninguno bajo el mínimo") + "</div></div>"
    + "</div>"
    + '<div class="card"><strong>Pagos de hoy</strong>' + (pay || '<p class="note">Todavía no hay pagos hoy.</p>') + "</div>"
    + '<div class="card"><strong>Más vendidos hoy</strong>' + (top || '<p class="note">Todavía no hay productos vendidos hoy.</p>') + "</div>"
    + (low ? '<div class="card"><strong>Para pedir</strong>' + lines((report.low_stock || []).slice(0, 4), function (r) { return r.name; }, function (r) { return qty(r.stock) + " / mín " + qty(r.min_stock); }) + "</div>" : "")
    + (recent.length ? '<div class="card"><strong>Últimas ventas</strong>' + lines(recent, function (r) { return dayLabel(r.at) + " " + String(r.at || "").slice(11, 16) + " · " + payName(r.payment_method); }, function (r) { return "$ " + money(r.total); }) + "</div>" : "");
  box.onclick = onChartClick;
}
var TURNOS_STATUS = [
  ["scheduled", "Programado"],
  ["confirmed", "Confirmado"],
  ["in_progress", "En curso"],
  ["completed", "Finalizado"],
  ["cancelled", "Cancelado"],
  ["no_show", "No asistió"]
];
function ymd(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function shiftYmd(iso, days) {
  var p = String(iso || "").split("-");
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  d.setDate(d.getDate() + days);
  return ymd(d);
}
function labelYmd(iso) {
  var p = String(iso || "").split("-");
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  var days = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var months = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  if (Number.isNaN(d.getTime())) return iso;
  return days[d.getDay()] + " " + d.getDate() + " de " + months[d.getMonth()];
}
function renderTurnos(items) {
  var box = $("turnosBody");
  if (!box) return;
  if (!items.length) {
    box.innerHTML = '<div class="card note">No hay turnos este día.</div>';
    return;
  }
  var html = "";
  items.forEach(function (item) {
    var web = item.kind === "web" || item.origin === "web";
    var chips = "";
    TURNOS_STATUS.forEach(function (pair) {
      chips += '<button type="button" data-st="' + pair[0] + '" data-id="' + esc(item.id) + '" data-kind="' + esc(item.kind) + '"'
        + (item.status === pair[0] ? ' class="on"' : "") + ">" + pair[1] + "</button>";
    });
    html += '<article class="card"><strong>' + esc(String(item.starts_at || "").slice(11, 16)) + " · " + esc(item.title || "Turno")
      + (web ? '<span class="badge-web">Web</span>' : "") + "</strong>"
      + '<div class="who">' + esc(item.resource_name || "Sin profesional") + "</div>"
      + '<div class="who">' + esc(item.customer_name || "Sin nombre")
      + (item.customer_phone ? " · " + esc(item.customer_phone) : "") + "</div>"
      + '<div class="statuses">' + chips + "</div></article>";
  });
  box.innerHTML = html;
}
async function loadTurnos() {
  if (shopRubro !== "estetica" && shopRubro !== "clinica" && shopRubro !== "taller") return;
  if (!turnosDate) turnosDate = ymd(new Date());
  $("turnosDate").textContent = labelYmd(turnosDate);
  var data = await api("/v1/phone/turnos?date=" + encodeURIComponent(turnosDate));
  renderTurnos(data.items || []);
}
function closeMenu() {
  $("drawer").classList.add("hidden");
  $("backdrop").classList.add("hidden");
}
function showScreen(which) {
  screen = which === "new" ? "products" : which;
  var home = which === "home";
  var products = which === "products" || which === "new";
  var reports = which === "reports";
  var sell = which === "sell";
  var cartOn = which === "cart";
  var turnos = which === "turnos";
  var tallerHist = which === "taller-hist";
  var tallerBoard = which === "taller-board";
  var tallerIngreso = which === "taller-ingreso";
  $("homeView").classList.toggle("hidden", !home);
  $("productsView").classList.toggle("hidden", !products);
  $("reportsView").classList.toggle("hidden", !reports);
  $("sellView").classList.toggle("hidden", !sell);
  $("cartView").classList.toggle("hidden", !cartOn);
  $("turnosView").classList.toggle("hidden", !turnos);
  if ($("tallerHistView")) $("tallerHistView").classList.toggle("hidden", !tallerHist);
  if ($("tallerBoardView")) $("tallerBoardView").classList.toggle("hidden", !tallerBoard);
  if ($("tallerIngresoView")) $("tallerIngresoView").classList.toggle("hidden", !tallerIngreso);
  if ($("tallerWizardProgress")) $("tallerWizardProgress").classList.toggle("hidden", !tallerIngreso);
  if ($("tallerWizardActions")) $("tallerWizardActions").classList.toggle("hidden", !tallerIngreso);
  requestAnimationFrame(function () { layoutTallerWizardChrome(); });
  var menu = $("menuBtn");
  if (menu) menu.classList.toggle("hidden", home);
  var leave = $("leave");
  if (leave) leave.classList.toggle("hidden", !home);
  var title = $("screenTitle");
  if (title) {
    title.textContent = home ? "Inicio"
      : reports ? "Reportes"
      : cartOn ? "Carrito"
      : sell ? "Vender"
      : turnos ? "Turnos"
      : tallerHist ? "Historial"
      : tallerBoard ? "Tablero"
      : tallerIngreso ? "Nuevo ingreso"
      : "Inventario";
  }
  var mark = which === "new" ? "products" : which === "cart" ? "sell" : which;
  var buttons = document.querySelectorAll("#drawer button, #tabbar button");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].classList.toggle("on", buttons[i].getAttribute("data-go") === mark);
  }
  closeMenu();
  window.scrollTo(0, 0);
  if (which === "new") {
    $("createBox").classList.remove("hidden");
    $("addBtn").textContent = "Cerrar";
    $("nName").focus();
  }
  if (home || reports) {
    loadReports().catch(function (e) {
      if (reports) $("reportBody").innerHTML = '<p class="err">' + esc(e.message || "No se pudo cargar") + '</p>';
    });
  }
  if (home && shopRubro === "taller") {
    loadTallerHome().catch(function () {});
  }
  if (sell) renderSell();
  if (cartOn) renderCart();
  if (turnos) loadTurnos().catch(function (e) { $("turnosBody").innerHTML = '<p class="err">' + esc(e.message || "No se pudo cargar") + "</p>"; });
  if (tallerHist && $("tallerHistBody") && !$("tallerHistBody").innerHTML) {
    $("tallerHistBody").innerHTML = '<div class="card note">Buscá por patente para ver la ficha unificada: vehículo, cliente, peritajes y órdenes.</div>';
  }
  if (tallerBoard) loadTallerBoard().catch(function (e) {
    $("tallerBoardBody").innerHTML = '<p class="err">' + esc(e.message || "No se pudo cargar") + "</p>";
  });
  if (tallerIngreso) initTallerIngresoWizard();
  if (products || home || sell) load().catch(function () {});
}
$("turnosPrev").onclick = function () { turnosDate = shiftYmd(turnosDate || ymd(new Date()), -1); loadTurnos().catch(function () {}); };
$("turnosToday").onclick = function () { turnosDate = ymd(new Date()); loadTurnos().catch(function () {}); };
$("turnosNext").onclick = function () { turnosDate = shiftYmd(turnosDate || ymd(new Date()), 1); loadTurnos().catch(function () {}); };
$("turnosBody").onclick = function (ev) {
  var btn = ev.target.closest("[data-st]");
  if (!btn || btn.classList.contains("on")) return;
  api("/v1/phone/turnos/status", {
    method: "POST",
    body: { id: btn.getAttribute("data-id"), kind: btn.getAttribute("data-kind"), status: btn.getAttribute("data-st") }
  }).then(function () { return loadTurnos(); }).catch(function (e) { toast(e.message || "No se pudo guardar", true); });
};
$("menuBtn").onclick = function () {
  $("drawer").classList.toggle("hidden");
  $("backdrop").classList.toggle("hidden");
};
$("backdrop").onclick = closeMenu;
$("drawerLeave").onclick = function () { logout(); };
document.addEventListener("click", function (ev) {
  var go = ev.target.closest("[data-go]");
  if (!go) return;
  showScreen(go.getAttribute("data-go"));
});
var ua = navigator.userAgent || "";
var ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
var standalone = window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
if (ios && !standalone && !nativeApp()) {
  var iosBox = $("iosInstall");
  if (iosBox) iosBox.classList.remove("hidden");
  var iosGo = $("iosGo");
  if (iosGo && /CriOS|FxiOS|EdgiOS/i.test(ua)) {
    iosGo.href = "x-safari-https://" + location.host + "/instalar";
  }
}
var installEvent = null;
window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault();
  installEvent = event;
  var btn = $("install");
  if (btn) btn.classList.remove("hidden");
});
var installBtn = $("install");
if (installBtn) {
  installBtn.onclick = async function () {
    if (!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice;
    installEvent = null;
    installBtn.classList.add("hidden");
  };
}
if (!nativeApp() && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(function () {});
}
if (token) {
  showApp(true);
  showScreen("home");
}
var catalogTick = 0;
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && token && (screen === "products" || screen === "sell")) {
    catalogTick = 0;
    load().catch(function () {});
  }
});
setInterval(function () {
  if (!token || document.hidden) return;
  if (screen === "products" || screen === "sell") {
    // El catálogo completo es pesado: se refresca cada 30 s, no cada 5.
    catalogTick += 1;
    if (catalogTick % 6 === 0) load().catch(function () {});
  } else if (screen === "turnos") loadTurnos().catch(function () {});
  else if (screen === "taller-board") loadTallerBoard().catch(function () {});
  else if (screen === "home" && shopRubro === "taller") {
    loadTallerHome().catch(function () {});
  } else if (shopRubro !== "taller") {
    loadReports().catch(function () {});
  }
}, 5000);

var TALLER_STATUS = {
  pending: "Esperando revisión",
  pending_sync: "Esperando PC",
  sync_error: "Error al sincronizar",
  in_progress: "En reparación",
  waiting_parts: "Espera repuestos",
  ready: "Listo para entrega",
  delivered: "Entregada",
  cancelled: "Cancelada"
};
var TALLER_BOARD_STATUS_FILTERS = [
  ["all", "Todos"],
  ["pending", "Revisión"],
  ["pending_sync", "Esperando PC"],
  ["sync_error", "Error sync"],
  ["in_progress", "En reparación"],
  ["waiting_parts", "Repuestos"],
  ["ready", "Listos"]
];
var tallerBoardCache = [];
var tallerBoardLoadError = "";
var tallerBoardStatusFilter = "all";
var tallerBoardQuery = "";
var TALLER_COMPONENTS = [
  ["cazoletas", "Cazoletas"],
  ["precaps", "Precaps"],
  ["fuelle_homocinetica", "Fuelle homocinética"],
  ["bieletas", "Bieletas"],
  ["rotulas", "Rótulas"],
  ["homocinetica_rueda", "Semieje lado rueda"],
  ["fuelle_transmision", "Fuelle transmisión"],
  ["bujes_parrilla", "Bujes de parrilla"],
  ["parrillas_suspension", "Parrillas de suspensión"],
  ["extremos", "Extremos"],
  ["homocinetica_caja", "Semieje lado caja"],
  ["maza_rueda", "Maza de rueda"],
  ["buje_barra_estabilizadora", "Buje barra estabilizadora"],
  ["cremallera_direccion", "Cremallera de dirección"],
  ["portamaza", "Portamaza"],
  ["cubrecazoletas", "Cubrecazoletas"],
  ["tope_suspension", "Tope de suspensión"],
  ["soporte_motor", "Soporte de motor"]
];
var TALLER_PAIRED_COMPONENTS = {
  cazoletas: 1,
  precaps: 1,
  fuelle_homocinetica: 1,
  bieletas: 1,
  rotulas: 1,
  homocinetica_rueda: 1,
  fuelle_transmision: 1,
  bujes_parrilla: 1,
  parrillas_suspension: 1,
  extremos: 1,
  homocinetica_caja: 1,
  maza_rueda: 1,
  buje_barra_estabilizadora: 1,
  portamaza: 1,
  cubrecazoletas: 1,
  tope_suspension: 1,
  soporte_motor: 1
};
var TALLER_FINDING_FLAGS = {
  cremallera_direccion: [["perdida", "Pérdida"], ["rotura", "Rotura"]]
};
var TALLER_NOTE_PARTS = { cremallera_direccion: 1, soporte_motor: 1 };
var TALLER_PCT_STEPS = [100, 75, 50, 25, 0];
var TALLER_COND = ["OK", "Revisar", "Mal", "Cambiar"];
var TALLER_ABS = ["OK", "Testigo", "Fallo", "Sin ABS"];
var TALLER_ABS_UI = [
  { v: "OK", label: "OK", tone: "ok" },
  { v: "Testigo", label: "Testigo", tone: "warn" },
  { v: "Fallo", label: "Fallo", tone: "bad" },
  { v: "Sin ABS", label: "Sin ABS", tone: "" }
];
var TALLER_OIL = [
  { id: "nuevo", label: "Nuevo", color: "#f5c518" },
  { id: "claro", label: "Claro", color: "#c9a227" },
  { id: "medio", label: "Medio", color: "#6b5428" },
  { id: "oscuro", label: "Oscuro", color: "#3a342c" },
  { id: "negro", label: "Negro", color: "#111111" }
];
var TALLER_WIZ_STEPS = [
  { id: 1, short: "Vehículo", title: "Datos del vehículo" },
  { id: 2, short: "Tren", title: "Tren de rodaje y frenos" },
  { id: 3, short: "Fluidos", title: "Fluidos" },
  { id: 4, short: "Tablero", title: "Tablero, sensores y luces" },
  { id: 5, short: "General", title: "Estado general" },
  { id: 6, short: "Resumen", title: "Resumen del peritaje" }
];
var TALLER_DRAFT_KEY = "walqo_taller_ingreso_draft_v1";
var TALLER_WORK_TYPES = ["Diagnóstico", "Service", "Reparación", "Frenos", "Suspensión", "Otro"];
var TALLER_FUEL = ["Vacío", "1/4", "1/2", "3/4", "Lleno"];
var TALLER_FUEL_LEVEL_PCT = { "Vacío": 0, "1/4": 25, "1/2": 50, "3/4": 75, "Lleno": 100 };
function tallerClampFuelPct(n) {
  var v = Number(n);
  if (!isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}
function tallerFuelPctFromLevel(level) {
  var t = String(level || "").trim();
  if (!t) return null;
  if (Object.prototype.hasOwnProperty.call(TALLER_FUEL_LEVEL_PCT, t)) return TALLER_FUEL_LEVEL_PCT[t];
  var n = Number(t);
  if (isFinite(n)) return tallerClampFuelPct(n);
  return null;
}
function tallerFuelLevelFromPct(pct) {
  if (pct == null || !isFinite(pct)) return "";
  var v = tallerClampFuelPct(pct);
  if (v <= 2) return "Vacío";
  if (v <= 30) return "1/4";
  if (v <= 55) return "1/2";
  if (v <= 80) return "3/4";
  return "Lleno";
}
function tallerResolveFuel(intake) {
  intake = intake || {};
  var gauge = intake.fuel_gauge === "digital" ? "digital" : "analog";
  if (intake.fuel_pct === null) return { pct: null, level: "", gauge: gauge };
  if (typeof intake.fuel_pct === "number" && isFinite(intake.fuel_pct)) {
    var p = tallerClampFuelPct(intake.fuel_pct);
    return { pct: p, level: tallerFuelLevelFromPct(p), gauge: gauge };
  }
  var fromLevel = tallerFuelPctFromLevel(intake.fuel_level);
  if (fromLevel != null) return { pct: fromLevel, level: tallerFuelLevelFromPct(fromLevel), gauge: gauge };
  return { pct: null, level: "", gauge: gauge };
}
function tallerApplyFuelPct(pct) {
  if (pct == null) {
    tallerDraft.intake.fuel_pct = null;
    tallerDraft.intake.fuel_level = "";
    return;
  }
  var p = tallerClampFuelPct(pct);
  tallerDraft.intake.fuel_pct = p;
  tallerDraft.intake.fuel_level = tallerFuelLevelFromPct(p);
}
function tallerFuelNeedleAngle(pct) {
  return -90 + (tallerClampFuelPct(pct) / 100) * 180;
}
function renderTallerFuelUi(intake) {
  var fuel = tallerResolveFuel(intake);
  var pct = fuel.pct;
  var gauge = fuel.gauge;
  var label = pct == null ? "Sin indicar" : (tallerFuelLevelFromPct(pct) + " (" + pct + "%)");
  var html = '<div class="fuel-gauge-wrap">'
    + '<input type="hidden" id="tiFuel" value="' + esc(fuel.level || "") + '" />'
    + '<input type="hidden" id="tiFuelPct" value="' + (pct == null ? "" : String(pct)) + '" />'
    + '<input type="hidden" id="tiFuelGauge" value="' + esc(gauge) + '" />'
    + '<div class="fuel-gauge-toggle" role="group" aria-label="Estilo de medidor">'
    + '<button type="button" data-fuel-gauge="analog"' + (gauge === "analog" ? ' class="on"' : "") + ">Reloj analógico</button>"
    + '<button type="button" data-fuel-gauge="digital"' + (gauge === "digital" ? ' class="on"' : "") + ">Barra digital</button>"
    + "</div>";
  if (gauge === "analog") {
    var ang = pct == null ? -90 : tallerFuelNeedleAngle(pct);
    var opacity = pct == null ? "0.2" : "1";
    function fuelArcPoint(p, r) {
      var rad = (tallerFuelNeedleAngle(p) * Math.PI) / 180;
      return { x: 100 + Math.sin(rad) * r, y: 100 - Math.cos(rad) * r };
    }
    function fuelArcPath(fromPct, toPct, r) {
      var a = fuelArcPoint(fromPct, r);
      var b = fuelArcPoint(toPct, r);
      // sweep=1: de E→F por arriba (mismo sentido que la aguja)
      return "M" + a.x.toFixed(2) + " " + a.y.toFixed(2) + " A" + r + " " + r + " 0 0 1 " + b.x.toFixed(2) + " " + b.y.toFixed(2);
    }
    var tickLabs = { 0: "E", 25: "1/4", 50: "1/2", 75: "3/4", 100: "F" };
    html += '<svg class="fuel-analog" viewBox="0 0 200 120" data-fuel-analog="1" role="slider" aria-valuemin="0" aria-valuemax="100"'
      + (pct == null ? "" : ' aria-valuenow="' + pct + '"')
      + ' aria-valuetext="' + esc(label) + '" aria-label="Nivel de combustible">'
      + '<path d="' + fuelArcPath(0, 100, 80) + '" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" opacity="0.22"/>'
      + '<path d="' + fuelArcPath(0, 12.5, 80) + '" fill="none" stroke="#dc2626" stroke-width="11" stroke-linecap="round" opacity="0.85"/>'
      + '<path d="' + fuelArcPath(40, 100, 80) + '" fill="none" stroke="#16a34a" stroke-width="11" stroke-linecap="round" opacity="0.55"/>'
      + [0, 25, 50, 75, 100].map(function (m) {
        var inner = fuelArcPoint(m, 66);
        var outer = fuelArcPoint(m, 80);
        var labPt = fuelArcPoint(m, m === 0 || m === 100 ? 92 : 54);
        var sw = m === 0 || m === 50 || m === 100 ? "2.4" : "1.8";
        var fs = m === 0 || m === 100 ? "11" : "9";
        return '<line x1="' + inner.x.toFixed(1) + '" y1="' + inner.y.toFixed(1) + '" x2="' + outer.x.toFixed(1) + '" y2="' + outer.y.toFixed(1) + '" stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" opacity="0.65"/>'
          + '<text x="' + labPt.x.toFixed(1) + '" y="' + labPt.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" font-size="' + fs + '" font-weight="600" fill="currentColor" opacity="0.85">' + tickLabs[m] + "</text>";
      }).join("")
      + '<g class="fuel-needle" transform="rotate(' + ang + ' 100 100)">'
      + '<line x1="100" y1="100" x2="100" y2="30" stroke="#3b82f6" stroke-width="2.75" stroke-linecap="round" opacity="' + opacity + '"/>'
      + "</g>"
      + '<circle cx="100" cy="100" r="6.5" fill="var(--panel,#fff)" stroke="currentColor" stroke-width="2"/>'
      + '<circle cx="100" cy="100" r="3" fill="currentColor"/>'
      + "</svg>";
  } else {
    html += '<div class="fuel-digital" data-fuel-digital="1" role="slider" aria-valuemin="0" aria-valuemax="100"'
      + (pct == null ? "" : ' aria-valuenow="' + pct + '"')
      + ' aria-valuetext="' + esc(label) + '" aria-label="Nivel de combustible">'
      + '<div class="reserve" aria-hidden="true"></div>'
      + '<div class="segs" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'
      + (pct == null ? "" : '<div class="fill" style="width:calc(' + pct + '% - 4px)"></div>')
      + "</div>";
  }
  html += '<div class="fuel-meta"><span class="lab">' + esc(label) + "</span>"
    + '<button type="button" data-fuel-clear="1"' + (pct == null ? ' class="on"' : "") + ">Sin indicar</button>"
    + "</div></div>";
  return html;
}
function tallerFuelPctFromPointer(el, clientX, clientY, mode) {
  var rect = el.getBoundingClientRect();
  if (mode === "digital") {
    var x = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return tallerClampFuelPct(x * 100);
  }
  var cx = rect.left + rect.width / 2;
  var cy = rect.bottom - rect.height * 0.08;
  var dx = clientX - cx;
  var dy = cy - clientY;
  var a = Math.atan2(dx, Math.max(1, dy));
  var t = (a + Math.PI / 2) / Math.PI;
  return tallerClampFuelPct(t * 100);
}
var tallerFuelDrag = null;
function tallerPaintFuelLive(pct) {
  var lab = document.querySelector(".fuel-meta .lab");
  var hiddenPct = $("tiFuelPct");
  var hiddenLevel = $("tiFuel");
  var level = tallerFuelLevelFromPct(pct);
  if (hiddenPct) hiddenPct.value = String(pct);
  if (hiddenLevel) hiddenLevel.value = level;
  if (lab) lab.textContent = level + " (" + pct + "%)";
  var analog = document.querySelector("[data-fuel-analog]");
  if (analog) {
    var g = analog.querySelector(".fuel-needle") || analog.querySelector("g");
    if (g) {
      g.style.transform = "";
      g.style.transformOrigin = "";
      g.setAttribute("transform", "rotate(" + tallerFuelNeedleAngle(pct) + " 100 100)");
    }
    var line = analog.querySelector(".fuel-needle line") || analog.querySelector("line");
    if (line) line.setAttribute("opacity", "1");
    analog.setAttribute("aria-valuenow", String(pct));
    analog.setAttribute("aria-valuetext", level + " (" + pct + "%)");
  }
  var digital = document.querySelector("[data-fuel-digital]");
  if (digital) {
    var fill = digital.querySelector(".fill");
    if (!fill) {
      fill = document.createElement("div");
      fill.className = "fill";
      digital.appendChild(fill);
    }
    fill.style.width = "calc(" + pct + "% - 4px)";
    digital.setAttribute("aria-valuenow", String(pct));
    digital.setAttribute("aria-valuetext", level + " (" + pct + "%)");
  }
}
function bindTallerFuelGauge(root) {
  if (!root) return;
  function onMove(ev) {
    if (!tallerFuelDrag) return;
    var clientX = ev.clientX;
    var clientY = ev.clientY;
    if (clientX == null) return;
    var pct = tallerFuelPctFromPointer(tallerFuelDrag.el, clientX, clientY, tallerFuelDrag.mode);
    tallerApplyFuelPct(pct);
    tallerPaintFuelLive(pct);
  }
  function onEnd() {
    if (!tallerFuelDrag) return;
    tallerFuelDrag = null;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onEnd);
    window.removeEventListener("pointercancel", onEnd);
    renderTallerIngresoForm({ keepScroll: true });
  }
  function start(ev, el, mode) {
    ev.preventDefault();
    tallerFuelDrag = { el: el, mode: mode };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    onMove(ev);
  }
  var analog = root.querySelector("[data-fuel-analog]");
  var digital = root.querySelector("[data-fuel-digital]");
  if (analog) analog.addEventListener("pointerdown", function (ev) { start(ev, analog, "analog"); });
  if (digital) digital.addEventListener("pointerdown", function (ev) { start(ev, digital, "digital"); });
}
var TALLER_COND_UI = [
  { v: "OK", label: "Bueno" },
  { v: "Revisar", label: "Regular" },
  { v: "Mal", label: "Malo" },
  { v: "Cambiar", label: "Cambiar" }
];
var TALLER_TOGGLE_UI = [
  { id: "presion_aceite", label: "Presión de aceite" },
  { id: "check_engine", label: "Check engine" },
  { id: "luces_ext", label: "Luces exteriores" }
];
var TALLER_TIRE_POS = [
  { id: "fl", short: "DI", label: "Delantera izquierda" },
  { id: "fr", short: "DD", label: "Delantera derecha" },
  { id: "rl", short: "TI", label: "Trasera izquierda" },
  { id: "rr", short: "TD", label: "Trasera derecha" },
  { id: "spare", short: "Auxilio", label: "Rueda de auxilio" }
];
var TALLER_TIRE_FAULTS = [
  { id: "bordes", label: "Bordes" },
  { id: "centro", label: "Centro" },
  { id: "borde_ext", label: "Borde ext." },
  { id: "borde_int", label: "Borde int." },
  { id: "diagonal", label: "Diagonal" },
  { id: "puntual", label: "Puntual" },
  { id: "banda_irregular", label: "Banda irreg." },
  { id: "abombamiento", label: "Abombamiento" }
];
var TALLER_BODY_VIEWS = [
  { id: "front", label: "Frente" },
  { id: "top", label: "Arriba" },
  { id: "rear", label: "Trasera" },
  { id: "left", label: "Izq" },
  { id: "right", label: "Der" }
];
var TALLER_BODY_KINDS = [
  { id: "rayon", label: "Rayón", glyph: "×", color: "#d97706" },
  { id: "golpe", label: "Golpe", glyph: "○", color: "#dc2626" },
  { id: "abolladura", label: "Abolladura", glyph: "◇", color: "#ea580c" },
  { id: "faltante", label: "Faltante", glyph: "△", color: "#64748b" },
  { id: "rotura", label: "Rotura", glyph: "＋", color: "#b91c1c" },
  { id: "otro", label: "Otro", glyph: "□", color: "#2563eb" }
];
var TALLER_INV_CHIPS = [
  { id: "Documentación", icon: "doc" },
  { id: "Herramientas", icon: "wrench" },
  { id: "Gato", icon: "box" },
  { id: "Extintor", icon: "flame" },
  { id: "Botiquín", icon: "med" },
  { id: "Espejos", icon: "eye" },
  { id: "Radio / estéreo", icon: "radio" },
  { id: "Cargador", icon: "plug" },
  { id: "Alfombras", icon: "mat" },
  { id: "Antena", icon: "ant" }
];
var tallerBodyMarkKind = "rayon";
var tallerBodyMarkSelected = null;
var tallerWizStep = 1;
var tallerWizBound = false;
var tallerWizSession = false;
var tallerWizLookupTimer = null;
var tallerWizDniTimer = null;
var tallerLookupVehicles = [];
function emptyTallerDraft() {
  var now = new Date();
  var pad = function (n) { return n < 10 ? "0" + n : String(n); };
  var local = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate())
    + "T" + pad(now.getHours()) + ":" + pad(now.getMinutes());
  return {
    step: 1,
    customer: { first_name: "", last_name: "", phone: "", document: "" },
    vehicle: { plate: "", brand: "", model: "", year: "", odometer_km: "" },
    checklist: {
      pct: {
        amortiguadores_del: 100,
        amortiguadores_tras: 100,
        discos_freno: 100,
        pastillas_freno: 100,
        discos_freno_tras: 100,
        pastillas_freno_tras: 100
      },
      bad: {},
      text: {},
      components: {},
      findings: {},
      toggles: {},
      motivo: "",
      tires: {},
      body_marks: [],
      inventory: { items: [], missing: [], notes: "" }
    },
    intake: {
      work_type: "",
      intake_at: local,
      fuel_level: "",
      fuel_pct: null,
      fuel_gauge: "analog",
      exterior: "",
      interior: "",
      belongings: "",
      damages: "",
      obs_tren: "",
      obs_fluidos: "",
      obs_tablero: "",
      obs_general: "",
      known_vehicle: false,
      known_customer: false
    },
    savedAt: null
  };
}
var tallerDraft = emptyTallerDraft();
function tallerPctTone(n) {
  if (n >= 75) return "";
  if (n >= 40) return " warn";
  return " bad";
}
function readTallerDraftStorage() {
  try {
    var raw = localStorage.getItem(TALLER_DRAFT_KEY);
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch (e) {
    return null;
  }
}
function writeTallerDraftStorage(draft) {
  try {
    draft.savedAt = new Date().toISOString();
    localStorage.setItem(TALLER_DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch (e) {
    return false;
  }
}
function clearTallerDraftStorage() {
  try { localStorage.removeItem(TALLER_DRAFT_KEY); } catch (e) {}
}
function mergeTallerDraft(base, stored) {
  var d = emptyTallerDraft();
  if (!stored) return d;
  d.step = tallerClampStep(stored.step);
  if (stored.customer) {
    d.customer.first_name = stored.customer.first_name || "";
    d.customer.last_name = stored.customer.last_name || "";
    d.customer.phone = stored.customer.phone || "";
    d.customer.document = stored.customer.document || "";
  }
  if (stored.vehicle) {
    d.vehicle.plate = stored.vehicle.plate || "";
    d.vehicle.brand = stored.vehicle.brand || "";
    d.vehicle.model = stored.vehicle.model || "";
    d.vehicle.year = stored.vehicle.year != null ? String(stored.vehicle.year) : "";
    d.vehicle.odometer_km = stored.vehicle.odometer_km != null ? String(stored.vehicle.odometer_km) : "";
  }
  if (stored.checklist) {
    d.checklist.pct = Object.assign({}, d.checklist.pct, stored.checklist.pct || {});
    d.checklist.bad = Object.assign({}, stored.checklist.bad || {});
    d.checklist.text = Object.assign({}, stored.checklist.text || {});
    d.checklist.components = Object.assign({}, stored.checklist.components || {});
    d.checklist.findings = Object.assign({}, stored.checklist.findings || {});
    d.checklist.toggles = Object.assign({}, stored.checklist.toggles || {});
    d.checklist.motivo = stored.checklist.motivo || "";
    d.checklist.tires = Object.assign({}, stored.checklist.tires || {});
    d.checklist.body_marks = Array.isArray(stored.checklist.body_marks) ? stored.checklist.body_marks.slice() : [];
    d.checklist.inventory = {
      items: Array.isArray(stored.checklist.inventory && stored.checklist.inventory.items)
        ? stored.checklist.inventory.items.slice()
        : [],
      missing: Array.isArray(stored.checklist.inventory && stored.checklist.inventory.missing)
        ? stored.checklist.inventory.missing.slice()
        : [],
      notes: (stored.checklist.inventory && stored.checklist.inventory.notes) || ""
    };
  }
  if (stored.intake) d.intake = Object.assign({}, d.intake, stored.intake);
  var fuelResolved = tallerResolveFuel(d.intake);
  d.intake.fuel_gauge = fuelResolved.gauge;
  d.intake.fuel_pct = fuelResolved.pct;
  d.intake.fuel_level = fuelResolved.level;
  d.savedAt = stored.savedAt || null;
  return d;
}
function tallerSnapPct(n) {
  var steps = TALLER_PCT_STEPS;
  var best = 100;
  var bestD = 1e9;
  var v = Number(n);
  if (!isFinite(v)) return 100;
  for (var i = 0; i < steps.length; i++) {
    var d = Math.abs(steps[i] - v);
    if (d < bestD) { bestD = d; best = steps[i]; }
  }
  return best;
}
function tallerEnsureTire(pos) {
  if (!tallerDraft.checklist.tires) tallerDraft.checklist.tires = {};
  if (!tallerDraft.checklist.tires[pos]) tallerDraft.checklist.tires[pos] = { pct: 100, faults: [] };
  return tallerDraft.checklist.tires[pos];
}
function tallerTiresLegacySummary(tires) {
  if (!tires) return "";
  var parts = [];
  TALLER_TIRE_POS.forEach(function (p) {
    var e = tires[p.id];
    if (!e) return;
    var faults = (e.faults || []).map(function (fid) {
      var hit = TALLER_TIRE_FAULTS.find(function (f) { return f.id === fid; });
      return hit ? hit.label : fid;
    });
    var bit = p.short + " " + (e.pct != null ? e.pct : 100) + "%";
    if (faults.length) bit += " (" + faults.join(", ") + ")";
    parts.push(bit);
  });
  return parts.join(" · ");
}
function tallerBodyLegacySummary(marks) {
  if (!marks || !marks.length) return "";
  var by = {};
  marks.forEach(function (m) {
    var kind = tallerCoerceBodyKind(m.kind);
    if (!by[m.view]) by[m.view] = {};
    by[m.view][kind] = (by[m.view][kind] || 0) + 1;
  });
  return TALLER_BODY_VIEWS.map(function (v) {
    var counts = by[v.id];
    if (!counts) return "";
    var bits = TALLER_BODY_KINDS.filter(function (k) { return counts[k.id]; }).map(function (k) {
      var n = counts[k.id];
      return n + " " + k.label.toLowerCase() + (n > 1 ? "s" : "");
    });
    return v.label + ": " + bits.join(", ");
  }).filter(Boolean).join(" · ");
}
__TALLER_BODY_SVGS__
function tallerBodySvg(view) {
  var map = typeof TALLER_BODY_SVGS !== 'undefined' ? TALLER_BODY_SVGS : {};
  return map[view] || map.front || '';
}
function tallerCoerceBodyKind(raw) {
  var v = String(raw || "").trim().toLowerCase();
  for (var i = 0; i < TALLER_BODY_KINDS.length; i++) {
    if (TALLER_BODY_KINDS[i].id === v) return v;
  }
  if (v === "rayones" || v === "scratch") return "rayon";
  if (v === "dent" || v === "golpeo") return "golpe";
  if (v === "crack" || v === "roto") return "rotura";
  if (v === "missing" || v === "falta") return "faltante";
  return "otro";
}
function tallerBodyKindMeta(kind) {
  var k = tallerCoerceBodyKind(kind);
  return TALLER_BODY_KINDS.find(function (x) { return x.id === k; }) || TALLER_BODY_KINDS[TALLER_BODY_KINDS.length - 1];
}
function tallerBodyMarkGlyph(kind, x, y, id) {
  var cx = (Number(x) || 0.5) * 120;
  var cy = (Number(y) || 0.5) * 100;
  var meta = tallerBodyKindMeta(kind);
  var color = meta.color || "#64748b";
  var pe = ' pointer-events="none"';
  var hit = '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="transparent" stroke="none" pointer-events="auto"/>';
  var gOpen = '<g data-mark-id="' + esc(id || "") + '" style="pointer-events:auto;cursor:pointer">';
  var glyph = "";
  if (meta.id === "golpe") {
    glyph = '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="none" stroke="' + color + '" stroke-width="2.2"' + pe + "/>";
  } else if (meta.id === "abolladura") {
    glyph = '<polygon points="' + cx + "," + (cy - 7) + " " + (cx + 7) + "," + cy + " " + cx + "," + (cy + 7) + " " + (cx - 7) + "," + cy + '" fill="none" stroke="' + color + '" stroke-width="2"' + pe + "/>";
  } else if (meta.id === "faltante") {
    glyph = '<polygon points="' + cx + "," + (cy - 7) + " " + (cx + 6.5) + "," + (cy + 5.5) + " " + (cx - 6.5) + "," + (cy + 5.5) + '" fill="none" stroke="' + color + '" stroke-width="2"' + pe + "/>";
  } else if (meta.id === "rotura") {
    glyph = '<path d="M' + (cx - 5.5) + " " + cy + " H" + (cx + 5.5) + " M" + cx + " " + (cy - 5.5) + " V" + (cy + 5.5) + '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round"' + pe + "/>";
  } else if (meta.id === "otro") {
    glyph = '<rect x="' + (cx - 5) + '" y="' + (cy - 5) + '" width="10" height="10" fill="none" stroke="' + color + '" stroke-width="2"' + pe + "/>";
  } else {
    glyph = '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="800" fill="' + color + '"' + pe + ">×</text>";
  }
  return gOpen + glyph + hit + "</g>";
}
function renderTallerTiresUi(tires) {
  var showSpare = !!(tires && tires.spare);
  var list = TALLER_TIRE_POS.filter(function (p) { return p.id !== "spare" || showSpare; });
  var html = '<button type="button" class="taller-spare-btn' + (showSpare ? " on" : "") + '" data-tire-spare="' + (showSpare ? "0" : "1") + '" aria-pressed="' + (showSpare ? "true" : "false") + '">'
    + (showSpare ? "Quitar rueda de auxilio" : "Sumar rueda de auxilio")
    + "</button>";
  list.forEach(function (p) {
    var e = (tires && tires[p.id]) || { pct: 100, faults: [] };
    var pct = tallerSnapPct(e.pct);
    var faults = e.faults || [];
    html += '<div class="tire-block" data-tire="' + p.id + '">'
      + '<div class="ttl"><span>' + esc(p.short) + ' · ' + esc(p.label) + '</span><span class="tabular">' + pct + "%</span></div>"
      + '<div class="pct-fill' + tallerPctTone(pct) + '"><i style="width:' + pct + '%"></i></div>'
      + '<div class="pct-chips" role="group" aria-label="Desgaste ' + esc(p.label) + '">'
      + TALLER_PCT_STEPS.map(function (s) {
        return '<button type="button" data-tire-pct="' + p.id + '" data-v="' + s + '"' + (s === pct ? ' class="on"' : "") + ">" + s + "%</button>";
      }).join("")
      + "</div>"
      + '<div class="tire-faults"><div class="lab">Fallas</div><div class="tire-fault-grid" role="group" aria-label="Fallas ' + esc(p.label) + '">'
      + TALLER_TIRE_FAULTS.map(function (f) {
        var on = faults.indexOf(f.id) >= 0;
        return '<button type="button" data-tire-fault="' + p.id + '" data-v="' + f.id + '"' + (on ? ' class="on bad"' : "") + ' aria-pressed="' + (on ? "true" : "false") + '">' + esc(f.label) + "</button>";
      }).join("")
      + "</div></div></div>";
  });
  return html;
}
function tallerInvIcon(icon) {
  var common = ' viewBox="0 0 24 24" aria-hidden="true"';
  if (icon === "doc") return "<svg" + common + '><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>';
  if (icon === "wrench") return "<svg" + common + '><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/></svg>';
  if (icon === "box") return "<svg" + common + '><path d="M12 3 20 7.5 12 12 4 7.5z"/><path d="M4 7.5V16.5L12 21l8-4.5V7.5"/><path d="M12 12v9"/></svg>';
  if (icon === "flame") return "<svg" + common + '><path d="M12 3c2 3 1 5-1 7 3 0 6 2 6 6a5 5 0 0 1-10 0c0-4 3-7 5-13z"/></svg>';
  if (icon === "med") return "<svg" + common + '><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M12 9v6M9 12h6"/></svg>';
  if (icon === "eye") return "<svg" + common + '><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></svg>';
  if (icon === "radio") return "<svg" + common + '><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8 17 4"/><circle cx="8" cy="14" r="1.5"/></svg>';
  if (icon === "plug") return "<svg" + common + '><path d="M9 7v4M15 7v4M7 11h10v2a5 5 0 0 1-10 0zM12 18v3"/></svg>';
  if (icon === "ant") return "<svg" + common + '><path d="M12 14v7M9 4l3 6 3-6"/><circle cx="12" cy="12" r="2"/></svg>';
  return "<svg" + common + '><rect x="5" y="8" width="14" height="10" rx="1"/></svg>';
}
function tallerInvState(inv, chip) {
  inv = inv || { items: [], missing: [] };
  if ((inv.items || []).indexOf(chip) >= 0) return "presente";
  if ((inv.missing || []).indexOf(chip) >= 0) return "faltante";
  return "no_revisado";
}
function tallerCycleInv(inv, chip) {
  var st = tallerInvState(inv, chip);
  if (st === "no_revisado") return tallerSetInv(inv, chip, "presente");
  if (st === "presente") return tallerSetInv(inv, chip, "faltante");
  return tallerSetInv(inv, chip, "no_revisado");
}
function tallerSetInv(inv, chip, state) {
  inv = inv || { items: [], missing: [], notes: "" };
  var items = (inv.items || []).slice();
  var missing = (inv.missing || []).slice();
  function without(arr) { return arr.filter(function (x) { return x !== chip; }); }
  if (state === "presente") return { items: without(items).concat([chip]), missing: without(missing), notes: inv.notes || "" };
  if (state === "faltante") return { items: without(items), missing: without(missing).concat([chip]), notes: inv.notes || "" };
  return { items: without(items), missing: without(missing), notes: inv.notes || "" };
}
function renderTallerBodyMapUi(marks) {
  marks = Array.isArray(marks) ? marks : [];
  var counts = {};
  marks.forEach(function (m) {
    var k = tallerCoerceBodyKind(m.kind);
    counts[k] = (counts[k] || 0) + 1;
  });
  var selected = tallerBodyMarkSelected
    ? marks.find(function (m) { return m.id === tallerBodyMarkSelected; })
    : null;
  if (tallerBodyMarkSelected && !selected) tallerBodyMarkSelected = null;
  var html = "";
  if (marks.length) {
    html += '<div class="body-mark-counts">'
      + TALLER_BODY_KINDS.filter(function (k) { return counts[k.id]; }).map(function (k) {
        var n = counts[k.id];
        var lab = k.id === "rayon" ? (n > 1 ? "rayones" : "rayón") : (k.label.toLowerCase() + (n > 1 ? "s" : ""));
        return '<span style="color:' + k.color + '">' + k.glyph + ' ' + n + ' ' + esc(lab) + '</span>';
      }).join("")
      + "</div>";
  }
  html += '<div class="body-kind-row">'
    + TALLER_BODY_KINDS.map(function (k) {
      return '<button type="button" data-body-kind="' + k.id + '"' + (tallerBodyMarkKind === k.id ? ' class="on"' : "") + '><span class="g" style="color:' + (tallerBodyMarkKind === k.id ? "inherit" : k.color) + '">' + k.glyph + "</span>" + esc(k.label) + "</button>";
    }).join("")
    + "</div>"
    + '<div class="body-map-grid">';
  TALLER_BODY_VIEWS.forEach(function (v) {
    var viewMarks = marks.filter(function (m) { return m.view === v.id; });
    html += '<div class="body-map-card"><div class="lab">' + esc(v.label) + "</div>"
      + '<svg viewBox="0 0 120 100" data-body-view="' + v.id + '" role="img" aria-label="Croquis ' + esc(v.label) + '">'
      + tallerBodySvg(v.id)
      + viewMarks.map(function (m) { return tallerBodyMarkGlyph(m.kind, m.x, m.y, m.id); }).join("")
      + "</svg></div>";
  });
  html += "</div>";
  if (selected) {
    var viewLab = (TALLER_BODY_VIEWS.find(function (v) { return v.id === selected.view; }) || {}).label || selected.view;
    var kindLab = tallerBodyKindMeta(selected.kind).label;
    html += '<div class="body-mark-edit" data-body-edit="' + esc(selected.id) + '">'
      + '<div class="row"><strong>' + esc(viewLab) + " · " + esc(kindLab) + "</strong>"
      + '<span><button type="button" data-body-del="' + esc(selected.id) + '">Quitar</button>'
      + '<button type="button" data-body-close="1" style="color:#64748b">Cerrar</button></span></div>'
      + '<label for="tiBodyNote">Nota (opcional)</label>'
      + '<input id="tiBodyNote" data-body-note="' + esc(selected.id) + '" placeholder="Detalle del daño…" value="' + esc(selected.note || "") + '" />'
      + '<div class="chip-row cols-4" style="margin-top:8px">'
      + TALLER_BODY_KINDS.map(function (k) {
        return '<button type="button" data-body-rekind="' + esc(selected.id) + '" data-v="' + k.id + '"' + (tallerCoerceBodyKind(selected.kind) === k.id ? ' class="on"' : "") + ">" + k.glyph + " " + esc(k.label) + "</button>";
      }).join("")
      + "</div></div>";
  }
  if (marks.length) {
    html += '<ul class="body-mark-list">'
      + marks.map(function (m) {
        var viewLab = (TALLER_BODY_VIEWS.find(function (v) { return v.id === m.view; }) || {}).label || m.view;
        var meta = tallerBodyKindMeta(m.kind);
        var sel = selected && selected.id === m.id;
        return '<li' + (sel ? ' class="on"' : "") + '><button type="button" data-body-sel="' + esc(m.id) + '" style="flex:1;text-align:left;background:transparent;color:inherit;border:0;padding:0;min-height:0">'
          + '<span style="color:' + meta.color + ';font-weight:800;margin-right:4px">' + meta.glyph + "</span>"
          + esc(viewLab) + " · " + esc(meta.label) + (m.note ? " — " + esc(m.note) : "")
          + "</button>"
          + '<button type="button" data-body-del="' + esc(m.id) + '">Quitar</button></li>';
      }).join("")
      + "</ul>";
  } else {
    html += '<p class="note" style="margin-top:8px">Todavía no hay marcas. Elegí un tipo y tocá el croquis.</p>';
  }
  return html;
}
function renderTallerInventoryUi(inv) {
  inv = inv || { items: [], missing: [], notes: "" };
  return '<div class="taller-inv-list">'
    + TALLER_INV_CHIPS.map(function (chip) {
      var st = tallerInvState(inv, chip.id);
      return '<div class="taller-inv-row" data-inv="' + esc(chip.id) + '">'
        + '<div class="lab">' + tallerInvIcon(chip.icon) + '<span>' + esc(chip.id) + "</span></div>"
        + '<div class="taller-seg" role="group" aria-label="' + esc(chip.id) + '">'
        + '<button type="button" data-inv-set="' + esc(chip.id) + '" data-v="presente"' + (st === "presente" ? ' class="on ok"' : "") + ' aria-pressed="' + (st === "presente" ? "true" : "false") + '">Presente</button>'
        + '<button type="button" data-inv-set="' + esc(chip.id) + '" data-v="faltante"' + (st === "faltante" ? ' class="on bad"' : "") + ' aria-pressed="' + (st === "faltante" ? "true" : "false") + '" aria-label="Faltante">Falta</button>'
        + '<button type="button" data-inv-set="' + esc(chip.id) + '" data-v=""' + (st === "no_revisado" ? ' class="on"' : "") + ' aria-pressed="' + (st === "no_revisado" ? "true" : "false") + '" aria-label="Sin revisar">—</button>'
        + "</div></div>";
    }).join("")
    + "</div>"
    + tallerObsField("tiInvNotes", "Notas inventario", "Detalle del inventario…", inv.notes || "");
}
function tallerLlantasField(id, value) {
  return '<div class="taller-llantas" data-chip-field="' + id + '">'
    + '<div class="lab">Llantas</div>'
    + '<input type="hidden" id="' + id + '" value="' + esc(value || "") + '" />'
    + '<div class="taller-abs-grid" role="group" aria-label="Llantas">'
    + TALLER_COND_UI.map(function (opt) {
      var tone = tallerChipTone(opt.label);
      var cls = value === opt.v ? (' class="on' + (tone ? " " + tone : "") + '"') : "";
      return '<button type="button" data-chip-set="' + id + '" data-v="' + esc(opt.v) + '"' + cls + ">" + esc(opt.label) + "</button>";
    }).join("")
    + '<button type="button" class="span2' + (!value ? " on" : "") + '" data-chip-set="' + id + '" data-v="">Sin revisar</button>'
    + "</div></div>";
}
function captureTallerStepFields() {
  function val(id) { return (($(id) && $(id).value) || "").trim(); }
  if (tallerWizStep === 1) {
    tallerDraft.customer.first_name = val("tiFirst");
    tallerDraft.customer.last_name = val("tiLast");
    tallerDraft.customer.phone = val("tiPhone");
    tallerDraft.customer.document = val("tiDni");
    tallerDraft.vehicle.plate = val("tiPlate").toUpperCase();
    tallerDraft.vehicle.brand = val("tiBrand");
    tallerDraft.vehicle.model = val("tiModel");
    tallerDraft.vehicle.year = val("tiYear");
    tallerDraft.vehicle.odometer_km = val("tiKm");
    tallerDraft.intake.intake_at = val("tiIntakeAt");
    tallerDraft.intake.work_type = val("tiWorkType");
    tallerDraft.checklist.motivo = val("tiMotivo");
  } else if (tallerWizStep === 2) {
    ["tiAmortDel", "tiAmortTras", "tiDiscos", "tiPastillas", "tiDiscosTras", "tiPastillasTras"].forEach(function (id) {
      var map = {
        tiAmortDel: "amortiguadores_del",
        tiAmortTras: "amortiguadores_tras",
        tiDiscos: "discos_freno",
        tiPastillas: "pastillas_freno",
        tiDiscosTras: "discos_freno_tras",
        tiPastillasTras: "pastillas_freno_tras"
      };
      var key = map[id];
      var el = $(id);
      if (el) tallerDraft.checklist.pct[key] = Number(el.value || 100);
      if ($(id + "Bad")) tallerDraft.checklist.bad[key] = !!$(id + "Bad").checked;
    });
    ["tiResortes", "tiRuleDel", "tiRuleTras", "tiFuelleDir"].forEach(function (id) {
      var map = { tiResortes: "resortes", tiRuleDel: "ruleman_del", tiRuleTras: "ruleman_tras", tiFuelleDir: "fuelle_direccion" };
      tallerDraft.checklist.text[map[id]] = val(id);
    });
    var comps = {};
    var findings = {};
    document.querySelectorAll("#tallerIngresoBody input[data-comp]").forEach(function (node) {
      if (!node.checked) return;
      var key = node.getAttribute("data-comp");
      if (!key) return;
      comps[key] = true;
      var base = node.getAttribute("data-comp-base");
      if (base) comps[base] = true;
    });
    document.querySelectorAll("#tallerIngresoBody [data-finding-part]").forEach(function (card) {
      var part = card.getAttribute("data-finding-part");
      if (!part) return;
      var finding = {};
      var izq = card.querySelector('input[data-comp-side="izq"]');
      var der = card.querySelector('input[data-comp-side="der"]');
      if (izq && izq.checked) finding.izq = true;
      if (der && der.checked) finding.der = true;
      var flags = [];
      card.querySelectorAll("button[data-finding-flag].on").forEach(function (btn) {
        var f = btn.getAttribute("data-finding-flag");
        if (f) flags.push(f);
      });
      if (flags.length) finding.flags = flags;
      var noteEl = card.querySelector("[data-finding-note]");
      if (noteEl && String(noteEl.value || "").trim()) finding.note = String(noteEl.value).trim();
      if (finding.izq || finding.der || finding.flags || finding.note) findings[part] = finding;
    });
    tallerDraft.checklist.components = comps;
    tallerDraft.checklist.findings = findings;
    tallerDraft.intake.obs_tren = val("tiObsTren");
  } else if (tallerWizStep === 3) {
    tallerDraft.checklist.text.aceite_motor = val("tiAceiteMot");
    tallerDraft.checklist.text.aceite_transmision = val("tiAceiteTra");
    tallerDraft.checklist.text.aceite_direccion = val("tiAceiteDir");
    tallerDraft.intake.obs_fluidos = val("tiObsFluidos");
  } else if (tallerWizStep === 4) {
    tallerDraft.checklist.text.abs = val("tiAbs");
    TALLER_TOGGLE_UI.forEach(function (t) {
      var hidden = $("tiTog_" + t.id);
      if (!hidden || hidden.value === "") delete tallerDraft.checklist.toggles[t.id];
      else tallerDraft.checklist.toggles[t.id] = hidden.value === "fail";
    });
    tallerDraft.intake.obs_tablero = val("tiObsTablero");
  } else if (tallerWizStep === 5) {
    tallerDraft.checklist.text.llantas = val("tiLlantas");
    var fuelPctRaw = val("tiFuelPct");
    var fuelGaugeRaw = val("tiFuelGauge") || tallerDraft.intake.fuel_gauge || "analog";
    tallerDraft.intake.fuel_gauge = fuelGaugeRaw === "digital" ? "digital" : "analog";
    if (fuelPctRaw === "" || ($("tiFuelPct") && $("tiFuelPct").value === "")) {
      tallerDraft.intake.fuel_pct = null;
      tallerDraft.intake.fuel_level = "";
    } else if (fuelPctRaw !== "" && fuelPctRaw != null) {
      tallerApplyFuelPct(Number(fuelPctRaw));
    }
    tallerDraft.intake.interior = val("tiInterior");
    tallerDraft.intake.damages = val("tiDamages");
    tallerDraft.intake.obs_general = val("tiObsGeneral");
    if (!tallerDraft.checklist.inventory) tallerDraft.checklist.inventory = { items: [], missing: [], notes: "" };
    tallerDraft.checklist.inventory.notes = val("tiInvNotes");
    var bodyNoteEl = $("tiBodyNote");
    if (bodyNoteEl) {
      var editId = bodyNoteEl.getAttribute("data-body-note");
      if (editId && tallerDraft.checklist.body_marks) {
        tallerDraft.checklist.body_marks.forEach(function (m) {
          if (m.id === editId) {
            var note = (bodyNoteEl.value || "").trim();
            if (note) m.note = note; else delete m.note;
          }
        });
      }
    }
    var tireSum = tallerTiresLegacySummary(tallerDraft.checklist.tires);
    if (tireSum) tallerDraft.checklist.text.neumaticos = tireSum;
    var bodySum = tallerBodyLegacySummary(tallerDraft.checklist.body_marks);
    if (bodySum) tallerDraft.intake.exterior = bodySum;
    var invItems = (tallerDraft.checklist.inventory.items || []).slice();
    var invMissing = (tallerDraft.checklist.inventory.missing || []).slice();
    var invNotes = (tallerDraft.checklist.inventory.notes || "").trim();
    var belongParts = [];
    if (invItems.length) belongParts.push(invItems.join(", "));
    if (invMissing.length) belongParts.push("Falta: " + invMissing.join(", "));
    if (invNotes) belongParts.push(invNotes);
    tallerDraft.intake.belongings = belongParts.join(" · ");
  }
  tallerDraft.step = tallerWizStep;
}
function buildTallerChecklistPayload() {
  var tires = Object.assign({}, tallerDraft.checklist.tires || {});
  var marks = Array.isArray(tallerDraft.checklist.body_marks) ? tallerDraft.checklist.body_marks.slice() : [];
  var inv = tallerDraft.checklist.inventory || { items: [], missing: [], notes: "" };
  var tireSum = tallerTiresLegacySummary(tires);
  var bodySum = tallerBodyLegacySummary(marks);
  var invItems = Array.isArray(inv.items) ? inv.items.slice() : [];
  var invMissing = Array.isArray(inv.missing) ? inv.missing.slice() : [];
  var invNotes = (inv.notes || "").trim();
  var belongingsParts = [];
  if (invItems.length) belongingsParts.push(invItems.join(", "));
  if (invMissing.length) belongingsParts.push("Falta: " + invMissing.join(", "));
  if (invNotes) belongingsParts.push(invNotes);
  var belongings = belongingsParts.join(" · ") || tallerDraft.intake.belongings || "";
  var text = Object.assign({}, tallerDraft.checklist.text);
  if (tireSum) text.neumaticos = tireSum;
  var ck = {
    pct: Object.assign({}, tallerDraft.checklist.pct),
    bad: Object.assign({}, tallerDraft.checklist.bad),
    text: text,
    components: Object.assign({}, tallerDraft.checklist.components),
    findings: Object.assign({}, tallerDraft.checklist.findings || {}),
    toggles: Object.assign({}, tallerDraft.checklist.toggles),
    motivo: (tallerDraft.checklist.motivo || "").trim(),
    tires: tires,
    body_marks: marks.map(function (m) {
      return Object.assign({}, m, { kind: tallerCoerceBodyKind(m.kind) });
    }),
    inventory: (function () {
      var out = { items: invItems, notes: invNotes };
      if (invMissing.length) out.missing = invMissing;
      return out;
    })(),
    intake: {
      work_type: tallerDraft.intake.work_type || "",
      intake_at: tallerDraft.intake.intake_at || "",
      fuel_level: tallerDraft.intake.fuel_level || "",
      fuel_pct: tallerDraft.intake.fuel_pct == null ? null : tallerDraft.intake.fuel_pct,
      fuel_gauge: tallerDraft.intake.fuel_gauge === "digital" ? "digital" : "analog",
      exterior: bodySum || tallerDraft.intake.exterior || "",
      interior: tallerDraft.intake.interior || "",
      belongings: belongings,
      damages: tallerDraft.intake.damages || "",
      obs_tren: tallerDraft.intake.obs_tren || "",
      obs_fluidos: tallerDraft.intake.obs_fluidos || "",
      obs_tablero: tallerDraft.intake.obs_tablero || "",
      obs_general: tallerDraft.intake.obs_general || ""
    }
  };
  if (tallerDraft.intake.work_type && ck.motivo.indexOf(tallerDraft.intake.work_type) < 0) {
    ck.motivo = (tallerDraft.intake.work_type + (ck.motivo ? " · " + ck.motivo : "")).trim();
  }
  return ck;
}
/** Soft guidance only (no hard truncate of existing notes). */
var TALLER_OBS_SOFT_LIMIT = 500;
function tallerObsField(id, label, placeholder, value) {
  var text = value == null ? "" : String(value);
  var n = text.length;
  return '<div class="obs-field" data-obs-field="' + esc(id) + '">'
    + '<div class="obs-lab"><span>' + esc(label) + '</span>'
    + '<span class="cnt" data-obs-count="' + esc(id) + '">' + n + " / " + TALLER_OBS_SOFT_LIMIT + "</span></div>"
    + '<textarea id="' + esc(id) + '" rows="3" placeholder="' + esc(placeholder) + '">' + esc(text) + "</textarea>"
    + "</div>";
}
function tallerAutogrowTextarea(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = Math.max(88, el.scrollHeight) + "px";
}
function bindTallerObsFields(root) {
  if (!root) return;
  root.querySelectorAll(".obs-field textarea").forEach(function (ta) {
    tallerAutogrowTextarea(ta);
    ta.addEventListener("input", function () {
      tallerAutogrowTextarea(ta);
      var wrap = ta.closest("[data-obs-field]");
      var id = wrap && wrap.getAttribute("data-obs-field");
      var cnt = id ? root.querySelector('[data-obs-count="' + id + '"]') : null;
      if (cnt) {
        var n = (ta.value || "").length;
        cnt.textContent = n + " / " + TALLER_OBS_SOFT_LIMIT;
        cnt.style.color = n > TALLER_OBS_SOFT_LIMIT ? "#dc2626" : "";
      }
    });
  });
}
function tallerPctWearLabel(n, badOn) {
  if (badOn) return { cls: "bad", text: "Mal estado" };
  if (n >= 75) return { cls: "ok", text: "Buen desgaste" };
  if (n >= 40) return { cls: "warn", text: "Atención" };
  return { cls: "bad", text: "Crítico" };
}
function tallerPctField(id, label, value, badOn) {
  var n = value == null ? 100 : Number(value);
  if (!isFinite(n)) n = 100;
  n = Math.max(0, Math.min(100, Math.round(n)));
  var wear = tallerPctWearLabel(n, badOn);
  return '<div class="pct-block" data-pct="' + id + '">'
    + '<div class="pct-head"><span>' + esc(label) + '</span><span class="pct-val" id="' + id + 'Val">' + n + "%</span></div>"
    + '<div class="pct-fill' + tallerPctTone(n) + '" id="' + id + 'Fill"><i style="width:' + n + '%"></i></div>'
    + '<span class="pct-tone ' + wear.cls + '" id="' + id + 'Tone">' + esc(wear.text) + "</span>"
    + '<input type="hidden" id="' + id + '" value="' + n + '" />'
    + '<div class="pct-slider-wrap">'
    + '<input type="range" class="pct-slider" id="' + id + 'Range" data-pct-range="' + id + '" min="0" max="100" step="1" value="' + n + '" aria-label="' + esc(label) + ' desgaste" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + n + '" />'
    + "</div>"
    + '<label class="taller-chip" style="margin-top:8px"><input type="checkbox" id="' + id + 'Bad"' + (badOn ? " checked" : "") + ' /> En mal estado</label>'
    + "</div>";
}
function tallerChipTone(lab) {
  var s = String(lab || "");
  if (s === "Bueno" || s === "OK" || s === "Correcto" || s === "nuevo" || s === "claro") return "ok";
  if (s === "Regular" || s === "Revisar" || s === "medio" || s === "Testigo") return "warn";
  if (s === "Malo" || s === "Mal" || s === "Cambiar" || s === "Con falla" || s === "oscuro") return "bad";
  return "";
}
function tallerChipField(id, label, options, value) {
  var opts = options.map(function (opt) {
    var v = typeof opt === "string" ? opt : opt.v;
    var lab = typeof opt === "string" ? opt : opt.label;
    var tone = tallerChipTone(lab);
    var onCls = value === v ? (' class="on' + (tone ? " " + tone : "") + '"') : "";
    return '<button type="button" data-chip-set="' + id + '" data-v="' + esc(v) + '"' + onCls + ">" + esc(lab) + "</button>";
  }).join("");
  return '<div class="cond-card" data-chip-field="' + id + '">'
    + '<div class="lab">' + esc(label) + "</div>"
    + '<input type="hidden" id="' + id + '" value="' + esc(value || "") + '" />'
    + '<div class="chip-row cols-4">' + opts
    + '<button type="button" data-chip-set="' + id + '" data-v=""' + (!value ? ' class="on"' : "") + ">No revisado</button>"
    + "</div></div>";
}
function tallerOilField(id, label, value) {
  var chosen = TALLER_OIL.find(function (o) { return o.id === value; });
  var idx = TALLER_OIL.findIndex(function (o) { return o.id === value; });
  var fill = idx >= 0 ? ((idx + 1) / TALLER_OIL.length) * 100 : 0;
  return '<div class="oil-block" data-oil="' + id + '">'
    + '<div class="lab">' + esc(label) + '</div>'
    + '<div class="val" id="' + id + 'Val">' + esc(chosen ? chosen.label : "Sin indicar") + "</div>"
    + '<div class="oil-track" id="' + id + 'Track"><i style="width:' + fill + "%;background:" + (chosen ? chosen.color : "transparent") + '"></i></div>'
    + '<input type="hidden" id="' + id + '" value="' + esc(value || "") + '" />'
    + '<div class="oil-grid">'
    + TALLER_OIL.map(function (o, i) {
      return '<button type="button" data-oil-set="' + id + '" data-v="' + o.id + '" data-i="' + i + '"' + (value === o.id ? ' class="on"' : "") + ">"
        + '<span class="oil-swatch" style="background:' + o.color + '"></span>' + esc(o.label) + "</button>";
    }).join("")
    + "</div></div>";
}
function tallerAbsField(id, value) {
  return '<div class="taller-abs" data-chip-field="' + id + '">'
    + '<input type="hidden" id="' + id + '" value="' + esc(value || "") + '" />'
    + '<div class="taller-abs-grid" role="group" aria-label="ABS">'
    + TALLER_ABS_UI.map(function (opt) {
      var on = value === opt.v;
      var cls = on ? (' class="on' + (opt.tone ? " " + opt.tone : "") + '"') : "";
      return '<button type="button" data-chip-set="' + id + '" data-v="' + esc(opt.v) + '"' + cls + ">" + esc(opt.label) + "</button>";
    }).join("")
    + '<button type="button" class="span2' + (!value ? " on" : "") + '" data-chip-set="' + id + '" data-v="">Sin revisar</button>'
    + "</div></div>";
}
function tallerToggleField(id, label, state) {
  // state: "" | "ok" | "fail" — segmento táctil de 3 opciones (cabe en 360px)
  return '<div class="taller-tog-row" data-tog="' + id + '">'
    + '<div class="lab">' + esc(label) + "</div>"
    + '<input type="hidden" id="tiTog_' + id + '" value="' + esc(state || "") + '" />'
    + '<div class="taller-seg" role="group" aria-label="' + esc(label) + '">'
    + '<button type="button" data-tog-set="' + id + '" data-v="ok"' + (state === "ok" ? ' class="on ok"' : "") + ' aria-pressed="' + (state === "ok" ? "true" : "false") + '">OK</button>'
    + '<button type="button" data-tog-set="' + id + '" data-v="fail"' + (state === "fail" ? ' class="on bad"' : "") + ' aria-pressed="' + (state === "fail" ? "true" : "false") + '" aria-label="Con falla">Falla</button>'
    + '<button type="button" data-tog-set="' + id + '" data-v=""' + (!state ? ' class="on"' : "") + ' aria-pressed="' + (!state ? "true" : "false") + '" aria-label="Sin revisar">—</button>'
    + "</div></div>";
}
var tallerBodyMarkGuard = 0;
function tallerPaintPctLive(id, n, badOn) {
  n = Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
  var hidden = $(id);
  var fill = $(id + "Fill");
  var val = $(id + "Val");
  var toneEl = $(id + "Tone");
  var range = $(id + "Range");
  if (hidden) hidden.value = String(n);
  if (range && Number(range.value) !== n) range.value = String(n);
  if (range) range.setAttribute("aria-valuenow", String(n));
  if (fill) {
    fill.className = "pct-fill" + tallerPctTone(n);
    fill.innerHTML = '<i style="width:' + n + '%"></i>';
  }
  if (val) val.textContent = n + "%";
  if (toneEl) {
    var wear = tallerPctWearLabel(n, !!badOn);
    toneEl.className = "pct-tone " + wear.cls;
    toneEl.textContent = wear.text;
  }
}
function bindTallerIngresoControls(root) {
  // Bind once on the stable #tallerIngresoBody node. Replacing innerHTML does NOT
  // clear listeners on the root — removing data-bound and re-binding caused N marks per tap.
  if (!root || root.getAttribute("data-bound") === "1") return;
  root.setAttribute("data-bound", "1");
  root.addEventListener("input", function (ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var pctRange = t.getAttribute("data-pct-range");
    if (!pctRange) return;
    var badEl = $(pctRange + "Bad");
    tallerPaintPctLive(pctRange, t.value, !!(badEl && badEl.checked));
  });
  root.addEventListener("change", function (ev) {
    var t = ev.target;
    if (!t || t.id == null) return;
    if (/Bad$/.test(t.id) && t.type === "checkbox") {
      var base = t.id.replace(/Bad$/, "");
      var hidden = $(base);
      tallerPaintPctLive(base, hidden ? hidden.value : 100, !!t.checked);
    }
  });
  root.addEventListener("click", function (ev) {
    var t = ev.target.closest
      ? (ev.target.closest("[data-pct-set],[data-chip-set],[data-oil-set],[data-tog-set],[data-comp-btn],[data-comp-side],[data-fuel-set],[data-fuel-gauge],[data-fuel-clear],[data-fuel-snap],[data-work-set],[data-tire-pct],[data-tire-fault],[data-tire-spare],[data-body-kind],[data-body-view],[data-body-del],[data-body-sel],[data-body-close],[data-body-rekind],[data-mark-id],[data-inv-chip],[data-inv-set]") || ev.target)
      : ev.target;
    if (!t || !t.getAttribute) return;
    function stashStep5Text() {
      if (tallerWizStep !== 5) return;
      var invNotes = $("tiInvNotes");
      if (invNotes) {
        if (!tallerDraft.checklist.inventory) tallerDraft.checklist.inventory = { items: [], missing: [], notes: "" };
        tallerDraft.checklist.inventory.notes = (invNotes.value || "").trim();
      }
      var bodyNote = $("tiBodyNote");
      if (bodyNote) {
        var nid = bodyNote.getAttribute("data-body-note");
        if (nid && tallerDraft.checklist.body_marks) {
          tallerDraft.checklist.body_marks.forEach(function (m) {
            if (m.id === nid) {
              var note = (bodyNote.value || "").trim();
              if (note) m.note = note; else delete m.note;
            }
          });
        }
      }
      var damages = $("tiDamages");
      if (damages) tallerDraft.intake.damages = (damages.value || "").trim();
      var interior = $("tiInterior");
      if (interior) tallerDraft.intake.interior = (interior.value || "").trim();
      var obs = $("tiObsGeneral");
      if (obs) tallerDraft.intake.obs_general = (obs.value || "").trim();
      var llantas = $("tiLlantas");
      if (llantas) tallerDraft.checklist.text.llantas = (llantas.value || "").trim();
      var fuelPctEl = $("tiFuelPct");
      var fuelGaugeEl = $("tiFuelGauge");
      if (fuelGaugeEl) {
        tallerDraft.intake.fuel_gauge = fuelGaugeEl.value === "digital" ? "digital" : "analog";
      }
      if (fuelPctEl) {
        if (fuelPctEl.value === "") {
          tallerDraft.intake.fuel_pct = null;
          tallerDraft.intake.fuel_level = "";
        } else {
          tallerApplyFuelPct(Number(fuelPctEl.value));
        }
      } else {
        var fuel = $("tiFuel");
        if (fuel) tallerDraft.intake.fuel_level = (fuel.value || "").trim();
      }
    }
    var tirePct = t.getAttribute("data-tire-pct");
    if (tirePct) {
      ev.preventDefault();
      stashStep5Text();
      var entry = tallerEnsureTire(tirePct);
      entry.pct = tallerSnapPct(t.getAttribute("data-v"));
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var tireFault = t.getAttribute("data-tire-fault");
    if (tireFault) {
      ev.preventDefault();
      stashStep5Text();
      var tireEnt = tallerEnsureTire(tireFault);
      var fid = t.getAttribute("data-v") || "";
      var idx = (tireEnt.faults || []).indexOf(fid);
      if (idx >= 0) tireEnt.faults.splice(idx, 1);
      else tireEnt.faults.push(fid);
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var tireSpare = t.getAttribute("data-tire-spare");
    if (tireSpare != null) {
      ev.preventDefault();
      stashStep5Text();
      if (!tallerDraft.checklist.tires) tallerDraft.checklist.tires = {};
      if (tireSpare === "1") tallerDraft.checklist.tires.spare = { pct: 100, faults: [] };
      else delete tallerDraft.checklist.tires.spare;
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var bodyKind = t.getAttribute("data-body-kind");
    if (bodyKind) {
      ev.preventDefault();
      ev.stopPropagation();
      stashStep5Text();
      tallerBodyMarkKind = bodyKind;
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var bodyDel = t.getAttribute("data-body-del");
    if (bodyDel) {
      ev.preventDefault();
      ev.stopPropagation();
      stashStep5Text();
      tallerDraft.checklist.body_marks = (tallerDraft.checklist.body_marks || []).filter(function (m) { return m.id !== bodyDel; });
      if (tallerBodyMarkSelected === bodyDel) tallerBodyMarkSelected = null;
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var bodyClose = t.getAttribute("data-body-close");
    if (bodyClose != null) {
      ev.preventDefault();
      stashStep5Text();
      tallerBodyMarkSelected = null;
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var bodySel = t.getAttribute("data-body-sel") || t.getAttribute("data-mark-id");
    if (bodySel) {
      ev.preventDefault();
      ev.stopPropagation();
      stashStep5Text();
      tallerBodyMarkSelected = bodySel;
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var bodyRekind = t.getAttribute("data-body-rekind");
    if (bodyRekind) {
      ev.preventDefault();
      stashStep5Text();
      var nextKind = tallerCoerceBodyKind(t.getAttribute("data-v"));
      (tallerDraft.checklist.body_marks || []).forEach(function (m) {
        if (m.id === bodyRekind) m.kind = nextKind;
      });
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var bodyView = t.getAttribute("data-body-view");
    if (bodyView) {
      ev.preventDefault();
      ev.stopPropagation();
      var now = Date.now();
      if (now - tallerBodyMarkGuard < 280) return;
      tallerBodyMarkGuard = now;
      stashStep5Text();
      // Si el clic fue sobre una marca existente, ya se manejó con data-mark-id.
      var svg = t.tagName === "svg" || t.tagName === "SVG" ? t : (t.closest && t.closest("svg[data-body-view]"));
      if (!svg) return;
      var rect = svg.getBoundingClientRect();
      var clientX = ev.clientX;
      var clientY = ev.clientY;
      if ((!clientX && clientX !== 0) && ev.changedTouches && ev.changedTouches[0]) {
        clientX = ev.changedTouches[0].clientX;
        clientY = ev.changedTouches[0].clientY;
      }
      var x = rect.width ? (clientX - rect.left) / rect.width : 0.5;
      var y = rect.height ? (clientY - rect.top) / rect.height : 0.5;
      if (x < 0) x = 0; if (x > 1) x = 1;
      if (y < 0) y = 0; if (y > 1) y = 1;
      if (!tallerDraft.checklist.body_marks) tallerDraft.checklist.body_marks = [];
      var newId = "bm_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      tallerDraft.checklist.body_marks.push({
        id: newId,
        view: bodyView,
        x: x,
        y: y,
        kind: tallerCoerceBodyKind(tallerBodyMarkKind || "rayon")
      });
      tallerBodyMarkSelected = newId;
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var invSet = t.getAttribute("data-inv-set");
    if (invSet != null) {
      ev.preventDefault();
      stashStep5Text();
      var invNext = t.getAttribute("data-v") || "";
      var invState = invNext === "presente" || invNext === "faltante" ? invNext : "no_revisado";
      tallerDraft.checklist.inventory = tallerSetInv(tallerDraft.checklist.inventory, invSet, invState);
      var invRow = t.closest("[data-inv]") || t.parentNode;
      if (invRow && invRow.querySelectorAll) {
        invRow.querySelectorAll("[data-inv-set]").forEach(function (btn) {
          var v = btn.getAttribute("data-v") || "";
          var active = v === invNext;
          btn.classList.toggle("on", active);
          btn.classList.toggle("ok", active && v === "presente");
          btn.classList.toggle("bad", active && v === "faltante");
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }
      return;
    }
    var invChip = t.getAttribute("data-inv-chip");
    if (invChip != null) {
      ev.preventDefault();
      stashStep5Text();
      tallerDraft.checklist.inventory = tallerCycleInv(tallerDraft.checklist.inventory, invChip);
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var pctSet = t.getAttribute("data-pct-set");
    if (pctSet) {
      var n = Number(t.getAttribute("data-v") || "0");
      var badEl = $(pctSet + "Bad");
      tallerPaintPctLive(pctSet, n, !!(badEl && badEl.checked));
      return;
    }
    var chipSet = t.getAttribute("data-chip-set");
    if (chipSet) {
      var chipHidden = $(chipSet);
      var next = t.getAttribute("data-v") || "";
      if (chipHidden) {
        chipHidden.value = next;
        root.querySelectorAll('[data-chip-set="' + chipSet + '"]').forEach(function (btn) {
          var active = (btn.getAttribute("data-v") || "") === next;
          var tone = tallerChipTone(btn.textContent || "");
          btn.classList.toggle("on", active);
          btn.classList.toggle("ok", active && tone === "ok");
          btn.classList.toggle("warn", active && tone === "warn");
          btn.classList.toggle("bad", active && tone === "bad");
        });
      }
      return;
    }
    var oilSet = t.getAttribute("data-oil-set");
    if (oilSet) {
      var oilHidden = $(oilSet);
      var oilNext = t.getAttribute("data-v") || "";
      var oilIdx = Number(t.getAttribute("data-i") || -1);
      if (oilHidden) {
        var clearing = oilHidden.value === oilNext;
        oilHidden.value = clearing ? "" : oilNext;
        var oilVal = $(oilSet + "Val");
        var oilTrack = $(oilSet + "Track");
        var chosen = TALLER_OIL.find(function (o) { return o.id === oilHidden.value; });
        if (oilVal) oilVal.textContent = chosen ? chosen.label : "Sin indicar";
        if (oilTrack) {
          var pct = clearing || oilIdx < 0 ? 0 : ((oilIdx + 1) / TALLER_OIL.length) * 100;
          oilTrack.innerHTML = '<i style="width:' + pct + "%;background:" + (chosen ? chosen.color : "transparent") + '"></i>';
        }
        root.querySelectorAll('[data-oil-set="' + oilSet + '"]').forEach(function (btn) {
          btn.classList.toggle("on", btn.getAttribute("data-v") === oilHidden.value);
        });
      }
      return;
    }
    var togSet = t.getAttribute("data-tog-set");
    if (togSet) {
      var togHidden = $("tiTog_" + togSet);
      var togNext = t.getAttribute("data-v") || "";
      if (togHidden) {
        togHidden.value = togNext;
        root.querySelectorAll('[data-tog-set="' + togSet + '"]').forEach(function (btn) {
          var v = btn.getAttribute("data-v") || "";
          var active = v === togNext;
          btn.classList.toggle("on", active);
          btn.classList.toggle("ok", active && v === "ok");
          btn.classList.toggle("bad", active && v === "fail");
          btn.classList.remove("warn");
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }
      return;
    }
    var fuelGaugeSet = t.getAttribute("data-fuel-gauge");
    if (fuelGaugeSet != null) {
      stashStep5Text();
      tallerDraft.intake.fuel_gauge = fuelGaugeSet === "digital" ? "digital" : "analog";
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    if (t.getAttribute("data-fuel-clear") != null) {
      stashStep5Text();
      tallerApplyFuelPct(null);
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var fuelSnap = t.getAttribute("data-fuel-snap");
    if (fuelSnap != null) {
      stashStep5Text();
      tallerApplyFuelPct(Number(fuelSnap));
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var fuelSet = t.getAttribute("data-fuel-set");
    if (fuelSet != null) {
      stashStep5Text();
      var fuelNext = t.getAttribute("data-fuel-set") || "";
      if (!fuelNext) tallerApplyFuelPct(null);
      else tallerApplyFuelPct(tallerFuelPctFromLevel(fuelNext));
      renderTallerIngresoForm({ keepScroll: true });
      return;
    }
    var workSet = t.getAttribute("data-work-set");
    if (workSet != null) {
      var workHidden = $("tiWorkType");
      if (workHidden) {
        workHidden.value = workHidden.value === workSet ? "" : workSet;
        root.querySelectorAll("[data-work-set]").forEach(function (btn) {
          btn.classList.toggle("on", (btn.getAttribute("data-work-set") || "") === workHidden.value);
        });
      }
      return;
    }
    var findingFlag = t.closest && t.closest("[data-finding-flag]");
    if (findingFlag) {
      findingFlag.classList.toggle("on");
      var findingCard = findingFlag.closest("[data-finding-part]");
      if (findingCard) {
        var anyFlag = !!findingCard.querySelector("[data-finding-flag].on");
        var anySide = !!findingCard.querySelector(".taller-comp-side.on");
        var noteInput = findingCard.querySelector("[data-finding-note]");
        var hasNote = !!(noteInput && String(noteInput.value || "").trim());
        findingCard.classList.toggle("on", anyFlag || anySide || hasNote);
      }
      return;
    }
    var sideBtn = t.closest && t.closest("[data-comp-side]");
    if (sideBtn) {
      sideBtn.classList.toggle("on");
      var sideCheck = sideBtn.querySelector("input");
      if (sideCheck) sideCheck.checked = sideBtn.classList.contains("on");
      var card = sideBtn.closest(".taller-comp-card") || sideBtn.closest("[data-finding-part]");
      if (card) {
        var anyOn = !!card.querySelector(".taller-comp-side.on");
        var anyFlagOn = !!card.querySelector("[data-finding-flag].on");
        card.classList.toggle("on", anyOn || anyFlagOn);
      }
      return;
    }
    var comp = t.closest && t.closest("[data-comp-btn]");
    if (comp) {
      comp.classList.toggle("on");
      var check = comp.querySelector("input");
      if (check) check.checked = comp.classList.contains("on");
    }
  });
}
function renderTallerWizardProgress() {
  var box = $("tallerWizardProgress");
  if (!box) return;
  var active = tallerActiveWizSteps();
  var cur = null;
  var displayIdx = 1;
  for (var i = 0; i < active.length; i++) {
    if (active[i].id === tallerWizStep) {
      cur = active[i];
      displayIdx = i + 1;
      break;
    }
  }
  if (!cur) cur = active[0] || TALLER_WIZ_STEPS[0];
  var track = "";
  active.forEach(function (s, idx) {
    var cls = s.id === tallerWizStep ? "on" : (displayIdx > idx + 1 ? "done" : "");
    var mark = (displayIdx > idx + 1 && s.id !== tallerWizStep) ? "✓" : String(idx + 1);
    track += '<button type="button" data-wiz-goto="' + s.id + '" class="' + cls + '" aria-label="Paso ' + (idx + 1) + ": " + esc(s.short) + '" aria-current="' + (s.id === tallerWizStep ? "step" : "false") + '">'
      + '<span class="n">' + mark + "</span></button>";
    if (idx < active.length - 1) {
      track += '<span class="wiz-seg' + (displayIdx > idx + 1 ? " done" : "") + '" aria-hidden="true"></span>';
    }
  });
  box.innerHTML = '<div class="wiz-meta"><strong>' + esc(cur.title) + "</strong><span>" + displayIdx + " / " + active.length + "</span></div>"
    + '<div class="wiz-track">' + track + "</div>";
}
function layoutTallerWizardChrome() {
  var root = document.documentElement;
  var tab = $("tabbar");
  var actions = $("tallerWizardActions");
  var progress = $("tallerWizardProgress");
  var ingresoOn = $("tallerIngresoView") && !$("tallerIngresoView").classList.contains("hidden");
  document.body.classList.toggle("taller-wiz-active", !!ingresoOn);
  if (!tab && !ingresoOn) return;
  var vv = window.visualViewport;
  var layoutH = window.innerHeight || 0;
  var visH = vv && vv.height ? vv.height : layoutH;
  /* Teclado: inset temporal; al cerrar vuelve a 0 (no oculta campos de forma permanente) */
  var kbInset = Math.max(0, Math.round(layoutH - visH - (vv && vv.offsetTop ? vv.offsetTop : 0)));
  if (kbInset < 48) kbInset = 0;
  root.style.setProperty("--taller-kb-inset", kbInset + "px");
  var tabStack;
  if (ingresoOn) {
    /* Tabbar oculta: solo safe-area + holgura */
    tabStack = kbInset > 0 ? Math.max(8, Math.min(24, kbInset)) : 12;
  } else if (tab) {
    var tabTop = tab.getBoundingClientRect().top;
    tabStack = Math.max(56, Math.ceil((vv ? vv.height + (vv.offsetTop || 0) : layoutH) - tabTop));
    if (kbInset > 0) tabStack = Math.max(12, Math.min(tabStack, 28));
  } else {
    tabStack = 56;
  }
  var actionsBottom = tabStack + (ingresoOn ? 4 : 8);
  root.style.setProperty("--taller-tabbar-stack", actionsBottom + "px");
  if (progress && ingresoOn && !progress.classList.contains("hidden")) {
    var ph = Math.ceil(progress.getBoundingClientRect().height);
    if (ph < 48) ph = 72;
    root.style.setProperty("--taller-progress-h", ph + "px");
    root.style.setProperty("--taller-top-chrome", "calc(var(--bar) + " + ph + "px)");
  } else {
    root.style.setProperty("--taller-progress-h", "0px");
    root.style.setProperty("--taller-top-chrome", "var(--bar)");
  }
  if (actions && ingresoOn && !actions.classList.contains("hidden")) {
    if (kbInset > 0) {
      /* Acciones encima del teclado (visualViewport) */
      var actionsH = Math.ceil(actions.getBoundingClientRect().height) || 56;
      actions.style.bottom = Math.max(8, Math.round(layoutH - (vv.offsetTop + vv.height) + 8)) + "px";
      root.style.setProperty("--taller-actions-h", (actionsH + 12) + "px");
    } else {
      actions.style.bottom = actionsBottom + "px";
      var ah = Math.ceil(actions.getBoundingClientRect().height);
      if (ah < 40) ah = 52;
      root.style.setProperty("--taller-actions-h", (ah + 8) + "px");
    }
  } else {
    root.style.setProperty("--taller-actions-h", "0px");
    if (actions) actions.style.bottom = "";
  }
}
function renderTallerWizardActions() {
  var box = $("tallerWizardActions");
  if (!box) return;
  var back = tallerWizStep > 1
    ? '<button type="button" class="ghost" id="tallerWizBack">Atrás</button>'
    : '<button type="button" class="ghost" id="tallerWizCancel">Cancelar</button>';
  var draft = '<button type="button" class="ghost" id="tallerWizDraft">Guardar</button>';
  var next = tallerWizStep !== 6
    ? '<button type="button" class="primary" id="tallerWizNext">Siguiente</button>'
    : '<button type="button" class="primary" id="tallerWizFinish">Finalizar</button>';
  box.innerHTML = back + draft + next;
  var backBtn = $("tallerWizBack");
  if (backBtn) backBtn.onclick = function () {
    captureTallerStepFields();
    tallerWizStep = tallerNextStep(tallerWizStep, -1);
    renderTallerIngresoForm();
  };
  var cancelBtn = $("tallerWizCancel");
  if (cancelBtn) cancelBtn.onclick = function () { showScreen("home"); };
  var draftBtn = $("tallerWizDraft");
  if (draftBtn) draftBtn.onclick = function () {
    captureTallerStepFields();
    if (writeTallerDraftStorage(tallerDraft)) {
      toast("Borrador guardado en este celular");
      renderTallerDraftBanner();
    } else toast("No se pudo guardar el borrador", true);
  };
  var nextBtn = $("tallerWizNext");
  if (nextBtn) nextBtn.onclick = function () {
    captureTallerStepFields();
    if (tallerWizStep === 1 && !validateTallerStep1(false)) return;
    tallerWizStep = tallerNextStep(tallerWizStep, 1);
    renderTallerIngresoForm();
  };
  var finishBtn = $("tallerWizFinish");
  if (finishBtn) finishBtn.onclick = function () { submitTallerIngreso(); };
  requestAnimationFrame(function () {
    layoutTallerWizardChrome();
    requestAnimationFrame(layoutTallerWizardChrome);
  });
}
function renderTallerDraftBanner() {
  var box = $("tallerDraftBanner");
  if (!box) return;
  if (tallerDraft.savedAt) {
    box.classList.remove("hidden");
    box.innerHTML = "Borrador local · " + esc(String(tallerDraft.savedAt).replace("T", " ").slice(0, 16))
      + ' <button type="button" class="ghost" id="tallerDraftClear" style="width:auto;display:inline-block;margin-left:8px;padding:4px 10px;font-size:0.78rem">Descartar</button>';
    var clear = $("tallerDraftClear");
    if (clear) clear.onclick = function () {
      clearTallerDraftStorage();
      tallerDraft = emptyTallerDraft();
      tallerLookupVehicles = [];
      tallerWizStep = 1;
      tallerWizSession = true;
      renderTallerIngresoForm();
      toast('Borrador descartado');
    };
  } else {
    box.classList.add("hidden");
    box.innerHTML = "";
  }
}
function validateTallerStep1(strict) {
  var err = $("tallerSaveErr");
  var plate = (tallerDraft.vehicle.plate || "").replace(/[^A-Za-z0-9]/g, "");
  var name = ((tallerDraft.customer.first_name || "") + (tallerDraft.customer.last_name || "")).trim();
  if (plate.length < 5) {
    if (err) err.textContent = "Indicá la patente del vehículo.";
    toast("Indicá la patente", true);
    return false;
  }
  if (!name) {
    if (err) err.textContent = "Indicá el nombre del cliente.";
    toast("Indicá el cliente", true);
    return false;
  }
  if (err) err.textContent = "";
  return true;
}
function condTone(v) {
  if (!v) return "mute";
  if (v === "OK" || v === "nuevo" || v === "claro") return "ok";
  if (v === "Revisar" || v === "medio" || v === "Testigo") return "warn";
  return "bad";
}
function tallerCompSummaryLabel(key) {
  var side = "";
  var base = key;
  if (/_izq$/.test(key)) { base = key.replace(/_izq$/, ""); side = " izq"; }
  else if (/_der$/.test(key)) { base = key.replace(/_der$/, ""); side = " der"; }
  var found = TALLER_COMPONENTS.find(function (x) { return x[0] === base; });
  return (found ? found[1] : base.replace(/_/g, " ")) + side;
}
function tallerTextDisplay(key, value) {
  if (!value) return "";
  if (key === "llantas") {
    var cond = TALLER_COND_UI.find(function (o) { return o.v === value; });
    return cond ? cond.label : value;
  }
  if (key === "abs") {
    var abs = TALLER_ABS_UI.find(function (o) { return o.v === value; });
    return abs ? abs.label : value;
  }
  if (key.indexOf("aceite_") === 0) {
    var oil = TALLER_OIL.find(function (o) { return o.id === value; });
    return oil ? oil.label : value;
  }
  var toneMap = { OK: "Bueno", Revisar: "Regular", Mal: "Malo", Cambiar: "Cambiar" };
  return toneMap[value] || value;
}
function renderTallerSummary() {
  var ck = tallerDraft.checklist;
  var intake = tallerDraft.intake;
  var v = tallerDraft.vehicle;
  var c = tallerDraft.customer;
  var ok = [];
  var warn = [];
  var bad = [];
  var mute = [];
  function pushItem(bucket, label, step) {
    bucket.push({ label: label, step: step || 0 });
  }
  Object.keys(ck.pct || {}).forEach(function (k) {
    var labels = {
      amortiguadores_del: "Amort. del.",
      amortiguadores_tras: "Amort. tras.",
      discos_freno: "Discos del.",
      pastillas_freno: "Pastillas del.",
      discos_freno_tras: "Discos tras.",
      pastillas_freno_tras: "Pastillas tras."
    };
    var pct = ck.pct[k];
    var lab = (labels[k] || k) + " " + pct + "%";
    if (ck.bad && ck.bad[k]) pushItem(bad, lab + " · mal estado", 2);
    else if (pct >= 75) pushItem(ok, lab, 2);
    else if (pct >= 40) pushItem(warn, lab, 2);
    else pushItem(bad, lab, 2);
  });
  var textMeta = [
    { k: "resortes", label: "Resortes", step: 2 },
    { k: "ruleman_del", label: "Rulemán del.", step: 2 },
    { k: "ruleman_tras", label: "Rulemán tras.", step: 2 },
    { k: "fuelle_direccion", label: "Fuelle dirección", step: 2 },
    { k: "llantas", label: "Llantas", step: 5 },
    { k: "abs", label: "ABS", step: 4 },
    { k: "aceite_motor", label: "Aceite motor", step: 3 },
    { k: "aceite_transmision", label: "Aceite transmisión", step: 3 },
    { k: "aceite_direccion", label: "Dir. hidráulica", step: 3 }
  ];
  textMeta.forEach(function (m) {
    var raw = (ck.text && ck.text[m.k]) || "";
    if (!raw) { pushItem(mute, m.label, m.step); return; }
    var tone = condTone(raw);
    var line = m.label + ": " + tallerTextDisplay(m.k, raw);
    if (tone === "ok") pushItem(ok, line, m.step);
    else if (tone === "warn") pushItem(warn, line, m.step);
    else pushItem(bad, line, m.step);
  });
  Object.keys(ck.components || {}).forEach(function (k) {
    if (!ck.components[k]) return;
    if (TALLER_PAIRED_COMPONENTS[k]) {
      if (ck.components[k + "_izq"] || ck.components[k + "_der"]) return;
    }
    pushItem(bad, tallerCompSummaryLabel(k), 2);
  });
  Object.keys(ck.findings || {}).forEach(function (k) {
    var f = ck.findings[k];
    if (!f) return;
    var bits = [];
    if (f.izq && f.der) bits.push("ambos");
    else if (f.izq) bits.push("izq");
    else if (f.der) bits.push("der");
    if (f.flags && f.flags.length) bits.push(f.flags.join(", "));
    if (f.note) bits.push(f.note);
    if (!bits.length) return;
    pushItem(bad, tallerCompSummaryLabel(k) + ": " + bits.join(" · "), 2);
  });
  TALLER_TOGGLE_UI.forEach(function (t) {
    if (ck.toggles[t.id] === true) pushItem(bad, t.label + ": falla", 4);
    else if (ck.toggles[t.id] === false) pushItem(ok, t.label + ": OK", 4);
    else pushItem(mute, t.label, 4);
  });
  function rows(arr, tone) {
    return arr.map(function (it) {
      var tap = it.step && tone === "mute";
      var tag = tap ? "button" : "div";
      var attrs = ' class="sum-row ' + tone + '"'
        + (tap ? ' type="button" data-wiz-goto="' + it.step + '"' : "");
      return "<" + tag + attrs + '><span class="dot" aria-hidden="true"></span>'
        + '<span class="txt">' + esc(it.label) + "</span>"
        + (tap ? '<span class="go">Ir</span>' : "")
        + "</" + tag + ">";
    }).join("");
  }
  function section(cls, title, arr, tone) {
    if (!arr.length) return "";
    return '<div class="sum-sec ' + cls + '"><div class="sum-sec-ttl"><span>' + esc(title) + '</span><span class="n">' + arr.length + "</span></div>"
      + '<div class="sum-list">' + rows(arr, tone) + "</div></div>";
  }
  var clientName = [c.first_name, c.last_name].filter(Boolean).join(" ") || "Sin cliente";
  var vehicleLine = [v.brand, v.model, v.year].filter(Boolean).join(" ") || "Sin marca/modelo";
  var tireSum = tallerTiresLegacySummary(ck.tires);
  var bodySum = tallerBodyLegacySummary(ck.body_marks);
  var inv = ck.inventory || {};
  var invPresent = (inv.items || []).slice();
  var invMissing = (inv.missing || []).slice();
  var invNotes = (inv.notes || "").trim();
  var notesBits = [];
  if (ck.motivo) notesBits.push(ck.motivo);
  if (intake.damages) notesBits.push("Daños: " + intake.damages);
  if (intake.interior) notesBits.push("Interior: " + intake.interior);
  if (intake.obs_tren) notesBits.push("Tren: " + intake.obs_tren);
  if (intake.obs_fluidos) notesBits.push("Fluidos: " + intake.obs_fluidos);
  if (intake.obs_tablero) notesBits.push("Tablero: " + intake.obs_tablero);
  if (intake.obs_general) notesBits.push(intake.obs_general);
  var fuelLine = (function () {
    var fr = tallerResolveFuel(intake);
    if (fr.pct == null && !fr.level) return "";
    return fr.pct == null ? fr.level : (fr.level + " (" + fr.pct + "%)");
  })();
  var heroMeta = vehicleLine
    + (v.odometer_km !== "" && v.odometer_km != null ? " · " + String(v.odometer_km) + " km" : "")
    + (fuelLine ? " · Combustible " + fuelLine : "");
  var clientMeta = [
    c.document ? ("DNI " + c.document) : "",
    c.phone || "",
    intake.work_type ? ("Trabajo: " + intake.work_type) : "",
    intake.intake_at ? ("Ingreso " + String(intake.intake_at).replace("T", " ")) : ""
  ].filter(Boolean).join(" · ") || "Sin DNI ni teléfono";
  return '<div class="sum-hero">'
    + '<div class="plate">' + esc(v.plate || "—") + "</div>"
    + '<p class="meta">' + esc(heroMeta) + "</p>"
    + '<div class="client">' + esc(clientName) + "</div>"
    + '<div class="client-meta">' + esc(clientMeta) + "</div>"
    + "</div>"
    + section("urgent", "Urgente", bad, "bad")
    + section("warn-sec", "Atención", warn, "warn")
    + section("mute-sec", "Sin revisar", mute, "mute")
    + section("ok-sec", "En buen estado", ok, "ok")
    + '<div class="sum-kv-card"><h4>Inventario</h4>'
    + (invPresent.length ? '<p class="sum-sub">Presente: ' + esc(invPresent.join(", ")) + "</p>" : "")
    + (invMissing.length ? '<p class="sum-sub">Faltante: ' + esc(invMissing.join(", ")) + "</p>" : "")
    + (invNotes ? '<p class="sum-sub">' + esc(invNotes) + "</p>" : "")
    + (!invPresent.length && !invMissing.length && !invNotes ? '<p class="sum-sub">Sin inventario cargado</p>' : "")
    + "</div>"
    + '<div class="sum-kv-card"><h4>Carrocería y neumáticos</h4>'
    + (bodySum ? '<p class="sum-sub">' + esc(bodySum) + "</p>" : '<p class="sum-sub">Sin marcas en el croquis</p>')
    + (tireSum ? '<p class="sum-sub">Neumáticos: ' + esc(tireSum) + "</p>" : "")
    + "</div>"
    + (notesBits.length
      ? '<div class="sum-kv-card"><h4>Notas</h4>' + notesBits.map(function (n) {
        return '<p class="sum-sub">' + esc(n) + "</p>";
      }).join("") + "</div>"
      : "")
    + '<div class="sum-cta">Al finalizar se envía a la PC y se crea la orden de ingreso cuando WalQo esté abierto.</div>';
}
function renderTallerStepBody() {
  var box = $("tallerIngresoBody");
  if (!box) return;
  tallerWizStep = tallerClampStep(tallerWizStep);
  var active = tallerActiveWizSteps();
  var step = null;
  var displayIdx = 1;
  for (var si = 0; si < active.length; si++) {
    if (active[si].id === tallerWizStep) {
      step = active[si];
      displayIdx = si + 1;
      break;
    }
  }
  if (!step) step = active[0] || TALLER_WIZ_STEPS[0];
  var head = '<div class="taller-wiz-head"><strong>' + esc(step.title) + '</strong><span>Paso ' + displayIdx + " de " + active.length + "</span></div>";
  var html = head;
  var d = tallerDraft;
  if (tallerWizStep === 1) {
    var titularName = [d.customer.first_name, d.customer.last_name].filter(Boolean).join(' ').trim();
    var showTitular = !!(d.intake.known_customer || d.intake.known_vehicle) && !!(titularName || d.customer.phone || d.customer.document);
    var pickHtml = '';
    if (tallerLookupVehicles.length > 1) {
      pickHtml = '<div class="taller-vehicle-pick" id="tiVehiclePick">'
        + '<p class="lab">Elegí el vehículo</p>'
        + '<div class="taller-vehicle-list" id="tiVehicleList">'
        + tallerLookupVehicles.map(function (vh) {
          var plate = String(vh.plate || '');
          var sub = [vh.brand, vh.model, vh.year].filter(Boolean).join(' ');
          var on = plate && plate.toUpperCase() === String(d.vehicle.plate || '').toUpperCase();
          return '<button type="button" data-pick-plate="' + esc(plate) + '"' + (on ? ' class="on"' : '') + '>'
            + '<span class="plate">' + esc(plate || '—') + '</span>'
            + '<span class="sub">' + esc(sub || 'Sin marca/modelo') + '</span>'
            + '</button>';
        }).join('')
        + '</div></div>';
    }
    html += '<div class="wiz-group"><div class="ttl">Titular · búsqueda</div>'
      + '<div class="taller-lookup-grid">'
      + '<div class="taller-lookup-field">'
      + '<label for="tiDni">DNI del titular</label>'
      + '<input id="tiDni" inputmode="numeric" placeholder="Ej. 30111222" autocomplete="off" value="' + esc(d.customer.document) + '" />'
      + '<p class="hint' + (d.intake.known_customer ? ' ok' : '') + '" id="tiDniHint">'
      + (d.intake.known_customer ? 'Cliente encontrado.' : 'Si está cargado, se completa solo.')
      + '</p></div>'
      + '<div class="taller-lookup-field">'
      + '<label for="tiPlate">Patente</label>'
      + '<input id="tiPlate" placeholder="ABC123" autocapitalize="characters" autocomplete="off" value="' + esc(d.vehicle.plate) + '" />'
      + '<p class="hint' + (d.intake.known_vehicle ? ' ok' : '') + '" id="tiPlateHint">'
      + (d.intake.known_vehicle ? 'Vehículo encontrado.' : 'Si está cargado, aparece el titular.')
      + '</p></div></div></div>'
      + '<div class="taller-titular-card' + (showTitular ? '' : ' hidden') + (showTitular ? ' found' : '') + '" id="tiTitularCard">'
      + '<div class="eyebrow">Titular encontrado</div>'
      + '<div class="name" id="tiTitularName">' + esc(titularName || 'Sin nombre') + '</div>'
      + '<div class="meta" id="tiTitularMeta">'
      + esc([d.customer.document ? ('DNI ' + d.customer.document) : '', d.customer.phone || ''].filter(Boolean).join(' · ') || 'Sin teléfono ni DNI')
      + '</div></div>'
      + pickHtml
      + '<div class="wiz-group' + (d.intake.known_vehicle ? ' found' : '') + '"><div class="ttl">Vehículo</div>'
      + '<div class="taller-vehicle-rest">'
      + '<div class="span2"><label>Marca</label><input id="tiBrand" placeholder="Ej. Ford" value="' + esc(d.vehicle.brand) + '" /></div>'
      + '<div><label>Modelo</label><input id="tiModel" placeholder="Ej. Focus" value="' + esc(d.vehicle.model) + '" /></div>'
      + '<div><label>Año</label><input id="tiYear" inputmode="numeric" placeholder="2018" value="' + esc(d.vehicle.year) + '" /></div>'
      + '<div class="span2"><label>Kilometraje</label><input id="tiKm" type="number" min="0" inputmode="numeric" placeholder="0" value="' + esc(d.vehicle.odometer_km) + '" /></div>'
      + '</div></div>'
      + '<div class="wiz-group' + (d.intake.known_customer ? ' found' : '') + '"><div class="ttl">Cliente</div>'
      + '<label>Nombre</label><input id="tiFirst" placeholder="Nombre" value="' + esc(d.customer.first_name) + '" />'
      + '<label>Apellido</label><input id="tiLast" placeholder="Apellido" value="' + esc(d.customer.last_name) + '" />'
      + '<label>Teléfono</label><input id="tiPhone" placeholder="11…" inputmode="tel" value="' + esc(d.customer.phone) + '" />'
      + '</div>'
      + '<div class="wiz-group"><div class="ttl">Ingreso</div>'
      + '<label>Fecha y hora</label><input id="tiIntakeAt" type="datetime-local" value="' + esc(d.intake.intake_at) + '" />'
      + '<label>Tipo de trabajo</label><input type="hidden" id="tiWorkType" value="' + esc(d.intake.work_type) + '" />'
      + '<div class="chip-row cols-4" style="margin-bottom:8px">'
      + TALLER_WORK_TYPES.map(function (w) {
        return '<button type="button" data-work-set="' + esc(w) + '"' + (d.intake.work_type === w ? ' class="on"' : '') + '>' + esc(w) + '</button>';
      }).join('')
      + '</div>'
      + '<label>Motivo</label><textarea id="tiMotivo" rows="2" placeholder="Ruidos, trabajo pedido…">' + esc(d.checklist.motivo) + '</textarea>'
      + '</div>';
  } else if (tallerWizStep === 2) {
    function renderCompCards(ids) {
      var compsMap = d.checklist.components || {};
      var findingsMap = d.checklist.findings || {};
      return '<div class="taller-comp-grid">' + ids.map(function (id) {
        var meta = TALLER_COMPONENTS.find(function (c) { return c[0] === id; });
        if (!meta) return "";
        var finding = findingsMap[id] || {};
        var izqOn = !!(finding.izq || compsMap[id + "_izq"]);
        var derOn = !!(finding.der || compsMap[id + "_der"]);
        var legacyOn = !!compsMap[id] && !izqOn && !derOn;
        var flagOpts = TALLER_FINDING_FLAGS[id] || null;
        var wantsNote = !!TALLER_NOTE_PARTS[id];
        var flagsOn = finding.flags || [];
        var anyExtra = flagsOn.length > 0 || !!(finding.note && String(finding.note).trim());
        if (TALLER_PAIRED_COMPONENTS[id] || flagOpts || wantsNote) {
          var any = izqOn || derOn || legacyOn || anyExtra;
          var flagsHtml = "";
          if (flagOpts) {
            flagsHtml = '<div class="chip-row" style="margin-top:6px">' + flagOpts.map(function (pair) {
              var onF = flagsOn.indexOf(pair[0]) >= 0;
              return '<button type="button" data-finding-flag="' + esc(pair[0]) + '" class="' + (onF ? "on" : "") + '">' + esc(pair[1]) + "</button>";
            }).join("") + "</div>";
          }
          var noteHtml = wantsNote
            ? '<input type="text" data-finding-note placeholder="Observación corta" value="' + esc(finding.note || "") + '" style="margin-top:6px" />'
            : "";
          var sidesHtml = TALLER_PAIRED_COMPONENTS[id]
            ? '<div class="taller-comp-sides">'
              + '<button type="button" class="taller-comp-side' + (izqOn ? " on" : "") + '" data-comp-side="izq" aria-label="Izquierda"><input type="checkbox" data-comp="' + id + '_izq" data-comp-base="' + id + '" data-comp-side="izq"' + (izqOn ? " checked" : "") + ' tabindex="-1" /> Izq</button>'
              + '<button type="button" class="taller-comp-side' + (derOn ? " on" : "") + '" data-comp-side="der" aria-label="Derecha"><input type="checkbox" data-comp="' + id + '_der" data-comp-base="' + id + '" data-comp-side="der"' + (derOn ? " checked" : "") + ' tabindex="-1" /> Der</button>'
              + "</div>"
            : "";
          return '<div class="taller-comp-card' + (any ? " on" : "") + '" data-finding-part="' + id + '" data-comp-card="' + id + '">'
            + '<div class="comp-name">' + esc(meta[1]) + (legacyOn ? ' <span class="note">(sin lado)</span>' : "") + "</div>"
            + sidesHtml + flagsHtml + noteHtml
            + "</div>";
        }
        var on = !!compsMap[id];
        return '<button type="button" class="taller-chip' + (on ? " on" : "") + '" data-comp-btn data-comp="' + id + '"><input type="checkbox" data-comp="' + id + '"' + (on ? " checked" : "") + ' tabindex="-1" /> ' + esc(meta[1]) + "</button>";
      }).join("") + "</div>";
    }
    var frontCompIds = ["rotulas", "bieletas", "cazoletas", "precaps", "extremos", "fuelle_homocinetica", "homocinetica_rueda", "maza_rueda", "portamaza", "cubrecazoletas", "tope_suspension", "soporte_motor", "cremallera_direccion"];
    var rearCompIds = ["bujes_parrilla", "parrillas_suspension", "buje_barra_estabilizadora", "fuelle_transmision", "homocinetica_caja"];
    if (shopPeritajeSections.tren) {
      html += '<div class="tablero-group"><div class="ttl">Tren delantero</div>'
        + '<p class="sub">Desgaste general del eje delantero · mal estado por lado</p>'
        + tallerPctField("tiAmortDel", "Amortiguadores delanteros", d.checklist.pct.amortiguadores_del, d.checklist.bad.amortiguadores_del)
        + tallerChipField("tiResortes", "Resortes (estado / altura)", TALLER_COND_UI, d.checklist.text.resortes || "")
        + tallerChipField("tiRuleDel", "Rulemán delantero", TALLER_COND_UI, d.checklist.text.ruleman_del || "")
        + tallerChipField("tiFuelleDir", "Fuelle de dirección", TALLER_COND_UI, d.checklist.text.fuelle_direccion || "")
        + renderCompCards(frontCompIds)
        + "</div>"
        + '<div class="tablero-group"><div class="ttl">Tren trasero</div>'
        + '<p class="sub">Desgaste general del eje trasero · mal estado por lado</p>'
        + tallerPctField("tiAmortTras", "Amortiguadores traseros", d.checklist.pct.amortiguadores_tras, d.checklist.bad.amortiguadores_tras)
        + tallerChipField("tiRuleTras", "Rulemán trasero", TALLER_COND_UI, d.checklist.text.ruleman_tras || "")
        + renderCompCards(rearCompIds)
        + "</div>";
    }
    if (shopPeritajeSections.frenos) {
      html += '<div class="tablero-group"><div class="ttl">Frenos</div>'
        + '<p class="sub">Desgaste de discos y pastillas</p>'
        + tallerPctField("tiDiscos", "Discos de freno delanteros", d.checklist.pct.discos_freno, d.checklist.bad.discos_freno)
        + tallerPctField("tiPastillas", "Pastillas de freno delanteras", d.checklist.pct.pastillas_freno, d.checklist.bad.pastillas_freno)
        + tallerPctField("tiDiscosTras", "Discos de freno traseros", d.checklist.pct.discos_freno_tras, d.checklist.bad.discos_freno_tras)
        + tallerPctField("tiPastillasTras", "Pastillas de freno traseras", d.checklist.pct.pastillas_freno_tras, d.checklist.bad.pastillas_freno_tras)
        + "</div>";
    }
    if (shopPeritajeSections.tren) {
      html += tallerObsField("tiObsTren", "Observaciones del tren", "Ruidos, holguras, vibraciones…", d.intake.obs_tren || "");
    }
  } else if (tallerWizStep === 3) {
    html += '<div class="tablero-group"><div class="ttl">Fluidos</div>'
      + '<p class="sub">Color y estado del aceite · tocá una muestra</p>'
      + tallerOilField("tiAceiteMot", "Aceite de motor", d.checklist.text.aceite_motor || "")
      + tallerOilField("tiAceiteTra", "Aceite de transmisión", d.checklist.text.aceite_transmision || "")
      + tallerOilField("tiAceiteDir", "Dirección hidráulica", d.checklist.text.aceite_direccion || "")
      + "</div>"
      + tallerObsField("tiObsFluidos", "Observaciones de fluidos", "Refrigerante, frenos, pérdidas, niveles…", d.intake.obs_fluidos || "");
  } else if (tallerWizStep === 4) {
    html += '<div class="tablero-group"><div class="ttl">ABS</div>'
      + '<p class="sub">Tocá el estado del antibloqueo</p>'
      + tallerAbsField("tiAbs", d.checklist.text.abs || "")
      + "</div>"
      + '<div class="tablero-group"><div class="ttl">Testigos y luces</div>'
      + '<p class="sub">OK · Falla · sin revisar (—)</p>'
      + '<div class="taller-tog-list">';
    TALLER_TOGGLE_UI.forEach(function (t) {
      var st = "";
      if (d.checklist.toggles[t.id] === true) st = "fail";
      else if (d.checklist.toggles[t.id] === false) st = "ok";
      html += tallerToggleField(t.id, t.label, st);
    });
    html += "</div></div>"
      + tallerObsField("tiObsTablero", "Observaciones del tablero", "Testigos, temperatura, airbag, batería…", d.intake.obs_tablero || "");
  } else if (tallerWizStep === 5) {
    html += '<div class="tablero-group"><div class="ttl">Ruedas y llantas</div>'
      + '<p class="sub">Estado de llantas y desgaste por rueda</p>'
      + tallerLlantasField("tiLlantas", d.checklist.text.llantas || "")
      + renderTallerTiresUi(d.checklist.tires || {})
      + "</div>"
      + '<div class="tablero-group"><div class="ttl">Combustible</div>'
      + '<p class="sub">Reloj o barra · Sin indicar no es Vacío</p>'
      + renderTallerFuelUi(d.intake || {})
      + "</div>"
      + '<div class="tablero-group"><div class="ttl">Carrocería</div>'
      + '<p class="sub">Elegí el tipo y tocá el croquis</p>'
      + renderTallerBodyMapUi(d.checklist.body_marks || [])
      + tallerObsField("tiDamages", "Cristales / daños", "Parabrisas, ópticas, espejos…", d.intake.damages || "")
      + tallerObsField("tiInterior", "Interior", "Tapizados, olor, tablero…", d.intake.interior || "")
      + "</div>"
      + '<div class="tablero-group"><div class="ttl">Inventario</div>'
      + '<p class="sub">Presente · Falta · sin revisar (—)</p>'
      + renderTallerInventoryUi(d.checklist.inventory || { items: [], missing: [], notes: "" })
      + "</div>"
      + tallerObsField("tiObsGeneral", "Observaciones generales", "Notas del ingreso, pendientes…", d.intake.obs_general || "");
  } else {
    html += renderTallerSummary();
  }
  box.innerHTML = html;
  bindTallerIngresoControls(box);
  bindTallerObsFields(box);
  if (tallerWizStep === 5) bindTallerFuelGauge(box);
  if (tallerWizStep === 1) {
    var plateEl = $('tiPlate');
    if (plateEl) {
      plateEl.addEventListener('input', function () {
        if (tallerWizLookupTimer) clearTimeout(tallerWizLookupTimer);
        tallerWizLookupTimer = setTimeout(function () { lookupTallerPlate().catch(function () {}); }, 450);
      });
      plateEl.addEventListener('blur', function () { lookupTallerPlate().catch(function () {}); });
    }
    var dniEl = $('tiDni');
    if (dniEl) {
      dniEl.addEventListener('input', function () {
        if (tallerWizDniTimer) clearTimeout(tallerWizDniTimer);
        tallerWizDniTimer = setTimeout(function () { lookupTallerDni().catch(function () {}); }, 450);
      });
      dniEl.addEventListener('blur', function () { lookupTallerDni().catch(function () {}); });
    }
    box.querySelectorAll('[data-pick-plate]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var plate = btn.getAttribute('data-pick-plate') || '';
        var match = null;
        for (var i = 0; i < tallerLookupVehicles.length; i++) {
          if (String(tallerLookupVehicles[i].plate || '').toUpperCase() === plate.toUpperCase()) {
            match = tallerLookupVehicles[i];
            break;
          }
        }
        if (!match) return;
        applyTallerVehicleFields(match, true);
        box.querySelectorAll('[data-pick-plate]').forEach(function (b) {
          b.classList.toggle('on', (b.getAttribute('data-pick-plate') || '').toUpperCase() === plate.toUpperCase());
        });
        var plateHint = $('tiPlateHint');
        if (plateHint) {
          plateHint.textContent = 'Vehículo elegido. Podés corregir los datos.';
          plateHint.className = 'hint ok';
        }
      });
    });
  }
}
function setFieldValue(id, value, force) {
  var el = $(id);
  if (!el) return;
  var next = value == null ? '' : String(value).trim();
  if (!force && String(el.value || '').trim()) return;
  el.value = next;
}
function splitCustomerName(fullName) {
  var parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] || '', last: parts.slice(1).join(' ') };
}
function updateTallerTitularCard() {
  var card = $('tiTitularCard');
  if (!card) return;
  var name = [tallerDraft.customer.first_name, tallerDraft.customer.last_name].filter(Boolean).join(' ').trim();
  var show = !!(tallerDraft.intake.known_customer || tallerDraft.intake.known_vehicle)
    && !!(name || tallerDraft.customer.phone || tallerDraft.customer.document);
  card.classList.toggle('hidden', !show);
  var nameEl = $('tiTitularName');
  var metaEl = $('tiTitularMeta');
  if (nameEl) nameEl.textContent = name || 'Sin nombre';
  if (metaEl) {
    metaEl.textContent = [
      tallerDraft.customer.document ? ('DNI ' + tallerDraft.customer.document) : '',
      tallerDraft.customer.phone || ''
    ].filter(Boolean).join(' · ') || 'Sin teléfono ni DNI';
  }
}
function applyTallerCustomerFields(cust, force) {
  var fullName = String((cust && cust.name) || '').trim();
  var parts = splitCustomerName(fullName);
  if (parts.first) {
    setFieldValue('tiFirst', parts.first, force);
    tallerDraft.customer.first_name = parts.first;
  }
  if (parts.last) {
    setFieldValue('tiLast', parts.last, force);
    tallerDraft.customer.last_name = parts.last;
  } else if (force && parts.first) {
    setFieldValue('tiLast', '', true);
    tallerDraft.customer.last_name = '';
  }
  var phone = cust && cust.phone ? String(cust.phone) : '';
  if (phone) {
    setFieldValue('tiPhone', phone, force);
    tallerDraft.customer.phone = phone;
  }
  var doc = cust && cust.document ? String(cust.document) : '';
  if (doc) {
    setFieldValue('tiDni', doc, force);
    tallerDraft.customer.document = doc;
  }
  tallerDraft.intake.known_customer = true;
  updateTallerTitularCard();
}
function applyTallerVehicleFields(v, force) {
  if (!v) return;
  var plate = String(v.plate || '').toUpperCase();
  if (plate) {
    setFieldValue('tiPlate', plate, force);
    tallerDraft.vehicle.plate = plate;
  }
  if (v.brand) {
    setFieldValue('tiBrand', v.brand, force);
    tallerDraft.vehicle.brand = String(v.brand);
  }
  if (v.model) {
    setFieldValue('tiModel', v.model, force);
    tallerDraft.vehicle.model = String(v.model);
  }
  if (v.year != null && v.year !== '') {
    setFieldValue('tiYear', v.year, force);
    tallerDraft.vehicle.year = String(v.year);
  }
  if (v.odometer_km != null && v.odometer_km !== '') {
    setFieldValue('tiKm', v.odometer_km, force);
    tallerDraft.vehicle.odometer_km = String(v.odometer_km);
  }
  tallerDraft.intake.known_vehicle = true;
}
function renderTallerVehiclePicker(vehicles, selectedPlate) {
  var existing = $('tiVehiclePick');
  tallerLookupVehicles = Array.isArray(vehicles) ? vehicles.slice() : [];
  if (tallerLookupVehicles.length <= 1) {
    if (existing) existing.classList.add('hidden');
    return;
  }
  var html = '<p class="lab">Elegí el vehículo</p><div class="taller-vehicle-list" id="tiVehicleList">'
    + tallerLookupVehicles.map(function (vh) {
      var plate = String(vh.plate || '');
      var sub = [vh.brand, vh.model, vh.year].filter(Boolean).join(' ');
      var on = selectedPlate && plate.toUpperCase() === String(selectedPlate).toUpperCase();
      return '<button type="button" data-pick-plate="' + esc(plate) + '"' + (on ? ' class="on"' : '') + '>'
        + '<span class="plate">' + esc(plate || '—') + '</span>'
        + '<span class="sub">' + esc(sub || 'Sin marca/modelo') + '</span>'
        + '</button>';
    }).join('')
    + '</div>';
  var wrap = existing;
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'tiVehiclePick';
    wrap.className = 'taller-vehicle-pick';
    var card = $('tiTitularCard');
    if (card && card.parentNode) card.parentNode.insertBefore(wrap, card.nextSibling);
    else {
      var body = $('tallerIngresoBody');
      if (body) body.insertBefore(wrap, body.firstChild);
    }
  }
  wrap.classList.remove('hidden');
  wrap.innerHTML = html;
  wrap.querySelectorAll('[data-pick-plate]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var plate = btn.getAttribute('data-pick-plate') || '';
      var match = null;
      for (var i = 0; i < tallerLookupVehicles.length; i++) {
        if (String(tallerLookupVehicles[i].plate || '').toUpperCase() === plate.toUpperCase()) {
          match = tallerLookupVehicles[i];
          break;
        }
      }
      if (!match) return;
      applyTallerVehicleFields(match, true);
      wrap.querySelectorAll('[data-pick-plate]').forEach(function (b) {
        b.classList.toggle('on', (b.getAttribute('data-pick-plate') || '').toUpperCase() === plate.toUpperCase());
      });
      var plateHint = $('tiPlateHint');
      if (plateHint) {
        plateHint.textContent = 'Vehículo elegido. Podés corregir los datos.';
        plateHint.className = 'hint ok';
      }
    });
  });
}
async function lookupTallerPlate() {
  var plateEl = $('tiPlate');
  if (!plateEl) return;
  var plate = (plateEl.value || '').trim();
  if (plate.replace(/[^A-Za-z0-9]/g, '').length < 5) return;
  var hint = $('tiPlateHint');
  try {
    var data = await api('/v1/phone/taller/historial?patente=' + encodeURIComponent(plate));
    if (!data.found || !data.vehicle) {
      tallerDraft.intake.known_vehicle = false;
      if (hint) {
        hint.textContent = 'Patente nueva: completá marca, modelo y titular.';
        hint.className = 'hint warn';
      }
      updateTallerTitularCard();
      return;
    }
    var v = data.vehicle;
    var cust = data.customer || {};
    applyTallerVehicleFields(v, true);
    applyTallerCustomerFields({
      name: cust.name || v.customer_name || '',
      phone: cust.phone || v.customer_phone || '',
      document: cust.document || v.customer_document || ''
    }, true);
    tallerLookupVehicles = [v];
    renderTallerVehiclePicker([], '');
    tallerDraft.intake.known_vehicle = true;
    if (hint) {
      hint.textContent = 'Vehículo encontrado. Revisá el titular.';
      hint.className = 'hint ok';
    }
    updateTallerTitularCard();
  } catch (e) {
    if (hint) {
      hint.textContent = 'No se pudo consultar. Completá a mano.';
      hint.className = 'hint warn';
    }
  }
}
async function lookupTallerDni() {
  var dniEl = $('tiDni');
  if (!dniEl) return;
  var dni = String(dniEl.value || '').replace(/\D/g, '');
  if (dni.length < 7) return;
  var hint = $('tiDniHint');
  try {
    var data = await api('/v1/phone/taller/cliente?dni=' + encodeURIComponent(dni));
    if (!data.found || !data.customer) {
      tallerDraft.intake.known_customer = false;
      tallerLookupVehicles = [];
      renderTallerVehiclePicker([], '');
      if (hint) {
        hint.textContent = 'Cliente no encontrado. Completá los datos.';
        hint.className = 'hint warn';
      }
      updateTallerTitularCard();
      return;
    }
    applyTallerCustomerFields(data.customer, true);
    var vehicles = Array.isArray(data.vehicles) ? data.vehicles : [];
    tallerLookupVehicles = vehicles;
    if (vehicles.length === 1) {
      applyTallerVehicleFields(vehicles[0], true);
      renderTallerVehiclePicker([], '');
      var plateHint = $('tiPlateHint');
      if (plateHint) {
        plateHint.textContent = 'Vehículo del titular cargado.';
        plateHint.className = 'hint ok';
      }
    } else if (vehicles.length > 1) {
      renderTallerVehiclePicker(vehicles, tallerDraft.vehicle.plate);
      var plateHintMany = $('tiPlateHint');
      if (plateHintMany) {
        plateHintMany.textContent = 'Elegí el vehículo del titular.';
        plateHintMany.className = 'hint';
      }
    } else {
      renderTallerVehiclePicker([], '');
    }
    if (hint) {
      hint.textContent = 'Cliente encontrado en WalQo.';
      hint.className = 'hint ok';
    }
    updateTallerTitularCard();
  } catch (e) {
    if (hint) {
      hint.textContent = 'No se pudo consultar. Completá a mano.';
      hint.className = 'hint warn';
    }
  }
}
function renderTallerIngresoForm(opts) {
  opts = opts || {};
  var keepScroll = !!opts.keepScroll;
  var y = window.scrollY || window.pageYOffset || 0;
  if ($("tallerSaveErr")) $("tallerSaveErr").textContent = "";
  renderTallerWizardProgress();
  renderTallerDraftBanner();
  renderTallerStepBody();
  renderTallerWizardActions();
  if (keepScroll) {
    window.scrollTo(0, y);
    requestAnimationFrame(function () { window.scrollTo(0, y); });
  } else {
    window.scrollTo(0, 0);
  }
}
function initTallerIngresoWizard() {
  if (!tallerWizSession) {
    var stored = readTallerDraftStorage();
    tallerDraft = mergeTallerDraft(emptyTallerDraft(), stored);
    tallerWizStep = tallerClampStep(tallerDraft.step || 1);
    tallerWizSession = true;
  } else {
    tallerWizStep = tallerClampStep(tallerWizStep);
  }
  renderTallerIngresoForm();
  if (!tallerWizBound) {
    tallerWizBound = true;
    document.addEventListener("click", function (ev) {
      var go = ev.target.closest && ev.target.closest("[data-wiz-goto]");
      if (!go || !$("tallerIngresoView") || $("tallerIngresoView").classList.contains("hidden")) return;
      var next = Number(go.getAttribute("data-wiz-goto") || "1");
      if (!next || next === tallerWizStep) return;
      if (!tallerStepEnabled(next)) return;
      captureTallerStepFields();
      if (next > 1) {
        var plateOk = (tallerDraft.vehicle.plate || "").replace(/[^A-Za-z0-9]/g, "").length >= 5;
        var nameOk = ((tallerDraft.customer.first_name || "") + (tallerDraft.customer.last_name || "")).trim();
        if (!plateOk || !nameOk) {
          if (!validateTallerStep1(false)) return;
        }
      }
      tallerWizStep = tallerClampStep(next);
      renderTallerIngresoForm();
    });
    window.addEventListener("resize", function () { layoutTallerWizardChrome(); });
    window.addEventListener("orientationchange", function () {
      setTimeout(layoutTallerWizardChrome, 120);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", function () { layoutTallerWizardChrome(); });
      window.visualViewport.addEventListener("scroll", function () { layoutTallerWizardChrome(); });
    }
    document.addEventListener("focusin", function (ev) {
      var view = $("tallerIngresoView");
      if (!view || view.classList.contains("hidden")) return;
      var el = ev.target;
      if (!el || !view.contains(el)) return;
      if (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA" && el.tagName !== "SELECT") return;
      layoutTallerWizardChrome();
      setTimeout(function () {
        layoutTallerWizardChrome();
        try {
          el.scrollIntoView({ block: "center", behavior: "smooth" });
        } catch (e) {
          el.scrollIntoView(true);
        }
      }, 120);
    });
    document.addEventListener("focusout", function () {
      setTimeout(function () {
        layoutTallerWizardChrome();
      }, 160);
    });
  }
}
async function submitTallerIngreso() {
  captureTallerStepFields();
  if (!validateTallerStep1(true)) {
    tallerWizStep = 1;
    renderTallerIngresoForm();
    return;
  }
  var err = $("tallerSaveErr");
  if (err) err.textContent = "";
  busy(true);
  try {
    var checklist = buildTallerChecklistPayload();
    var yearNum = tallerDraft.vehicle.year === "" ? null : Number(tallerDraft.vehicle.year);
    await api("/v1/phone/taller/ingreso", {
      method: "POST",
      body: {
        customer: {
          first_name: tallerDraft.customer.first_name,
          last_name: tallerDraft.customer.last_name,
          phone: tallerDraft.customer.phone,
          document: tallerDraft.customer.document
        },
        vehicle: {
          plate: tallerDraft.vehicle.plate,
          brand: tallerDraft.vehicle.brand,
          model: tallerDraft.vehicle.model,
          year: yearNum != null && Number.isFinite(yearNum) ? Math.floor(yearNum) : null,
          odometer_km: tallerDraft.vehicle.odometer_km === "" ? null : Number(tallerDraft.vehicle.odometer_km)
        },
        checklist: checklist,
        received_by: "App celular"
      }
    });
    clearTallerDraftStorage();
    tallerDraft = emptyTallerDraft();
    tallerLookupVehicles = [];
    tallerWizStep = 1;
    tallerWizSession = false;
    toast('Peritaje enviado. Dejá WalQo abierto en la PC para crear la orden.');
    showScreen("taller-board");
    setTimeout(function () { loadTallerBoard().catch(function () {}); }, 2500);
  } catch (e) {
    if (err) err.textContent = e.message || "No se pudo guardar";
    toast(e.message || "No se pudo guardar", true);
  } finally {
    busy(false);
  }
}
function tallerStatusLabel(row) {
  var key = String((row && row.status) || "");
  if (key === "sync_error") return TALLER_STATUS.sync_error;
  if (row && row.pending && key !== "pending_sync" && key !== "sync_error") return TALLER_STATUS.pending_sync;
  if (TALLER_STATUS[key]) return TALLER_STATUS[key];
  return (row && row.status_label) || key || "";
}
function tallerStatusKey(row) {
  var st = String((row && row.status) || "");
  if (st === "sync_error") return "sync_error";
  if (row && row.pending && st !== "pending_sync" && st !== "sync_error") return "pending_sync";
  return st || "pending";
}
function tallerBadgeClass(row) {
  var st = tallerStatusKey(row);
  if (st === "sync_error") return "badge-soft badge-wait";
  if (st === "pending_sync" || st === "pending") return "badge-soft badge-warn";
  if (st === "waiting_parts") return "badge-soft badge-wait";
  if (st === "ready") return "badge-soft badge-ok";
  if (st === "in_progress") return "badge-soft badge-work";
  return "badge-soft";
}
function tallerNextAction(row) {
  if (row && row.next_action) return String(row.next_action);
  var st = tallerStatusKey(row);
  if (st === "sync_error") return "Revisá WalQo en la PC";
  if (st === "pending_sync") return "Dejá WalQo abierto en la PC";
  if (st === "pending") return "Revisar e iniciar";
  if (st === "in_progress") return "Continuar reparación";
  if (st === "waiting_parts") return "Conseguir / recibir repuestos";
  if (st === "ready") return "Entregar al cliente";
  return tallerStatusLabel(row) || "Seguir en taller";
}
function tallerTimeInShop(row) {
  var raw = String((row && (row.service_date || row.created_at)) || "").trim();
  if (!raw) return "";
  var parsed;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) parsed = new Date(raw + "T12:00:00");
  else parsed = new Date(raw.indexOf("T") >= 0 ? raw : raw.replace(" ", "T"));
  if (isNaN(parsed.getTime())) return "";
  var ms = Date.now() - parsed.getTime();
  if (ms < 0) return "Hoy";
  var mins = Math.floor(ms / 60000);
  if (mins < 60) return mins <= 1 ? "Hace un momento" : ("Hace " + mins + " min");
  var hours = Math.floor(mins / 60);
  if (hours < 24) return hours === 1 ? "Hace 1 h" : ("Hace " + hours + " h");
  var days = Math.floor(hours / 24);
  if (days === 1) return "Desde ayer";
  if (days < 14) return "Hace " + days + " días";
  var weeks = Math.floor(days / 7);
  if (days < 45) return weeks === 1 ? "Hace 1 semana" : ("Hace " + weeks + " semanas");
  var months = Math.floor(days / 30);
  return months <= 1 ? "Hace 1 mes" : ("Hace " + months + " meses");
}
function tallerBoardMatches(row, q, statusFilter) {
  var st = tallerStatusKey(row);
  if (statusFilter && statusFilter !== "all") {
    if (statusFilter === "sync_error") {
      if (st !== "sync_error") return false;
    } else if (statusFilter === "pending_sync") {
      if (st !== "pending_sync") return false;
    } else if (statusFilter === "pending") {
      if (st !== "pending") return false;
    } else if (st !== statusFilter) {
      return false;
    }
  }
  if (!q) return true;
  var hay = [
    row.plate, row.brand, row.model, row.customer_name, row.order_number, row.title, row.assignee
  ].filter(Boolean).join(" ").toLowerCase();
  return hay.indexOf(q) >= 0;
}
function renderTallerBoardFilters() {
  var box = $("tallerBoardStatusFilters");
  if (!box) return;
  box.innerHTML = TALLER_BOARD_STATUS_FILTERS.map(function (pair) {
    var key = pair[0];
    var label = pair[1];
    var cls = tallerBoardStatusFilter === key ? "on" : "";
    return '<button type="button" data-status="' + key + '" class="' + cls + '">' + esc(label) + "</button>";
  }).join("");
  Array.prototype.forEach.call(box.querySelectorAll("button[data-status]"), function (btn) {
    btn.onclick = function () {
      tallerBoardStatusFilter = btn.getAttribute("data-status") || "all";
      renderTallerBoardFilters();
      paintTallerBoard();
    };
  });
}
function paintTallerBoard() {
  var box = $("tallerBoardBody");
  if (!box) return;
  if (tallerBoardLoadError) {
    var errMsg = tallerBoardLoadError;
    var isConn = /conexión|internet|network|fetch/i.test(errMsg);
    box.innerHTML = '<div class="card note">'
      + '<strong>' + (isConn ? "Sin conexión" : "Error al sincronizar") + "</strong><br/>"
      + esc(errMsg)
      + '<br/><span style="display:block;margin-top:8px;color:var(--muted)">Revisá que WalQo esté abierto en la PC y reintentá.</span>'
      + '<button type="button" class="primary" style="margin-top:12px" id="tallerBoardRetry">Reintentar</button>'
      + "</div>";
    var retryBtn = $("tallerBoardRetry");
    if (retryBtn) retryBtn.onclick = function () { loadTallerBoard().catch(function () {}); };
    return;
  }
  var q = tallerBoardQuery.trim().toLowerCase();
  var board = (tallerBoardCache || []).filter(function (row) {
    return tallerBoardMatches(row, q, tallerBoardStatusFilter);
  });
  if (!tallerBoardCache || !tallerBoardCache.length) {
    box.innerHTML = '<div class="card note"><strong>Sin vehículos en el taller</strong><br/>No hay autos ingresados ahora. Los nuevos ingresos aparecen acá cuando se sincronizan.</div>';
    return;
  }
  if (!board.length) {
    box.innerHTML = '<div class="card note">Ningún vehículo coincide con el filtro. Probá otro estado o borrá la búsqueda.</div>';
    return;
  }
  var pendingN = (tallerBoardCache || []).filter(function (r) {
    return tallerStatusKey(r) === "pending_sync";
  }).length;
  var errN = (tallerBoardCache || []).filter(function (r) {
    return tallerStatusKey(r) === "sync_error";
  }).length;
  var banner = "";
  if (pendingN || errN) {
    banner = '<div class="taller-sync-banner"><strong>'
      + (errN ? (errN + " ingreso" + (errN === 1 ? "" : "s") + " con error") : (pendingN + " esperando la PC"))
      + "</strong>"
      + (errN
        ? "WalQo en la PC no pudo guardar el ingreso. Dejá la app abierta y revisá Configuración → App del celular."
        : "Dejá WalQo abierto en la PC (misma red/vínculo). En unos segundos pasa a orden de servicio.")
      + "</div>";
  }
  box.innerHTML = banner + board.map(function (row) {
    var st = tallerStatusLabel(row);
    var badge = tallerBadgeClass(row);
    var stKey = tallerStatusKey(row);
    var vehicle = [row.brand, row.model].filter(Boolean).join(" ") || "—";
    var time = tallerTimeInShop(row);
    var assignee = String(row.assignee || "").trim();
    var ot = row.order_number && row.order_number !== "—" ? String(row.order_number) : "";
    var bits = [];
    if (ot) bits.push('<span class="ot">' + esc(ot) + "</span>");
    if (time) bits.push("<span>" + esc(time) + "</span>");
    if (assignee) bits.push("<span>" + esc(assignee) + "</span>");
    else bits.push("<span>—</span>");
    return '<div class="taller-card' + (stKey === "sync_error" ? " sync-err" : "") + '">'
      + '<div class="head"><div class="plate">' + esc(row.plate || "Sin patente") + '</div>'
      + '<span class="' + badge + '">' + esc(st) + "</span></div>"
      + '<div class="vehicle">' + esc(vehicle) + "</div>"
      + '<div class="meta">' + esc(row.customer_name || "Sin cliente") + "</div>"
      + (bits.length ? '<div class="row-meta">' + bits.join("") + "</div>" : "")
      + '<div class="next"><span>Próxima: </span>' + esc(tallerNextAction(row)) + "</div>"
      + (row.title ? '<div class="meta">' + esc(row.title) + "</div>" : "")
      + "</div>";
  }).join("");
}
function countTallerBoard(board) {
  var counts = {
    inShop: 0,
    waitingReview: 0,
    inProgress: 0,
    waitingParts: 0,
    ready: 0
  };
  (board || []).forEach(function (row) {
    var st = tallerStatusKey(row);
    counts.inShop += 1;
    if (st === "pending" || st === "pending_sync" || st === "sync_error") counts.waitingReview += 1;
    else if (st === "in_progress") counts.inProgress += 1;
    else if (st === "waiting_parts") counts.waitingParts += 1;
    else if (st === "ready") counts.ready += 1;
    else counts.waitingReview += 1;
  });
  return counts;
}
function renderTallerHomeStats(counts, state) {
  var box = $("tallerHomeStats");
  if (!box) return;
  if (state === "loading") {
    box.innerHTML = '<div class="card note">Cargando el taller…</div>';
    return;
  }
  if (state === "error") {
    box.innerHTML = '<div class="card note">No se pudo cargar el tablero. Revisá la conexión y que WalQo esté abierto en la compu.</div>';
    return;
  }
  var c = counts || countTallerBoard([]);
  box.innerHTML =
    '<div class="taller-home-hero">'
    + '<div class="meta">Dentro del taller</div>'
    + '<div class="big">' + c.inShop + "</div>"
    + '<div class="hint">' + (c.inShop ? "Órdenes activas" : "Sin vehículos activos") + "</div>"
    + "</div>"
    + '<div class="taller-kpi-grid">'
    + '<div class="taller-kpi warn"><div class="lab">Esperando revisión</div><span class="num">' + c.waitingReview + "</span></div>"
    + '<div class="taller-kpi work"><div class="lab">En reparación</div><span class="num">' + c.inProgress + "</span></div>"
    + '<div class="taller-kpi wait"><div class="lab">Espera repuestos</div><span class="num">' + c.waitingParts + "</span></div>"
    + '<div class="taller-kpi ok"><div class="lab">Listos para entrega</div><span class="num">' + c.ready + "</span></div>"
    + "</div>"
    + '<p class="taller-home-note">Según el tablero (PC + ingresos pendientes).</p>';
}
async function loadTallerHome() {
  if (shopRubro !== "taller") return;
  var box = $("tallerHomeStats");
  if (!box) return;
  renderTallerHomeStats(null, "loading");
  try {
    var data = await api("/v1/phone/taller/tablero");
    var board = data.board || [];
    tallerBoardCache = board;
    if (!board.length) {
      renderTallerHomeStats(countTallerBoard([]), "ok");
      return;
    }
    renderTallerHomeStats(countTallerBoard(board), "ok");
  } catch (e) {
    renderTallerHomeStats(null, "error");
  }
}
async function loadTallerBoard() {
  var box = $("tallerBoardBody");
  if (!box) return;
  tallerBoardLoadError = "";
  box.innerHTML = '<div class="card note">Cargando tablero…</div>';
  renderTallerBoardFilters();
  try {
    var data = await api("/v1/phone/taller/tablero");
    tallerBoardCache = data.board || [];
    tallerBoardLoadError = "";
    if ($("tallerHomeStats") && shopRubro === "taller" && screen === "home") {
      renderTallerHomeStats(countTallerBoard(tallerBoardCache), "ok");
    }
    paintTallerBoard();
  } catch (e) {
    tallerBoardCache = [];
    tallerBoardLoadError = (e && e.message) ? String(e.message) : "No se pudo cargar el tablero";
    if ($("tallerHomeStats") && shopRubro === "taller" && screen === "home") {
      renderTallerHomeStats(null, "error");
    }
    paintTallerBoard();
  }
}
if ($("tallerBoardQ")) {
  $("tallerBoardQ").addEventListener("input", function () {
    tallerBoardQuery = (($("tallerBoardQ") && $("tallerBoardQ").value) || "");
    paintTallerBoard();
  });
}
function histFmtDate(raw) {
  var s = String(raw || "").trim();
  if (!s) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4);
  var d = s.slice(0, 16).replace("T", " ");
  if (/^\d{4}-\d{2}-\d{2}/.test(d)) {
    return d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) + (d.length > 10 ? d.slice(10) : "");
  }
  return d || "—";
}
function histFmtKm(km) {
  if (km == null || km === "" || !Number.isFinite(Number(km))) return "";
  return Number(km).toLocaleString("es-AR") + " km";
}
function histChecklistBits(checklistJson) {
  var bits = [];
  try {
    if (!checklistJson) return bits;
    var ck = typeof checklistJson === "string" ? JSON.parse(checklistJson) : checklistJson;
    if (ck && ck.pct) {
      if (ck.pct.pastillas_freno != null) bits.push("Pastillas " + ck.pct.pastillas_freno + "%");
      if (ck.pct.discos_freno != null) bits.push("Discos " + ck.pct.discos_freno + "%");
    }
    if (ck && ck.text && ck.text.aceite_motor) bits.push("Aceite " + ck.text.aceite_motor);
    if (ck && ck.motivo) bits.push(String(ck.motivo));
  } catch (e) {}
  return bits;
}
function renderHistInspectionCard(i) {
  var bits = histChecklistBits(i.checklist_json);
  var obsParts = [];
  if (i.notes) obsParts.push(String(i.notes));
  if (i.exterior_condition) obsParts.push("Exterior: " + i.exterior_condition);
  if (i.interior_condition) obsParts.push("Interior: " + i.interior_condition);
  if (bits.length) obsParts.push(bits.join(" · "));
  var meta = [histFmtDate(i.created_at)];
  var km = histFmtKm(i.odometer_km);
  if (km) meta.push(km);
  if (i.fuel_level) meta.push("Combustible " + i.fuel_level);
  if (i.received_by) meta.push("Recibió " + i.received_by);
  if (i.order_number) meta.push("Vinculada a " + i.order_number);
  else if (i.service_order_id) meta.push("Vinculada a OT");
  return '<div class="hist-item">'
    + '<div class="top"><div class="code">' + esc(i.inspection_number || "Peritaje") + "</div>"
    + '<span class="hist-kind peritaje">Peritaje</span></div>'
    + '<div class="body">' + esc(i.customer_reported || "Sin motivo cargado") + "</div>"
    + '<div class="meta">' + esc(meta.join(" · ")) + "</div>"
    + (obsParts.length ? '<div class="obs">' + esc(obsParts.join(" · ")) + "</div>" : "")
    + "</div>";
}
function renderHistOrderCard(o, kind) {
  var label = kind === "reparacion" ? "Reparación" : "Orden";
  var kindCls = kind === "reparacion" ? "reparacion" : "orden";
  var status = o.status_label || TALLER_STATUS[o.status] || o.status || "—";
  var meta = [];
  var when = o.service_date || o.created_at;
  if (when) meta.push(histFmtDate(when));
  var km = histFmtKm(o.odometer_km);
  if (km) meta.push(km);
  meta.push(status);
  var obs = o.subject_notes || o.notes || "";
  return '<div class="hist-item">'
    + '<div class="top"><div class="code">' + esc(o.order_number || "OT") + "</div>"
    + '<span class="hist-kind ' + kindCls + '">' + label + "</span></div>"
    + '<div class="body">' + esc(o.title || "—") + "</div>"
    + '<div class="meta">' + esc(meta.join(" · ")) + "</div>"
    + (obs ? '<div class="obs">' + esc(obs) + "</div>" : "")
    + "</div>";
}
async function searchTallerHistorial() {
  var plate = (($("tallerPlateQ") && $("tallerPlateQ").value) || "").trim();
  var box = $("tallerHistBody");
  if (!box) return;
  if (plate.replace(/[^A-Za-z0-9]/g, "").length < 5) {
    box.innerHTML = '<p class="err">Ingresá una patente válida.</p>';
    return;
  }
  box.innerHTML = '<div class="card note">Buscando ficha…</div>';
  try {
    var data = await api("/v1/phone/taller/historial?patente=" + encodeURIComponent(plate));
    if (!data.found || !data.vehicle) {
      box.innerHTML = '<div class="card note">' + esc(data.message || "Sin historial para esa patente.") + "</div>";
      return;
    }
    var v = data.vehicle;
    var customer = data.customer || {};
    var inspections = data.inspections || v.inspections || [];
    var orders = data.orders || v.orders || [];
    var repairs = data.repairs || orders.filter(function (o) { return o.status === "delivered"; });
    var openOrders = orders.filter(function (o) { return o.status !== "delivered"; });
    var vehLine = [v.brand, v.model].filter(Boolean).join(" ");
    if (v.year) vehLine = (vehLine ? vehLine + " · " : "") + String(v.year);
    var ownerName = customer.name || v.customer_name || "";
    var ownerPhone = customer.phone || v.customer_phone || "";
    var ownerLine = ownerName
      ? (ownerName + (ownerPhone ? " · " + ownerPhone : ""))
      : (ownerPhone || "Sin cliente cargado");
    var facts = [];
    var kmNow = histFmtKm(v.odometer_km);
    if (kmNow) facts.push('<span class="fact">' + esc(kmNow) + "</span>");
    facts.push('<span class="fact">' + esc(inspections.length + " peritaje" + (inspections.length === 1 ? "" : "s")) + "</span>");
    facts.push('<span class="fact">' + esc(orders.length + " orden" + (orders.length === 1 ? "" : "es")) + "</span>");
    if (repairs.length) {
      facts.push('<span class="fact">' + esc(repairs.length + " reparación" + (repairs.length === 1 ? "" : "es")) + "</span>");
    }
    var inspHtml = inspections.length
      ? inspections.map(renderHistInspectionCard).join("")
      : '<p class="hist-empty">Sin peritajes registrados.</p>';
    var ordersHtml = openOrders.length
      ? openOrders.map(function (o) { return renderHistOrderCard(o, "orden"); }).join("")
      : '<p class="hist-empty">Sin órdenes abiertas o en curso.</p>';
    var repairsHtml = repairs.length
      ? repairs.map(function (o) { return renderHistOrderCard(o, "reparacion"); }).join("")
      : '<p class="hist-empty">Sin reparaciones entregadas todavía.</p>';
    var notesHtml = v.notes
      ? '<div class="hist-item"><div class="body">' + esc(v.notes) + '</div><div class="meta">Nota del vehículo</div></div>'
      : "";
    box.innerHTML =
      '<div class="hist-fiche">'
      + '<div class="hist-hero">'
      + '<div class="plate">' + esc(v.plate || plate) + "</div>"
      + '<div class="veh">' + esc(vehLine || "—") + "</div>"
      + '<div class="owner">' + esc(ownerLine) + "</div>"
      + (facts.length ? '<div class="facts">' + facts.join("") + "</div>" : "")
      + "</div>"
      + (notesHtml
        ? '<div><div class="hist-sec-title"><span>Observaciones del vehículo</span></div>' + notesHtml + "</div>"
        : "")
      + '<div><div class="hist-sec-title"><span>Peritajes</span><span class="n">' + inspections.length + "</span></div>"
      + inspHtml + "</div>"
      + '<div><div class="hist-sec-title"><span>Órdenes de servicio</span><span class="n">' + openOrders.length + "</span></div>"
      + ordersHtml + "</div>"
      + '<div><div class="hist-sec-title"><span>Reparaciones realizadas</span><span class="n">' + repairs.length + "</span></div>"
      + repairsHtml + "</div>"
      + "</div>";
  } catch (e) {
    box.innerHTML = '<p class="err">' + esc(e.message || "No se pudo buscar") + "</p>";
  }
}
if ($("tallerHistBtn")) $("tallerHistBtn").onclick = function () { searchTallerHistorial(); };
if ($("tallerPlateQ")) {
  $("tallerPlateQ").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") { ev.preventDefault(); searchTallerHistorial(); }
  });
}
</script>
</body>
</html>`;

export const PHONE_PAGE = _PHONE_PAGE.replace(
  "__TALLER_BODY_SVGS__",
  "var TALLER_BODY_SVGS=" + JSON.stringify(BODY_SVG_BY_VIEW) + ";"
);
