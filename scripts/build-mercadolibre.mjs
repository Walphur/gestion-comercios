#!/usr/bin/env node
/**
 * Publicaciones de Mercado Libre por rubro: publicaciones.md, publicaciones.json e imágenes
 * 1200×1200 en marketing/mercadolibre/<rubro>/.
 * Uso: node scripts/build-mercadolibre.mjs [--solo-textos] [slug]
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import {
  LISTINGS,
  PLANS,
  ML_FIRST_MONTH_FREE,
  attributesFor,
  formatPrice,
  priceWithFee,
  mlNet,
  mlFixedFee,
  ML_FEE,
} from "./mercadolibre/listings.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "marketing", "mercadolibre");
const args = process.argv.slice(2);
const onlyText = args.includes("--solo-textos");
const onlySlug = args.find((a) => !a.startsWith("--"));

const SRC = {
  docs: path.join(ROOT, "docs", "assets", "shots"),
  cap: path.join(OUT, "capturas"),
};
const fileUrl = (p) => pathToFileURL(p).href;

function resolveShot(ref) {
  const spec = typeof ref === "string" ? { src: ref } : ref;
  const [kind, rel] = spec.src.split(":");
  const abs = path.join(SRC[kind], rel);
  if (!fs.existsSync(abs)) throw new Error(`Falta la captura ${spec.src}`);
  return { url: fileUrl(abs), cropTop: spec.cropTop ?? 0, cropBottom: spec.cropBottom ?? 0 };
}

/* ---------------- validación ---------------- */

const problems = [];
for (const l of LISTINGS) {
  if (l.title.length > 60) problems.push(`${l.slug}: título de ${l.title.length} caracteres`);
  if (/[—–]/.test(l.description)) problems.push(`${l.slug}: guion largo en la descripción`);
  if (/https?:|www\.|\.pro\b|\.com\b/i.test(l.description)) problems.push(`${l.slug}: link en la descripción`);
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(l.description + l.title)) problems.push(`${l.slug}: emoji`);
  if (/<[a-z]/i.test(l.description)) problems.push(`${l.slug}: HTML en la descripción`);
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}

/* ---------------- imágenes ---------------- */

const CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 1200px; }
body { position: relative; overflow: hidden; background: #fff; }
.top { position: absolute; left: 72px; right: 72px; top: 60px; }

.laptop { position: absolute; left: 50%; transform: translateX(-50%); }
.laptop .lid {
  background: #0f1729; border-radius: 26px 26px 10px 10px; padding: 22px 22px 26px;
  box-shadow: 0 40px 80px -30px rgba(15,23,41,0.45), 0 0 0 2px #273249 inset;
}
.laptop .screen { border-radius: 6px; overflow: hidden; background: #fff; aspect-ratio: 16 / 10; }
.laptop .screen img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top left; }
.laptop .base {
  position: relative; height: 26px; margin: 0 -70px;
  background: linear-gradient(#dfe4ee, #b9c1d0); border-radius: 2px 2px 22px 22px;
  box-shadow: 0 24px 40px -18px rgba(15,23,41,0.35);
}
.laptop .base::before {
  content: ""; position: absolute; left: 50%; top: 0; transform: translateX(-50%);
  width: 180px; height: 10px; background: #a9b2c3; border-radius: 0 0 12px 12px;
}

.phone {
  position: absolute; background: #0f1729; border-radius: 46px; padding: 34px 12px 18px;
  box-shadow: 0 40px 70px -24px rgba(15,23,41,0.5), 0 0 0 2px #273249 inset;
}
.phone .screen { border-radius: 22px 22px 32px 32px; overflow: hidden; background: #fff; }
.phone .screen img { display: block; width: 100%; }
.phone .notch {
  position: absolute; top: 14px; left: 50%; transform: translateX(-50%);
  width: 64px; height: 7px; background: #2c3852; border-radius: 4px;
}
`;

/** data-follow: distancia en px debajo del bloque de títulos (se ubica al renderizar). */
function laptopHtml(shot, { width, follow }) {
  const s = resolveShot(shot);
  return `<div class="laptop" data-follow="${follow}" style="width:${width}px">
    <div class="lid"><div class="screen"><img src="${s.url}" alt="" /></div></div>
    <div class="base"></div>
  </div>`;
}

function phoneHtml(shot, { width, left, follow, maxScreenH }) {
  const s = resolveShot(shot);
  const inner = width - 24;
  const scale = inner / 780;
  const screenH = Math.min(maxScreenH, Math.floor((1688 - s.cropTop - s.cropBottom) * scale));
  return `<div class="phone" data-follow="${follow}" style="width:${width}px; left:${left}px">
    <div class="notch"></div>
    <div class="screen" style="height:${screenH}px">
      <img src="${s.url}" alt="" style="margin-top:${-Math.round(s.cropTop * scale)}px" />
    </div>
  </div>`;
}

/**
 * Todas las fotos son solo la captura sobre blanco, sin textos ni logos: ML rechaza la portada con textos,
 * logos o fondo de color, y bajó como «no relacionadas» las fotos secundarias con títulos y el logo.
 * La portada tampoco acepta pantallas que mencionen Mercado Pago (Inicio, caja): «La portada tiene etiquetas o atributos».
 * `headline` y `sub` de cada foto quedan solo como nombre del archivo y referencia en publicaciones.md.
 */
function shotHtml(c) {
  let body;
  let top = 270;
  let extraCss = "";
  if (c.phones) {
    const w = 380;
    const gap = 80;
    const left0 = (1200 - (w * 2 + gap)) / 2;
    top = 70;
    body = c.phones
      .map((p, i) => phoneHtml(p, { width: w, left: left0 + i * (w + gap), follow: i ? 40 : 0, maxScreenH: 960 }))
      .join("");
  } else if (c.phone) {
    top = 250;
    extraCss = ".laptop { left: 62px; transform: none; }";
    body = laptopHtml(c.laptop, { width: 1000, follow: 0 }) + phoneHtml(c.phone, { width: 300, left: 862, follow: 60, maxScreenH: 600 });
  } else {
    body = laptopHtml(c.laptop, { width: 1080, follow: 0 });
  }
  return `<!DOCTYPE html><html lang="es-AR"><head><meta charset="utf-8" />
<style>${CSS}
body { background: #fff; }
${extraCss}
</style></head><body>
  <div class="top" style="top:${top}px"></div>
  ${body}
</body></html>`;
}

function slugify(s) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function picturesFor(l) {
  return [
    `${l.slug}/01-portada.jpg`,
    ...l.extras.map((x, i) => `${l.slug}/${String(i + 2).padStart(2, "0")}-${slugify(x.headline)}.jpg`),
  ];
}

async function renderImages() {
  const tmp = path.join(OUT, ".tmp");
  fs.mkdirSync(tmp, { recursive: true });
  const browser = await chromium.launch({ channel: "msedge" }).catch(() => chromium.launch());
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
    for (const l of LISTINGS) {
      if (onlySlug && l.slug !== onlySlug) continue;
      const dir = path.join(OUT, l.slug);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      const pics = picturesFor(l);
      const pages = [l.cover, ...l.extras].map(shotHtml);
      for (const [i, html] of pages.entries()) {
        const htmlPath = path.join(tmp, `${l.slug}-${i}.html`);
        fs.writeFileSync(htmlPath, html, "utf8");
        await page.goto(fileUrl(htmlPath), { waitUntil: "networkidle" });
        await page.evaluate(async () => {
          await document.fonts.ready;
          const end = document.querySelector(".top").getBoundingClientRect().bottom;
          for (const el of document.querySelectorAll("[data-follow]")) {
            el.style.top = `${Math.round(end + Number(el.dataset.follow))}px`;
          }
        });
        await page.screenshot({ path: path.join(OUT, pics[i]), type: "jpeg", quality: 90 });
        console.log("OK", pics[i]);
      }
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/* ---------------- textos ---------------- */

function toJson() {
  return {
    generated_for: "API de Mercado Libre (POST /items). category_id: completar con GET /sites/MLA/domain_discovery/search?q=<título>; los atributos sin id se mapean con GET /categories/<id>/attributes.",
    ml_fee: { percent: ML_FEE.percent, fixed_by_price: ML_FEE.fixed.map((t) => ({ up_to: t.upTo === Infinity ? null : t.upTo, fee: t.fee })), source: ML_FEE.source },
    items: LISTINGS.map((l) => ({
      slug: l.slug,
      rubro: l.rubro,
      title: l.title,
      category_hint: l.category_hint,
      category_id: null,
      price: l.price,
      net_price: l.net_price,
      ml_fee_estimated: l.price - mlNet(l.price),
      currency_id: "ARS",
      available_quantity: 50,
      buying_mode: "buy_it_now",
      condition: "new",
      listing_type_id: "gold_special",
      plan: l.plan,
      period: l.period,
      plan_note: l.plan_note ?? null,
      renewals_inside_walqo: l.alternatives,
      shipping: { mode: "not_specified", local_pick_up: false, free_shipping: false, note: "Producto digital: se entrega por la mensajería de Mercado Libre." },
      description: { plain_text: l.description },
      attributes: attributesFor(l),
      pictures: picturesFor(l).map((p) => ({ path: `marketing/mercadolibre/${p}` })),
      faq: l.faq.map(([q, a]) => ({ question: q, answer: a })),
    })),
  };
}

function toMarkdown() {
  const lines = [];
  lines.push("# Publicaciones de WalQo en Mercado Libre");
  lines.push("");
  lines.push("Una publicación por rubro, lista para copiar y pegar. Las imágenes están en la carpeta de cada rubro (01-portada.jpg es la principal). Los textos salen de `scripts/mercadolibre/listings.mjs`; si cambiás algo ahí, corré `node scripts/build-mercadolibre.mjs` y se regeneran este archivo, el JSON y las imágenes.");
  lines.push("");
  lines.push("## Resumen");
  lines.push("");
  lines.push("| Rubro | Título | Plan | Precio a publicar | Te queda |");
  lines.push("|---|---|---|---|---|");
  for (const l of LISTINGS) lines.push(`| ${l.rubro} | ${l.title} | ${l.plan} | ${formatPrice(l.price)} | ${formatPrice(mlNet(l.price))} |`);
  lines.push("");
  lines.push("## Cómo conviene publicar");
  lines.push("");
  if (ML_FIRST_MONTH_FREE.active) {
    lines.push(`- **Promo vigente: ${ML_FIRST_MONTH_FREE.name}.** En Completo y Pro el precio publicado es el mínimo con colchón en «Recibís» (neto objetivo ~${formatPrice(ML_FIRST_MONTH_FREE.netTarget)}; hoy ~${formatPrice(priceWithFee(ML_FIRST_MONTH_FREE.netTarget))}). El comprador recibe igual 30 días de licencia. La Permanente sigue a precio normal.`);
    lines.push("- **Aplicar en las publicaciones vivas:** `node scripts/mercadolibre/promo-primer-mes.mjs` (dry-run) o con `--apply`. Credenciales en `%LOCALAPPDATA%\\WalQo\\mercadolibre\\credentials.json`.");
  } else {
    lines.push("- **Lo que se vende en Mercado Libre es el primer mes**, con la instalación y la activación incluidas. Después el comercio renueva desde WalQo, sin pasar por Mercado Libre: por mes, por 3 meses con 10% menos o por año (12 meses al precio de 10). Quien quiere probar antes tiene los 7 días gratis.");
    lines.push("- **El precio ya trae la comisión adentro**, para que te quede lo mismo que el precio de lista. La Permanente sube más porque debajo de $33.000 Mercado Libre suma un costo fijo por unidad.");
  }
  lines.push("- **Tipo de publicación: Clásica** (`gold_special`). La Premium cobra más comisión a cambio de cuotas sin interés; para un software que se puede probar gratis, la Clásica alcanza.");
  lines.push(`- **Comisión usada:** ${(ML_FEE.percent * 100).toLocaleString("es-AR")}% de la Clásica en Computación > Software (MLA1728), más el costo fijo por unidad: ${ML_FEE.fixed.filter((t) => t.fee > 0).map((t) => `${formatPrice(t.fee)} hasta ${formatPrice(t.upTo)}`).join(", ")}; desde $33.000 no hay costo fijo. «Recibís» también resta ~${((ML_FEE.taxPercent ?? 0) * 100).toLocaleString("es-AR")}% (IIBB/retención). Fuente: ${ML_FEE.source}. Confirmá en la calculadora de costos de Mercado Libre antes de publicar.`);
  lines.push("- **Renovación:** en la publicación, las imágenes y las respuestas decí solo que «la renovación se hace desde el programa». Sin links, teléfonos ni invitaciones a comprar por fuera.");
  lines.push("- **Entrega:** producto digital, sin envío. En el formulario elegí que no tiene envío por Mercado Envíos (acordar la entrega) y entregá por la mensajería de la venta.");
  lines.push("- **Reglas de Mercado Libre:** sin teléfonos, mails, links ni redes en la publicación, las imágenes ni las respuestas. Antes de la compra no invites a seguir la charla por WhatsApp. Después de la compra, la mensajería de la venta sirve para mandar el instalador y la clave.");
  lines.push("- **Suscripciones en ML:** Mercado Libre marketplace no cobra el mes siguiente solo. La renovación es fuera de ML (desde WalQo). Suscripciones recurrentes existen en **Mercado Pago** (otro producto), no como publicación de software en ML.");
  lines.push("");
  lines.push("| Qué se publica | Neto buscado | Precio en Mercado Libre | Comisión | Costo fijo | Te queda |");
  lines.push("|---|---|---|---|---|---|");
  for (const [label, n] of [
    [
      ML_FIRST_MONTH_FREE.active ? "Completo, primer mes (promo gratis)" : "Completo, primer mes",
      ML_FIRST_MONTH_FREE.active ? ML_FIRST_MONTH_FREE.netTarget : PLANS.completo.monthly,
    ],
    [
      ML_FIRST_MONTH_FREE.active ? "Pro, primer mes (promo gratis)" : "Pro, primer mes",
      ML_FIRST_MONTH_FREE.active ? ML_FIRST_MONTH_FREE.netTarget : PLANS.pro.monthly,
    ],
    ["Permanente (pago único)", PLANS.permanente.once],
  ]) {
    const p = priceWithFee(n);
    lines.push(`| ${label} | ${formatPrice(n)} | ${formatPrice(p)} | ${formatPrice(Math.round(p * ML_FEE.percent))} | ${formatPrice(mlFixedFee(p))} | ${formatPrice(mlNet(p))} |`);
  }
  lines.push("");
  lines.push("Renovaciones desde WalQo (fuera de Mercado Libre, sin comisión): Completo $35.000 por mes, $94.500 por 3 meses, $350.000 por año · Pro $60.000 por mes, $162.000 por 3 meses, $600.000 por año.");
  lines.push("");

  for (const l of LISTINGS) {
    const pics = picturesFor(l);
    lines.push("---");
    lines.push("");
    lines.push(`## ${l.rubro}`);
    lines.push("");
    lines.push(`**Título** (${l.title.length}/60): \`${l.title}\``);
    lines.push("");
    lines.push(`**Categoría sugerida:** ${l.category_hint}`);
    lines.push("");
    lines.push(`**Tipo de entrega:** digital, licencia de software (sin envío físico).`);
    lines.push("");
    const listHint = l.list_monthly ?? l.net_price;
    const netoHint =
      l.promo && l.net_price === 0
        ? `promo ${l.promo}: te quedan ~${formatPrice(mlNet(l.price))} (solo cubre el cargo ML; el mes vale ${formatPrice(listHint)})`
        : `te quedan ${formatPrice(mlNet(l.price))} después de la comisión; precio de lista ${formatPrice(l.net_price)}`;
    lines.push(`**Plan y precio:** ${l.plan}, ${l.period}: **${formatPrice(l.price)}** (${netoHint}).`);
    if (l.alternatives.length) {
      lines.push(`Renovaciones desde WalQo: ${l.alternatives.map((a) => `${a.period.replace(" (desde WalQo)", "")} ${formatPrice(a.price)}`).join(" · ")}.`);
    }
    if (l.plan_note) lines.push(`Nota: ${l.plan_note}`);
    lines.push("");
    lines.push("**Descripción** (copiar tal cual):");
    lines.push("");
    lines.push("```text");
    lines.push(l.description);
    lines.push("```");
    lines.push("");
    lines.push("**Ficha técnica sugerida:**");
    lines.push("");
    for (const a of attributesFor(l)) lines.push(`- ${a.name}: ${a.value_name}`);
    lines.push("");
    lines.push("**Preguntas frecuentes** (para responder rápido en Preguntas):");
    lines.push("");
    for (const [q, a] of l.faq) lines.push(`- **${q}** ${a}`);
    lines.push("");
    lines.push("**Imágenes** (en este orden):");
    lines.push("");
    for (const p of pics) lines.push(`- \`${p}\``);
    lines.push("");
  }
  lines.push("---");
  lines.push("");
  lines.push("## Para publicarlas solas por la API de Mercado Libre");
  lines.push("");
  lines.push("1. Crear una aplicación en developers.mercadolibre.com.ar con la cuenta vendedora (Mis aplicaciones > Crear). Ahí salen el **Client ID** (App ID) y el **Client Secret**.");
  lines.push("2. Cargar una **Redirect URI** con https (por ejemplo una página propia de walqo.pro) y pedir los permisos de publicar y de mensajes/preguntas.");
  lines.push("3. Autorizar la cuenta una vez con OAuth: se abre el link de autorización, se acepta y Mercado Libre devuelve un código que se cambia por un access token (dura 6 horas) y un refresh token para renovarlo solo.");
  lines.push("4. Con eso un script puede: buscar la categoría (`/sites/MLA/domain_discovery/search`), leer los atributos obligatorios (`/categories/<id>/attributes`), subir las imágenes (`/pictures/items/upload`), crear cada publicación (`POST /items`) y cargar la descripción (`POST /items/<id>/description`). `publicaciones.json` ya tiene título, precio, descripción, atributos y fotos para eso.");
  lines.push("5. Después también se puede automatizar: cambiar precios cuando cambie la lista, pausar o activar, avisar de cada venta (notificaciones), mandar el mensaje post-venta con el instalador y la clave, y sugerir respuestas a preguntas frecuentes.");
  lines.push("");
  return lines.join("\n");
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "publicaciones.json"), JSON.stringify(toJson(), null, 2) + "\n", "utf8");
fs.writeFileSync(path.join(OUT, "publicaciones.md"), toMarkdown() + "\n", "utf8");
console.log("OK publicaciones.md y publicaciones.json");
for (const l of LISTINGS) console.log(`${String(l.title.length).padStart(2)}  ${l.title}`);
if (!onlyText) await renderImages();
