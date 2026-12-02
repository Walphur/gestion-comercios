/**
 * Promo «Primer mes gratis» en las publicaciones vivas de Mercado Libre.
 * Baja el precio de Completo/Pro al mínimo con colchón en «Recibís» (ver ML_FIRST_MONTH_FREE)
 * y actualiza la descripción desde publicaciones.json. Si la ficha está paused, intenta activarla.
 *
 *   node scripts/mercadolibre/promo-primer-mes.mjs              dry-run
 *   node scripts/mercadolibre/promo-primer-mes.mjs --apply      aplica precio + descripción
 *   node scripts/mercadolibre/promo-primer-mes.mjs --price-only --apply
 *   node scripts/mercadolibre/promo-primer-mes.mjs --desc-only --apply
 *   node scripts/mercadolibre/promo-primer-mes.mjs kiosco-almacen --apply
 *
 * Antes: node scripts/build-mercadolibre.mjs --solo-textos
 * Credenciales: %LOCALAPPDATA%\WalQo\mercadolibre\credentials.json
 * Permanente no se toca.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { LISTINGS, ML_FIRST_MONTH_FREE, PLANS, formatPrice, mlNet } from "./listings.mjs";
import { api, getToken, readJson } from "./auth.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const PUBLISHED_PATH = path.join(ROOT, "marketing", "mercadolibre", "publicadas.json");
const CATALOG_PATH = path.join(ROOT, "marketing", "mercadolibre", "publicaciones.json");

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const priceOnly = args.includes("--price-only");
const descOnly = args.includes("--desc-only");
const only = args.filter((a) => !a.startsWith("--"));

if (!ML_FIRST_MONTH_FREE.active) {
  console.error("ML_FIRST_MONTH_FREE.active está en false en listings.mjs. Activá la promo antes.");
  process.exit(1);
}

const { items } = await readJson(CATALOG_PATH);
const published = await readJson(PUBLISHED_PATH, {});
const token = await getToken();

const skipPlans = new Set([PLANS.permanente.name]);
const todo = items.filter((i) => {
  if (skipPlans.has(i.plan)) return false;
  if (only.length && !only.includes(i.slug)) return false;
  const p = published[i.slug];
  return p && !String(i.slug).endsWith("-replaced") && p.status !== "deleted";
});

console.log(
  `Promo ${ML_FIRST_MONTH_FREE.name}: precio objetivo ${formatPrice(todo[0]?.price ?? 0)} (neto ~${formatPrice(mlNet(todo[0]?.price ?? 0))}). ${apply ? "APLICANDO" : "dry-run"}`,
);

let failed = 0;
for (const item of todo) {
  const pub = published[item.slug];
  const listing = LISTINGS.find((l) => l.slug === item.slug);
  const wantPrice = listing?.price ?? item.price;
  const wantDesc = item.description?.plain_text ?? listing?.description;
  if (!wantDesc) {
    console.log(`${item.slug.padEnd(32)} sin descripción en catálogo`);
    failed++;
    continue;
  }

  const live = await api(token, "GET", `/items/${pub.id}?attributes=price,status,sub_status,tags,title`);
  if (!live.ok) {
    console.log(`${item.slug.padEnd(32)} GET ${live.status}`);
    failed++;
    continue;
  }
  const curPrice = live.data?.price;
  const curStatus = live.data?.status;
  const tags = live.data?.tags ?? [];
  const bits = [
    `live ${formatPrice(curPrice)} → ${formatPrice(wantPrice)}`,
    `status ${curStatus}`,
  ];
  if (tags.includes("moderation_penalty")) bits.push("tag:moderation_penalty");

  if (!apply) {
    console.log(`${item.slug.padEnd(32)} ${bits.join(" · ")} · se actualizaría`);
    continue;
  }

  const patch = {};
  if (!descOnly && curPrice !== wantPrice) patch.price = wantPrice;
  if (curStatus === "paused") patch.status = "active";

  if (Object.keys(patch).length) {
    const r = await api(token, "PUT", `/items/${pub.id}`, patch);
    if (!r.ok) {
      const msg = r.data?.message ?? r.data?.cause?.[0]?.message ?? "";
      console.log(`${item.slug.padEnd(32)} PATCH ERROR ${r.status} ${msg}`);
      if (r.data?.cause) console.log(`  cause ${JSON.stringify(r.data.cause).slice(0, 400)}`);
      failed++;
      continue;
    }
    if (patch.price != null) {
      bits.push("precio OK");
      published[item.slug] = { ...pub, price: wantPrice, status: r.data?.status ?? published[item.slug]?.status };
    } else {
      bits.push("precio igual");
    }
    if (patch.status === "active") {
      bits.push(r.data?.status === "active" ? "reactivada OK" : `status ahora ${r.data?.status}`);
      published[item.slug] = { ...published[item.slug], ...pub, status: r.data?.status ?? "active" };
    }
  } else if (!descOnly) {
    bits.push("precio igual");
  }

  if (!priceOnly) {
    const d = await api(token, "PUT", `/items/${pub.id}/description`, { plain_text: wantDesc });
    if (!d.ok) {
      console.log(`${item.slug.padEnd(32)} desc ERROR ${d.status} ${d.data?.message ?? ""}`);
      failed++;
      continue;
    }
    bits.push("desc OK");
  }

  const after = await api(token, "GET", `/items/${pub.id}?attributes=price,status,tags`);
  if (after.ok) {
    published[item.slug] = {
      ...published[item.slug],
      price: after.data.price,
      status: after.data.status,
    };
    if ((after.data.tags ?? []).includes("moderation_penalty")) {
      bits.push("sigue moderation_penalty (revisar a mano si el panel la muestra inactiva)");
    }
  }

  console.log(`${item.slug.padEnd(32)} ${bits.join(" · ")}`);
}

if (apply) {
  await writeFile(PUBLISHED_PATH, JSON.stringify(published, null, 2) + "\n", "utf8");
}

if (failed) process.exitCode = 1;
else if (!apply) console.log("\nSin --apply no se cambió nada. Regenerá textos con: node scripts/build-mercadolibre.mjs --solo-textos");
