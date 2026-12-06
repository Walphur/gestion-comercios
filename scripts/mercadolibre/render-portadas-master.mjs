#!/usr/bin/env node
/**
 * Genera portadas BRANDED 1200×1200 (PNG) con la plantilla maestra por rubro.
 * Solo para docs / Facebook / WhatsApp. NUNCA pisa la foto 1 de ML.
 *
 *   node scripts/mercadolibre/render-portadas-master.mjs
 *   node scripts/mercadolibre/render-portadas-master.mjs kiosco-almacen
 *
 * Salida:
 *   docs/growth/ml-portadas-v2/<slug>-portada.png
 *   marketing/mercadolibre/<slug>/00-portada-master.png
 *
 * Foto 1 ML (`01-portada.jpg`) la genera `node scripts/build-mercadolibre.mjs`
 * (laptop + captura, sin texto/logo/badges). No la toques desde aquí.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { LISTINGS } from "./listings.mjs";
import { PORTADA_MASTER } from "./portada-master-data.mjs";
import { masterCoverHtml } from "./portada-master-html.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT_V2 = path.join(ROOT, "docs", "growth", "ml-portadas-v2");
const OUT_ML = path.join(ROOT, "marketing", "mercadolibre");
const TMP = path.join(OUT_ML, ".tmp-portada-master");
const onlySlug = process.argv.slice(2).find((a) => !a.startsWith("-"));

fs.mkdirSync(OUT_V2, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const browser = await chromium.launch({ channel: "msedge" }).catch(() => chromium.launch());
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
  for (const listing of LISTINGS) {
    if (onlySlug && listing.slug !== onlySlug) continue;
    const cfg = PORTADA_MASTER[listing.slug];
    if (!cfg) {
      console.warn(`skip ${listing.slug}: sin PORTADA_MASTER`);
      continue;
    }
    const html = masterCoverHtml(cfg);
    const htmlPath = path.join(TMP, `${listing.slug}.html`);
    fs.writeFileSync(htmlPath, html, "utf8");
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const pngV2 = path.join(OUT_V2, `${listing.slug}-portada.png`);
    const dir = path.join(OUT_ML, listing.slug);
    fs.mkdirSync(dir, { recursive: true });
    const pngLocal = path.join(dir, "00-portada-master.png");

    await page.screenshot({ path: pngV2, type: "png" });
    fs.copyFileSync(pngV2, pngLocal);
    // Hard rule: never write branded covers to 01-portada.jpg (ML foto 1).
    console.log("OK", listing.slug, "→", path.relative(ROOT, pngV2), "+ 00-portada-master.png");
  }

  // Plantilla editable con placeholders (referencia para nuevos rubros)
  const templateCfg = {
    rubroLabel: "{RUBRO}",
    headline: "Tu negocio,",
    highlight: "más simple y más rentable",
    sub: "Gestioná ventas, stock, clientes y tu operación diaria en un solo lugar.",
    benefits: [
      { icon: "cart", label: "Punto de venta" },
      { icon: "box", label: "Stock e inventario" },
      { icon: "users", label: "Clientes y cuentas" },
      { icon: "chart", label: "Reportes" },
    ],
    modalities: ["desktop", "web"],
    desktop: "docs:kiosco/app-inicio.jpg",
    tablet: "docs:kiosco/app-caja.jpg",
    phone: "docs:kiosco/movil-tienda-inicio.jpg",
  };
  const masterPath = path.join(ROOT, "scripts", "mercadolibre", "templates", "portada-maestra.html");
  fs.mkdirSync(path.dirname(masterPath), { recursive: true });
  fs.writeFileSync(masterPath, masterCoverHtml(templateCfg), "utf8");
  console.log("OK plantilla", path.relative(ROOT, masterPath));
} finally {
  await browser.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}
