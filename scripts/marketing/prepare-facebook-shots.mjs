#!/usr/bin/env node
/**
 * Prepara JPG listos para grupos de Facebook a partir de shots reales.
 * Formatos: 1200×630 (link/cover) y 1080×1080 (post cuadrado).
 *
 * Regla: SIEMPRE contain + pad (nunca cover/crop). Las capturas de WalQo
 * tienen que verse completas: menú lateral, encabezado, nombre del comercio.
 *
 * Uso: node scripts/marketing/prepare-facebook-shots.mjs
 * Requiere: ffmpeg en PATH
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "..");
const outRoot = path.join(root, "docs", "marketing", "facebook");
const BG = "0x0b1220";

/** @type {{ rubro: string, jobs: { src: string, out: string, w: number, h: number }[] }[]} */
const sets = [
  {
    rubro: "general",
    jobs: [
      { src: "docs/marketing/shots/portada-redes.png", out: "portada-planes-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/marketing/og/walqo-og.jpg", out: "og-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/marketing/shots/pos.png", out: "pos-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/marketing/shots/pos.png", out: "pos-1200x630.jpg", w: 1200, h: 630 },
    ],
  },
  {
    rubro: "kiosco",
    jobs: [
      { src: "docs/assets/shots/kiosco/app-inicio.jpg", out: "inicio-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/kiosco/app-inicio.jpg", out: "inicio-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/kiosco/app-caja.jpg", out: "caja-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/kiosco/app-cobrar.jpg", out: "cobrar-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/kiosco/app-stock.jpg", out: "stock-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/kiosco/app-fiado.jpg", out: "fiado-1080.jpg", w: 1080, h: 1080 },
    ],
  },
  {
    rubro: "gimnasio",
    jobs: [
      { src: "docs/assets/shots/gimnasio/app-recepcion.jpg", out: "recepcion-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/gimnasio/app-recepcion.jpg", out: "recepcion-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/gimnasio/app-checkin.jpg", out: "checkin-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/gimnasio/app-membresias.jpg", out: "membresias-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/gimnasio/app-carnet-qr.jpg", out: "carnet-qr-1080.jpg", w: 1080, h: 1080 },
    ],
  },
  {
    rubro: "restaurante",
    jobs: [
      { src: "docs/assets/shots/gastronomia/app-mesas.jpg", out: "mesas-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/gastronomia/app-mesas.jpg", out: "mesas-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/gastronomia/app-mesa-cuenta.jpg", out: "cuenta-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/gastronomia/app-caja.jpg", out: "caja-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/gastronomia/app-inicio.jpg", out: "inicio-1080.jpg", w: 1080, h: 1080 },
    ],
  },
  {
    rubro: "peluqueria",
    jobs: [
      { src: "docs/assets/shots/peluqueria/app-agenda.jpg", out: "agenda-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/peluqueria/app-agenda.jpg", out: "agenda-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/peluqueria/app-inicio.jpg", out: "inicio-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/peluqueria/app-comisiones.jpg", out: "comisiones-1080.jpg", w: 1080, h: 1080 },
    ],
  },
  {
    // Sin shots de UI ropa (talles/colores). Proxy: productos + stock de comercio.
    rubro: "ropa",
    jobs: [
      { src: "docs/assets/shots/general/app-productos.jpg", out: "productos-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/general/app-productos.jpg", out: "productos-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/marketing/shots/productos.png", out: "listado-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/kiosco/app-stock.jpg", out: "stock-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/marketing/shots/pos.png", out: "pos-1080.jpg", w: 1080, h: 1080 },
    ],
  },
  {
    rubro: "ferreteria",
    jobs: [
      { src: "docs/assets/shots/ferreteria/app-reportes.jpg", out: "reportes-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/ferreteria/app-reportes.jpg", out: "reportes-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/general/app-productos.jpg", out: "productos-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/kiosco/app-stock.jpg", out: "stock-1080.jpg", w: 1080, h: 1080 },
    ],
  },
  {
    rubro: "taller",
    jobs: [
      { src: "docs/assets/shots/taller/app-ordenes.jpg", out: "ordenes-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/taller/app-ordenes.jpg", out: "ordenes-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/taller/app-orden-detalle.jpg", out: "detalle-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/taller/app-turnos.jpg", out: "turnos-1080.jpg", w: 1080, h: 1080 },
    ],
  },
  {
    rubro: "celulares",
    jobs: [
      { src: "docs/assets/shots/celulares/app-celulares.jpg", out: "equipos-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/celulares/app-celulares.jpg", out: "equipos-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/celulares/app-imei.jpg", out: "imei-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/celulares/app-caja-imei.jpg", out: "caja-1080.jpg", w: 1080, h: 1080 },
    ],
  },
  {
    rubro: "clinica",
    jobs: [
      { src: "docs/assets/shots/clinica/app-inicio.jpg", out: "inicio-1200x630.jpg", w: 1200, h: 630 },
      { src: "docs/assets/shots/clinica/app-agenda-profesional.jpg", out: "agenda-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/clinica/app-pacientes.jpg", out: "pacientes-1080.jpg", w: 1080, h: 1080 },
      { src: "docs/assets/shots/clinica/app-ficha.jpg", out: "ficha-1080.jpg", w: 1080, h: 1080 },
    ],
  },
];

function ffmpegAvailable() {
  const r = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
  return r.status === 0;
}

function convert(srcAbs, destAbs, w, h) {
  // contain + pad marca: no recorta la UI (sidebar, header, carrito).
  // Un poco de margen interior (setsar) para que no pegue a los bordes del canvas.
  const vf = [
    `scale=${w}:${h}:force_original_aspect_ratio=decrease`,
    `pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:${BG}`,
  ].join(",");
  const r = spawnSync(
    "ffmpeg",
    ["-y", "-i", srcAbs, "-vf", vf, "-q:v", "3", destAbs],
    { encoding: "utf8" },
  );
  if (r.status !== 0) {
    throw new Error(`ffmpeg falló (${path.basename(srcAbs)} → ${path.basename(destAbs)}):\n${r.stderr?.slice(-400)}`);
  }
}

function main() {
  if (!ffmpegAvailable()) {
    console.error("Falta ffmpeg en PATH.");
    process.exit(1);
  }

  fs.mkdirSync(outRoot, { recursive: true });
  let ok = 0;
  let skip = 0;

  for (const set of sets) {
    const dir = path.join(outRoot, set.rubro);
    fs.mkdirSync(dir, { recursive: true });
    for (const job of set.jobs) {
      const srcAbs = path.join(root, job.src);
      const destAbs = path.join(dir, job.out);
      if (!fs.existsSync(srcAbs)) {
        console.warn(`⊘ falta fuente: ${job.src}`);
        skip++;
        continue;
      }
      convert(srcAbs, destAbs, job.w, job.h);
      const kb = Math.round(fs.statSync(destAbs).size / 1024);
      console.log(`✓ ${set.rubro}/${job.out} (${kb} KB)`);
      ok++;
    }
  }

  console.log(`\nListo: ${ok} JPG en docs/marketing/facebook/ (${skip} omitidos).`);
}

main();
