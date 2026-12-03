export const PHONE_PAGE = `<!DOCTYPE html>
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
    color-scheme: light;
    --bar: calc(62px + env(safe-area-inset-top));
    --bg: #eef2f6;
    --ink: #0f172a;
    --muted: #64748b;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; min-height: 100%; min-height: 100dvh; overflow-x: hidden; }
  html { background: #1d4ed8; }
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
  @keyframes rise { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  @keyframes slide { from { transform: translateX(-10px); } to { transform: none; } }
  #homeView:not(.hidden), #sellView:not(.hidden), #productsView:not(.hidden), #reportsView:not(.hidden), #cartView:not(.hidden), #turnosView:not(.hidden),
  #tallerHistView:not(.hidden), #tallerBoardView:not(.hidden), #tallerIngresoView:not(.hidden) {
    animation: rise .16s ease;
  }
  .taller-actions { display: grid; gap: 10px; margin-bottom: 14px; }
  .taller-actions .row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .taller-actions button { min-height: 48px; }
  .taller-card { background: #1f2937; border-radius: 14px; padding: 12px 14px; margin-bottom: 10px; }
  .taller-card .plate { font-weight: 700; font-size: 1.05rem; color: #fff; }
  .taller-card .meta { color: #94a3b8; margin-top: 4px; }
  .taller-chipgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .taller-chip {
    display: flex; align-items: center; gap: 8px;
    background: #111827; border: 1px solid #334155; border-radius: 12px;
    padding: 10px 12px; color: #e2e8f0; font-size: 0.86rem;
  }
  .taller-chip.on { border-color: #ef4444; background: #450a0a; color: #fecaca; }
  .taller-chip input { width: 18px; height: 18px; accent-color: #3b82f6; }
  .taller-section { margin: 16px 0 8px; font-weight: 700; color: #93c5fd; }
  .taller-toggle { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; border-top: 1px solid #334155; }
  .taller-toggle:first-of-type { border-top: 0; }
  .pct-block { background: #111827; border: 1px solid #334155; border-radius: 14px; padding: 12px; margin-bottom: 10px; }
  .pct-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: #e2e8f0; font-size: 0.9rem; font-weight: 600; }
  .pct-fill { height: 12px; border-radius: 999px; background: #0f172a; overflow: hidden; margin: 10px 0 8px; }
  .pct-fill > i { display: block; height: 100%; border-radius: 999px; background: #22c55e; }
  .pct-fill.warn > i { background: #f59e0b; }
  .pct-fill.bad > i { background: #ef4444; }
  .pct-block input[type=range] { width: 100%; accent-color: #3b82f6; }
  .chip-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .chip-row button {
    width: auto; padding: 8px 12px; border-radius: 999px; font-size: 0.78rem;
    background: #0f172a; color: #cbd5e1; border: 1px solid #334155;
  }
  .chip-row button.on { background: #1e3a8a; color: #dbeafe; border-color: #60a5fa; }
  .oil-block { background: #111827; border: 1px solid #334155; border-radius: 14px; padding: 12px; margin-bottom: 10px; }
  .oil-block .lab { color: #e2e8f0; font-weight: 600; font-size: 0.9rem; }
  .oil-block .val { color: #94a3b8; font-size: 0.78rem; margin-top: 4px; }
  .oil-track { height: 14px; border-radius: 999px; background: #0f172a; overflow: hidden; margin: 10px 0; }
  .oil-track > i { display: block; height: 100%; border-radius: 999px; }
  .oil-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
  .oil-grid button {
    display: flex; flex-direction: column; align-items: center; gap: 6px;
    padding: 8px 4px; border-radius: 12px; font-size: 0.68rem; color: #cbd5e1;
    background: #0f172a; border: 1px solid #334155;
  }
  .oil-grid button.on { border-color: #fff; box-shadow: 0 0 0 2px rgba(59,130,246,.45); }
  .oil-swatch { width: 100%; max-width: 28px; height: 18px; border-radius: 6px; border: 1px solid rgba(0,0,0,.35); }
  .badge-soft { display: inline-block; border-radius: 999px; padding: 2px 10px; font-size: 0.75rem; background: #1e3a8a; color: #bfdbfe; }
  .badge-warn { background: #78350f; color: #fde68a; }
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
      </div>
      <div id="homeBody"></div>
    </div>
    <div id="tallerHistView" class="hidden">
      <div class="search">
        <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
        <input id="tallerPlateQ" placeholder="Ingresá patente" autocapitalize="characters" />
      </div>
      <button type="button" class="primary" id="tallerHistBtn" style="margin-top:10px">Buscar</button>
      <div id="tallerHistBody" style="margin-top:14px"></div>
    </div>
    <div id="tallerBoardView" class="hidden">
      <p class="note">Autos en el taller. Los ingresos nuevos aparecen acá cuando la compu está abierta.</p>
      <div id="tallerBoardBody"></div>
    </div>
    <div id="tallerIngresoView" class="hidden">
      <div id="tallerIngresoBody"></div>
      <button type="button" class="primary" id="tallerSaveBtn" style="margin-top:16px">Guardar ficha</button>
      <p id="tallerSaveErr" class="err"></p>
    </div>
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
      <button type="button" data-go="sell"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/><path d="M3 4h2l2.2 11h11.3l1.8-8H7"/></svg><span>Vender</span></button>
      <button type="button" data-go="products"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5 12 12 4 7.5z"/><path d="M4 7.5V16.5L12 21l8-4.5V7.5"/><path d="M12 12v9"/></svg><span>Productos</span></button>
      <button type="button" data-go="reports"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15v-4"/><path d="M12 15V8"/><path d="M16 15v-6"/></svg><span>Reportes</span></button>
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
async function load() {
  busy(true);
  try {
  var data = await api("/v1/catalog");
  catalog = data.products || [];
  shopRubro = data.rubro || "";
  var showTurnos = shopRubro === "estetica" || shopRubro === "clinica" || shopRubro === "taller";
  var showTaller = shopRubro === "taller";
  $("drawerTurnos").classList.toggle("hidden", !showTurnos);
  $("turnosEntry").classList.toggle("hidden", !showTurnos);
  if ($("drawerTallerSec")) $("drawerTallerSec").classList.toggle("hidden", !showTaller);
  if ($("tallerEntry")) $("tallerEntry").classList.toggle("hidden", !showTaller);
  $("shop").textContent = data.business_name || "Productos del comercio";
  var box = $("conflicts");
  var items = data.conflicts || [];
  box.innerHTML = items.length
    ? '<div class="banner">La compu y el celular cambiaron lo mismo. Quedó el cambio que llegó último. ' + items.length + " para revisar en la compu.</div>"
    : "";
  if (!editing()) render();
  if (screen === "sell" && document.activeElement !== $("sellQ")) renderSell();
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
    err.textContent = "El fiado se anota en la compu, con un cliente. Elegí otro medio.";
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
var PAY = { efectivo: "Efectivo", "débito": "Débito", "crédito": "Crédito", debito: "Débito", credito: "Crédito", transferencia: "Transferencia", qr: "QR", mercadopago: "Mercado Pago", payway: "Payway", fiado: "Fiado" };
function payName(id) { return PAY[id] || id || "Otro"; }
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
    ["fiado", "Fiado"]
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
  if (sell) renderSell();
  if (cartOn) renderCart();
  if (turnos) loadTurnos().catch(function (e) { $("turnosBody").innerHTML = '<p class="err">' + esc(e.message || "No se pudo cargar") + "</p>"; });
  if (tallerHist && $("tallerHistBody") && !$("tallerHistBody").innerHTML) {
    $("tallerHistBody").innerHTML = '<div class="card note">Buscá por patente para ver reparaciones y peritajes.</div>';
  }
  if (tallerBoard) loadTallerBoard().catch(function (e) {
    $("tallerBoardBody").innerHTML = '<p class="err">' + esc(e.message || "No se pudo cargar") + "</p>";
  });
  if (tallerIngreso) renderTallerIngresoForm();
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
setInterval(function () {
  if (!token || document.hidden) return;
  if (screen === "products" || screen === "sell") load().catch(function () {});
  else if (screen === "turnos") loadTurnos().catch(function () {});
  else if (screen === "taller-board") loadTallerBoard().catch(function () {});
  else loadReports().catch(function () {});
}, 8000);

var TALLER_STATUS = {
  pending: "Pendiente",
  in_progress: "En curso",
  ready: "Lista",
  pending_sync: "Esperando PC",
  delivered: "Entregada",
  cancelled: "Cancelada"
};
var TALLER_COMPONENTS = [
  ["cazoletas", "Cazoletas"],
  ["precaps", "Precaps"],
  ["fuelle_homocinetica", "Fuelle homocinética"],
  ["bieletas", "Bieletas"],
  ["rotulas", "Rótulas"],
  ["homocinetica_rueda", "Homocinética L/rueda"],
  ["fuelle_transmision", "Fuelle transmisión"],
  ["bujes_parrilla", "Bujes de parrilla"],
  ["extremos", "Extremos"],
  ["homocinetica_caja", "Homocinética L/caja"],
  ["maza_rueda", "Maza de rueda"],
  ["buje_barra_estabilizadora", "Buje barra estabilizadora"]
];
var TALLER_PCT_STEPS = [100, 75, 50, 25, 0];
var TALLER_COND = ["OK", "Revisar", "Mal", "Cambiar"];
var TALLER_ABS = ["OK", "Testigo", "Fallo", "Sin ABS"];
var TALLER_OIL = [
  { id: "nuevo", label: "Nuevo", color: "#f5c518" },
  { id: "claro", label: "Claro", color: "#c9a227" },
  { id: "medio", label: "Medio", color: "#6b5428" },
  { id: "oscuro", label: "Oscuro", color: "#3a342c" },
  { id: "negro", label: "Negro", color: "#111111" }
];
function tallerPctTone(n) {
  if (n >= 75) return "";
  if (n >= 40) return " warn";
  return " bad";
}
function tallerPctField(id, label) {
  return '<div class="pct-block" data-pct="' + id + '">'
    + '<div class="pct-head"><span>' + esc(label) + '</span><span class="pct-val" id="' + id + 'Val">100%</span></div>'
    + '<div class="pct-fill" id="' + id + 'Fill"><i style="width:100%"></i></div>'
    + '<input type="range" id="' + id + '" min="0" max="100" step="5" value="100" />'
    + '<div class="chip-row" data-pct-chips="' + id + '">'
    + TALLER_PCT_STEPS.map(function (s) {
      return '<button type="button" data-pct-set="' + id + '" data-v="' + s + '"' + (s === 100 ? ' class="on"' : "") + ">" + s + "%</button>";
    }).join("")
    + "</div>"
    + '<label class="taller-chip" style="margin-top:8px"><input type="checkbox" id="' + id + 'Bad" /> En mal estado</label>'
    + "</div>";
}
function tallerChipField(id, label, options) {
  return '<div style="margin-bottom:12px" data-chip-field="' + id + '">'
    + "<label>" + esc(label) + "</label>"
    + '<input type="hidden" id="' + id + '" value="" />'
    + '<div class="chip-row">'
    + options.map(function (opt) {
      return '<button type="button" data-chip-set="' + id + '" data-v="' + esc(opt) + '">' + esc(opt) + "</button>";
    }).join("")
    + "</div></div>";
}
function tallerOilField(id, label) {
  return '<div class="oil-block" data-oil="' + id + '">'
    + '<div class="lab">' + esc(label) + '</div>'
    + '<div class="val" id="' + id + 'Val">Sin indicar</div>'
    + '<div class="oil-track" id="' + id + 'Track"><i style="width:0"></i></div>'
    + '<input type="hidden" id="' + id + '" value="" />'
    + '<div class="oil-grid">'
    + TALLER_OIL.map(function (o, idx) {
      return '<button type="button" data-oil-set="' + id + '" data-v="' + o.id + '" data-i="' + idx + '">'
        + '<span class="oil-swatch" style="background:' + o.color + '"></span>' + esc(o.label) + "</button>";
    }).join("")
    + "</div></div>";
}
function bindTallerIngresoControls(root) {
  if (!root) return;
  root.querySelectorAll("input[type=range][id]").forEach(function (range) {
    function sync() {
      var n = Number(range.value || 0);
      var fill = $(range.id + "Fill");
      var val = $(range.id + "Val");
      if (fill) {
        fill.className = "pct-fill" + tallerPctTone(n);
        fill.innerHTML = '<i style="width:' + n + '%"></i>';
      }
      if (val) val.textContent = n + "%";
      root.querySelectorAll('[data-pct-set="' + range.id + '"]').forEach(function (btn) {
        btn.classList.toggle("on", Number(btn.getAttribute("data-v")) === n);
      });
    }
    range.addEventListener("input", sync);
    sync();
  });
  root.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var pctSet = t.getAttribute("data-pct-set");
    if (pctSet) {
      var range = $(pctSet);
      if (range) {
        range.value = String(t.getAttribute("data-v") || "0");
        range.dispatchEvent(new Event("input"));
      }
      return;
    }
    var chipSet = t.getAttribute("data-chip-set");
    if (chipSet) {
      var hidden = $(chipSet);
      var next = t.getAttribute("data-v") || "";
      if (hidden) {
        hidden.value = hidden.value === next ? "" : next;
        root.querySelectorAll('[data-chip-set="' + chipSet + '"]').forEach(function (btn) {
          btn.classList.toggle("on", btn.getAttribute("data-v") === hidden.value);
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
    var comp = t.closest && t.closest("[data-comp-btn]");
    if (comp) {
      comp.classList.toggle("on");
      var check = comp.querySelector("input");
      if (check) check.checked = comp.classList.contains("on");
    }
  });
}
function renderTallerIngresoForm() {
  var box = $("tallerIngresoBody");
  if (!box) return;
  var chips = TALLER_COMPONENTS.map(function (c) {
    return '<button type="button" class="taller-chip" data-comp-btn data-comp="' + c[0] + '"><input type="checkbox" data-comp="' + c[0] + '" tabindex="-1" /> ' + esc(c[1]) + "</button>";
  }).join("");
  box.innerHTML =
    '<div class="taller-section">1. Datos del cliente</div>'
    + "<label>Nombre</label><input id=\"tiFirst\" placeholder=\"Nombre\" />"
    + "<label>Apellido</label><input id=\"tiLast\" placeholder=\"Apellido\" />"
    + "<label>Celular</label><input id=\"tiPhone\" placeholder=\"11…\" inputmode=\"tel\" />"
    + '<div class="taller-section">2. Datos del vehículo</div>'
    + "<label>Patente</label><input id=\"tiPlate\" placeholder=\"ABC123\" autocapitalize=\"characters\" />"
    + "<label>Marca</label><input id=\"tiBrand\" placeholder=\"Ej. Ford\" />"
    + "<label>Modelo</label><input id=\"tiModel\" placeholder=\"Ej. Focus\" />"
    + "<label>Kilometraje</label><input id=\"tiKm\" type=\"number\" min=\"0\" inputmode=\"numeric\" placeholder=\"0\" />"
    + '<div class="taller-section">A. Tren de rodaje y frenos</div>'
    + tallerPctField("tiAmortDel", "Amortiguadores delanteros")
    + tallerPctField("tiAmortTras", "Amortiguadores traseros")
    + tallerPctField("tiDiscos", "Discos de freno")
    + tallerPctField("tiPastillas", "Pastillas de freno")
    + tallerChipField("tiResortes", "Resortes", TALLER_COND)
    + tallerChipField("tiRuleDel", "Rulemán delantero", TALLER_COND)
    + tallerChipField("tiRuleTras", "Rulemán trasero", TALLER_COND)
    + tallerChipField("tiFuelleDir", "Fuelle de dirección", TALLER_COND)
    + '<div class="taller-section">Marcar componentes en mal estado</div>'
    + '<div class="taller-chipgrid">' + chips + "</div>"
    + '<div class="taller-section">B. Fluidos (color del aceite)</div>'
    + tallerOilField("tiAceiteMot", "Aceite de motor")
    + tallerOilField("tiAceiteTra", "Aceite de transmisión")
    + tallerOilField("tiAceiteDir", "Aceite dirección hidráulica")
    + '<div class="taller-section">C. Tablero, sensores y luces</div>'
    + tallerChipField("tiAbs", "ABS", TALLER_ABS)
    + '<div class="card" style="margin-top:8px">'
    + '<div class="taller-toggle"><span>Presión de aceite</span><input type="checkbox" id="tiPresion" /></div>'
    + '<div class="taller-toggle"><span>Luces exteriores</span><input type="checkbox" id="tiLuces" /></div>'
    + '<div class="taller-toggle"><span>Check engine</span><input type="checkbox" id="tiCheck" /></div>'
    + "</div>"
    + '<div class="taller-section">D. Neumáticos y llantas</div>'
    + tallerChipField("tiLlantas", "Llantas", TALLER_COND)
    + tallerChipField("tiNeumaticos", "Neumáticos", TALLER_COND)
    + '<div class="taller-section">4. Motivo del ingreso</div>'
    + '<label>Descripción</label><textarea id="tiMotivo" rows="3" placeholder="Ruidos, trabajo pedido…"></textarea>';
  if ($("tallerSaveErr")) $("tallerSaveErr").textContent = "";
  bindTallerIngresoControls(box);
}
function collectTallerChecklist() {
  function n(id) { return Number(($(id) && $(id).value) || 0); }
  function t(id) { return (($(id) && $(id).value) || "").trim(); }
  function bad(id) { return !!( $(id) && $(id).checked); }
  var components = {};
  var nodes = document.querySelectorAll("input[data-comp]");
  for (var i = 0; i < nodes.length; i++) {
    if (nodes[i].checked) components[nodes[i].getAttribute("data-comp")] = true;
  }
  return {
    pct: {
      amortiguadores_del: n("tiAmortDel"),
      amortiguadores_tras: n("tiAmortTras"),
      discos_freno: n("tiDiscos"),
      pastillas_freno: n("tiPastillas")
    },
    bad: {
      amortiguadores_del: bad("tiAmortDelBad"),
      amortiguadores_tras: bad("tiAmortTrasBad"),
      discos_freno: bad("tiDiscosBad"),
      pastillas_freno: bad("tiPastillasBad")
    },
    text: {
      resortes: t("tiResortes"),
      ruleman_del: t("tiRuleDel"),
      ruleman_tras: t("tiRuleTras"),
      fuelle_direccion: t("tiFuelleDir"),
      aceite_motor: t("tiAceiteMot"),
      aceite_transmision: t("tiAceiteTra"),
      aceite_direccion: t("tiAceiteDir"),
      abs: t("tiAbs"),
      llantas: t("tiLlantas"),
      neumaticos: t("tiNeumaticos")
    },
    components: components,
    toggles: {
      presion_aceite: bad("tiPresion"),
      luces_ext: bad("tiLuces"),
      check_engine: bad("tiCheck")
    },
    motivo: t("tiMotivo")
  };
}
async function loadTallerBoard() {
  var box = $("tallerBoardBody");
  if (!box) return;
  box.innerHTML = '<div class="card note">Cargando tablero…</div>';
  var data = await api("/v1/phone/taller/tablero");
  var board = data.board || [];
  if (!board.length) {
    box.innerHTML = '<div class="card note">No hay autos ingresados en el taller actualmente. Los nuevos ingresos aparecerán acá.</div>';
    return;
  }
  box.innerHTML = board.map(function (row) {
    var st = row.status_label || TALLER_STATUS[row.status] || row.status || "";
    var badge = row.pending ? "badge-soft badge-warn" : "badge-soft";
    return '<div class="taller-card">'
      + '<div class="plate">' + esc(row.plate || "Sin patente") + ' <span class="' + badge + '">' + esc(st) + "</span></div>"
      + '<div class="meta">' + esc([row.brand, row.model].filter(Boolean).join(" ") || "—") + "</div>"
      + '<div class="meta">' + esc(row.customer_name || "") + (row.order_number && row.order_number !== "—" ? " · " + esc(row.order_number) : "") + "</div>"
      + '<div class="meta">' + esc(row.title || "") + "</div>"
      + "</div>";
  }).join("");
}
async function searchTallerHistorial() {
  var plate = (($("tallerPlateQ") && $("tallerPlateQ").value) || "").trim();
  var box = $("tallerHistBody");
  if (!box) return;
  if (plate.replace(/[^A-Za-z0-9]/g, "").length < 5) {
    box.innerHTML = '<p class="err">Ingresá una patente válida.</p>';
    return;
  }
  box.innerHTML = '<div class="card note">Buscando…</div>';
  try {
    var data = await api("/v1/phone/taller/historial?patente=" + encodeURIComponent(plate));
    if (!data.found || !data.vehicle) {
      box.innerHTML = '<div class="card note">' + esc(data.message || "Sin historial para esa patente.") + "</div>";
      return;
    }
    var v = data.vehicle;
    var orders = (v.orders || []).map(function (o) {
      return '<div class="taller-card"><div class="plate">' + esc(o.order_number || "") + '</div>'
        + '<div class="meta">' + esc(o.title || "") + " · " + esc(TALLER_STATUS[o.status] || o.status || "") + "</div>"
        + '<div class="meta">' + esc(String(o.created_at || "").slice(0, 16)) + "</div></div>";
    }).join("");
    var inspections = (v.inspections || []).map(function (i) {
      var extra = "";
      try {
        if (i.checklist_json) {
          var ck = typeof i.checklist_json === "string" ? JSON.parse(i.checklist_json) : i.checklist_json;
          var bits = [];
          if (ck && ck.pct) {
            if (ck.pct.pastillas_freno != null) bits.push("Pastillas " + ck.pct.pastillas_freno + "%");
            if (ck.pct.discos_freno != null) bits.push("Discos " + ck.pct.discos_freno + "%");
          }
          if (ck && ck.text && ck.text.aceite_motor) bits.push("Aceite " + ck.text.aceite_motor);
          if (bits.length) extra = '<div class="meta">' + esc(bits.join(" · ")) + "</div>";
        }
      } catch (e) {}
      return '<div class="taller-card"><div class="plate">' + esc(i.inspection_number || "Peritaje") + "</div>"
        + '<div class="meta">' + esc(i.customer_reported || "Sin motivo") + "</div>"
        + '<div class="meta">' + esc(String(i.created_at || "").slice(0, 16))
        + (i.odometer_km != null ? " · " + esc(String(i.odometer_km)) + " km" : "")
        + (i.service_order_id ? " · OT" : "") + "</div>"
        + extra + "</div>";
    }).join("");
    box.innerHTML =
      '<div class="taller-card"><div class="plate">' + esc(v.plate || plate) + "</div>"
      + '<div class="meta">' + esc([v.brand, v.model].filter(Boolean).join(" ") || "—") + "</div>"
      + '<div class="meta">' + esc(v.customer_name || "") + "</div></div>"
      + "<strong>Reparaciones</strong>" + (orders || '<p class="note">Sin órdenes.</p>')
      + "<strong style=\"display:block;margin-top:12px\">Peritajes</strong>" + (inspections || '<p class="note">Sin peritajes.</p>');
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
if ($("tallerSaveBtn")) {
  $("tallerSaveBtn").onclick = async function () {
    var err = $("tallerSaveErr");
    if (err) err.textContent = "";
    busy(true);
    try {
      var checklist = collectTallerChecklist();
      await api("/v1/phone/taller/ingreso", {
        method: "POST",
        body: {
          customer: {
            first_name: (($("tiFirst") && $("tiFirst").value) || "").trim(),
            last_name: (($("tiLast") && $("tiLast").value) || "").trim(),
            phone: (($("tiPhone") && $("tiPhone").value) || "").trim()
          },
          vehicle: {
            plate: (($("tiPlate") && $("tiPlate").value) || "").trim(),
            brand: (($("tiBrand") && $("tiBrand").value) || "").trim(),
            model: (($("tiModel") && $("tiModel").value) || "").trim(),
            odometer_km: (($("tiKm") && $("tiKm").value) || "").trim() === "" ? null : Number($("tiKm").value)
          },
          checklist: checklist,
          received_by: "App celular"
        }
      });
      toast("Ficha enviada. Se guarda en la PC cuando WalQo está abierto.");
      showScreen("taller-board");
    } catch (e) {
      if (err) err.textContent = e.message || "No se pudo guardar";
      toast(e.message || "No se pudo guardar", true);
    } finally {
      busy(false);
    }
  };
}
</script>
</body>
</html>`;
