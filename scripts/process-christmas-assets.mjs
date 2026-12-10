#!/usr/bin/env node
/**
 * One-off asset prep for WalQo Christmas 2026 (not part of runtime build).
 * Uses the 4 standalone high-res PNGs provided by Juan.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const assetsRoot = path.join(
  process.env.GROK_PROJECT_ASSETS ??
    path.join(
      process.env.USERPROFILE || "",
      ".grok",
      "agent-host-daemon",
      "projects",
      "f-Juan-Archivos-Apps-de-gestion-Kiosco-y-comercios",
      "assets",
    ),
);
const outDir = path.join(root, "src", "christmas", "assets");

const SOURCES = [
  {
    out: "walqo-logo-christmas.png",
    src: "Logo_Q_con_gorro_de_Santa-6824470a-3f79-4e24-a41a-d5171cd7216c.png",
    maxWidth: 256,
  },
  {
    out: "tree-gifts.png",
    src: "_rbol_navide_o_iluminado_con_regalos-4e5897ba-308c-4a27-9ef8-7735abf9adbc.png",
    maxWidth: 360,
  },
  {
    out: "corner-gifts.png",
    src: "Regalos_navide_os_entre_ramas_de_pino-d0406c0d-a2ab-4c12-99b8-cade9ba6ec3d.png",
    maxWidth: 480,
  },
  {
    out: "corner-top-right.png",
    src: "Esquina_navide_a_con_lazo_y_adornos-4e225562-1edb-451a-bb1a-cc2c02871e58.png",
    maxWidth: 480,
  },
];

function isBlackBg(r, g, b, fuzz = 28) {
  return r <= fuzz && g <= fuzz && b <= fuzz;
}

async function processStandalonePng(inputPath, outputPath, maxWidth) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  // Check if corners are already transparent
  const cornerAlpha = [
    data[3],
    data[((width - 1) * channels) + 3],
    data[((height - 1) * width * channels) + 3],
    data[(((height - 1) * width + (width - 1)) * channels) + 3],
  ];
  const alreadyTransparent = cornerAlpha.some((a) => a < 16);

  let pipeline;
  if (alreadyTransparent) {
    pipeline = sharp(inputPath).ensureAlpha();
  } else {
    // Flood-fill pure black background from edges
    const alpha = new Uint8Array(width * height);
    alpha.fill(255);
    const visited = new Uint8Array(width * height);
    const queue = [];

    const pushIfBg = (x, y) => {
      const p = y * width + x;
      if (visited[p]) return;
      const i = p * channels;
      if (!isBlackBg(data[i], data[i + 1], data[i + 2])) return;
      visited[p] = 1;
      queue.push(p);
    };

    for (let x = 0; x < width; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      pushIfBg(0, y);
      pushIfBg(width - 1, y);
    }

    while (queue.length) {
      const p = queue.pop();
      alpha[p] = 0;
      const x = p % width;
      const y = (p - x) / width;
      if (x > 0) pushIfBg(x - 1, y);
      if (x < width - 1) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y < height - 1) pushIfBg(x, y + 1);
    }

    const out = Buffer.from(data);
    for (let p = 0; p < width * height; p++) {
      out[p * channels + 3] = alpha[p];
    }
    pipeline = sharp(out, { raw: { width, height, channels } });
  }

  await pipeline
    .trim({ threshold: 1 })
    .resize({ width: maxWidth, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(outputPath);

  const outMeta = await sharp(outputPath).metadata();
  console.log(
    `✓ ${path.basename(outputPath)} (${outMeta.width}x${outMeta.height}, ${alreadyTransparent ? "native alpha" : "keyed black"})`,
  );
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  for (const item of SOURCES) {
    const inputPath = path.join(assetsRoot, item.src);
    if (!fs.existsSync(inputPath)) {
      throw new Error(`Asset not found: ${inputPath}`);
    }
    await processStandalonePng(inputPath, path.join(outDir, item.out), item.maxWidth);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
