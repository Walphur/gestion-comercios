/**
 * Bed instrumental simple (sine pads) con licencia propia del script.
 * No usa temas de terceros.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public", "audio");
const out = path.join(outDir, "music.wav");
fs.mkdirSync(outDir, { recursive: true });

const ffmpeg =
  process.env.FFMPEG_PATH ||
  path.join(root, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");

const duration = 105;
// Pad suave: dos tonos graves + filtro lowpass
const filter = [
  `sine=frequency=110:duration=${duration}`,
  `sine=frequency=164.81:duration=${duration}`,
  `sine=frequency=220:duration=${duration}`,
]
  .map((s, i) => `[${i}]`)
  .join("");

const args = [
  "-y",
  "-f",
  "lavfi",
  "-i",
  `sine=frequency=110:sample_rate=48000:duration=${duration}`,
  "-f",
  "lavfi",
  "-i",
  `sine=frequency=164.81:sample_rate=48000:duration=${duration}`,
  "-f",
  "lavfi",
  "-i",
  `sine=frequency=196:sample_rate=48000:duration=${duration}`,
  "-filter_complex",
  "[0]volume=0.15[a];[1]volume=0.1[b];[2]volume=0.08[c];[a][b][c]amix=inputs=3:duration=longest,lowpass=f=600,volume=0.7,afade=t=in:st=0:d=2,afade=t=out:st=100:d=5",
  "-ac",
  "2",
  out,
];

const bin = fs.existsSync(ffmpeg) ? ffmpeg : "ffmpeg";
const r = spawnSync(bin, args, { encoding: "utf8" });
if (r.status !== 0) {
  console.error(r.stderr || r.stdout);
  process.exit(1);
}
console.log("Música generada:", out);
