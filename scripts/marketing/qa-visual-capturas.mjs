#!/usr/bin/env node
/**
 * QA visual de capturas WalQo (web comercial + exports Facebook).
 * Evidencias en docs/marketing/qa-visual/ — no toca assets comerciales.
 *
 * Uso: node scripts/marketing/qa-visual-capturas.mjs
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "..");
const docsRoot = path.join(root, "docs");
const outDir = path.join(docsRoot, "marketing", "qa-visual");
const fbRoot = path.join(docsRoot, "marketing", "facebook");
const BG = { r: 0x0b, g: 0x12, b: 0x20 };

const VIEWPORTS = [
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "390x844", width: 390, height: 844 },
];

const PAGES = [
  { path: "/", id: "home", label: "Inicio walqo.pro" },
  { path: "/software-para-kioscos/", id: "kiosco", label: "Kiosco / almacén" },
  { path: "/software-para-restaurantes/", id: "gastro", label: "Gastronomía" },
  { path: "/software-para-tiendas-de-ropa/", id: "ropa", label: "Indumentaria" },
  { path: "/software-para-ferreterias/", id: "ferreteria", label: "Ferretería" },
  { path: "/software-para-comercios/", id: "general", label: "General / comercios" },
];

const SELECTORS = [
  ".laptop-screen img",
  ".app-frame > img",
  ".sticky-shot",
  ".panel img",
  ".shot-frame img",
  ".main-win img",
  ".rubro-shot img",
  ".shot-crop img",
  ".phone img",
];

function mime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return (
    {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".svg": "image/svg+xml",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".webp": "image/webp",
      ".woff2": "font/woff2",
      ".json": "application/json",
      ".mp4": "video/mp4",
      ".webm": "video/webm",
    }[ext] || "application/octet-stream"
  );
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        let urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
        if (urlPath.endsWith("/")) urlPath += "index.html";
        const filePath = path.normalize(path.join(docsRoot, urlPath.replace(/^\//, "")));
        if (!filePath.startsWith(docsRoot)) {
          res.writeHead(403).end("Forbidden");
          return;
        }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          res.writeHead(404).end("Not found");
          return;
        }
        res.writeHead(200, { "Content-Type": mime(filePath) });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500).end(String(err));
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseURL: `http://127.0.0.1:${port}` });
    });
    server.on("error", reject);
  });
}

function ffprobeSize(file) {
  const r = spawnSync(
    "ffprobe",
    ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file],
    { encoding: "utf8" },
  );
  if (r.status !== 0) return null;
  const [w, h] = r.stdout.trim().split(",").map(Number);
  return { w, h };
}

function sampleCorner(file) {
  // 1x1 PNG at (4,4) via ffmpeg rawrgb
  const tmp = path.join(outDir, "_pixel.raw");
  const r = spawnSync(
    "ffmpeg",
    ["-y", "-i", file, "-vf", "crop=1:1:4:4", "-f", "rawvideo", "-pix_fmt", "rgb24", tmp],
    { encoding: "utf8" },
  );
  if (r.status !== 0 || !fs.existsSync(tmp)) return null;
  const buf = fs.readFileSync(tmp);
  fs.unlinkSync(tmp);
  return { r: buf[0], g: buf[1], b: buf[2] };
}

function nearBg(c) {
  if (!c) return false;
  return Math.abs(c.r - BG.r) <= 8 && Math.abs(c.g - BG.g) <= 8 && Math.abs(c.b - BG.b) <= 8;
}

function listFbJpgs() {
  const out = [];
  for (const rubro of fs.readdirSync(fbRoot)) {
    const dir = path.join(fbRoot, rubro);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!/\.jpe?g$/i.test(name)) continue;
      out.push({ rubro, name, abs: path.join(dir, name) });
    }
  }
  return out;
}

function auditFacebookExports() {
  const results = [];
  for (const item of listFbJpgs()) {
    const size = ffprobeSize(item.abs);
    const square = item.name.includes("1080") && !item.name.includes("1200");
    const landscape = item.name.includes("1200x630");
    const expected = square ? { w: 1080, h: 1080 } : landscape ? { w: 1200, h: 630 } : null;
    const corner = sampleCorner(item.abs);
    const passSize = expected ? size?.w === expected.w && size?.h === expected.h : Boolean(size);
    const passPad = nearBg(corner) || !square; // landscape may fill height; square always pads top/bottom for 16:10
    // For landscape 16:10 into 1200x630 (~1.90), pad left/right — sample left edge
    let padOk = nearBg(corner);
    if (landscape && size) {
      const left = (() => {
        const tmp = path.join(outDir, "_pixel.raw");
        spawnSync(
          "ffmpeg",
          ["-y", "-i", item.abs, "-vf", "crop=1:1:2:315", "-f", "rawvideo", "-pix_fmt", "rgb24", tmp],
          { encoding: "utf8" },
        );
        if (!fs.existsSync(tmp)) return null;
        const buf = fs.readFileSync(tmp);
        fs.unlinkSync(tmp);
        return { r: buf[0], g: buf[1], b: buf[2] };
      })();
      padOk = nearBg(left) || nearBg(corner);
    }
    results.push({
      file: `${item.rubro}/${item.name}`,
      size,
      expected,
      passSize,
      corner,
      padOk,
      pass: passSize && (square ? padOk : true),
    });
  }
  return results;
}

async function auditPage(page, baseURL, pageInfo, viewport) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.goto(`${baseURL}${pageInfo.path}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(600);

  const overflowX = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      overflow: doc.scrollWidth > doc.clientWidth + 2,
    };
  });

  const styles = await page.evaluate((sels) => {
    const out = [];
    for (const sel of sels) {
      const els = [...document.querySelectorAll(sel)];
      for (const el of els.slice(0, 4)) {
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        out.push({
          sel,
          src: (el.currentSrc || el.src || "").split("/").slice(-2).join("/"),
          objectFit: cs.objectFit,
          objectPosition: cs.objectPosition,
          w: Math.round(rect.width),
          h: Math.round(rect.height),
          naturalW: el.naturalWidth || 0,
          naturalH: el.naturalHeight || 0,
        });
      }
    }
    return out;
  }, SELECTORS);

  const shotName = `${pageInfo.id}__${viewport.name}.png`;
  await page.screenshot({
    path: path.join(outDir, "viewports", shotName),
    fullPage: false,
  });

  // Scroll to first app-frame if present for a second evidence
  const hasFrame = await page.locator(".app-frame, .laptop-screen, .rubro-shot, figure img").first().count();
  let midShot = null;
  if (hasFrame) {
    await page.locator(".app-frame, .laptop-screen, .rubro-shot, figure img").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    midShot = `${pageInfo.id}__${viewport.name}__media.png`;
    await page.screenshot({ path: path.join(outDir, "viewports", midShot), fullPage: false });
  }

  return { overflowX, styles, shotName, midShot };
}

async function main() {
  fs.mkdirSync(path.join(outDir, "viewports"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "facebook"), { recursive: true });

  console.log("Auditando exports Facebook…");
  const fb = auditFacebookExports();
  const fbFail = fb.filter((x) => !x.pass);
  console.log(`FB: ${fb.length} JPG, fallan tamaño/pad: ${fbFail.length}`);

  // Copy a few FB samples into evidence (no overwrite of source)
  for (const sample of [
    "kiosco/caja-1080.jpg",
    "kiosco/inicio-1200x630.jpg",
    "restaurante/mesas-1080.jpg",
    "ropa/productos-1080.jpg",
    "ferreteria/reportes-1080.jpg",
  ]) {
    const src = path.join(fbRoot, ...sample.split("/"));
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(outDir, "facebook", sample.replace("/", "__")));
    }
  }

  const { server, baseURL } = await startStaticServer();
  console.log(`Servidor QA: ${baseURL}`);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const webResults = [];

  try {
    for (const pageInfo of PAGES) {
      for (const vp of VIEWPORTS) {
        process.stdout.write(`→ ${pageInfo.id} @ ${vp.name}… `);
        try {
          const r = await auditPage(page, baseURL, pageInfo, vp);
          webResults.push({ page: pageInfo, viewport: vp, ...r, error: null });
          console.log(r.overflowX.overflow ? "OVERFLOW" : "ok");
        } catch (err) {
          webResults.push({
            page: pageInfo,
            viewport: vp,
            error: String(err),
            overflowX: null,
            styles: [],
            shotName: null,
          });
          console.log("ERROR", err.message || err);
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  const reportPath = path.join(outDir, "raw-results.json");
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        baseURL,
        facebook: fb,
        web: webResults.map((r) => ({
          pageId: r.page.id,
          pagePath: r.page.path,
          viewport: r.viewport.name,
          error: r.error,
          overflow: r.overflowX?.overflow ?? null,
          shotName: r.shotName,
          midShot: r.midShot,
          styles: r.styles,
        })),
      },
      null,
      2,
    ),
  );
  console.log(`JSON: ${reportPath}`);
  console.log(`Evidencias: ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
