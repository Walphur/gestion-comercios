/**
 * Locuciones cortas con Edge neural (es-AR) + post de audio tipo spot.
 * No hay API de locutor humano en el entorno: esta es la mejor aproximación reproducible.
 * Preferí Elena (más natural en spots cortos); override: WALQO_VOICE=es-AR-TomasNeural
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { EdgeTTS } from "node-edge-tts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public", "audio", "shorts");
const workDir = path.join(outDir, "_work");
fs.mkdirSync(workDir, { recursive: true });

const voice = process.env.WALQO_VOICE || "es-AR-ElenaNeural";
const rate = process.env.WALQO_VOICE_RATE || "-4%";
const pitch = process.env.WALQO_VOICE_PITCH || "+0Hz";

const SPOTS = [
  {
    id: "control",
    text: "Tu negocio, bajo control. Con WalQo ordenás ventas, stock y caja en un solo lugar. Empezá en walqo punto pro.",
  },
  {
    id: "mostrador",
    text: "Cobrá sin frenar la fila. Escaneás, sumás y cerrás la venta. WalQo, para el mostrador de verdad.",
  },
  {
    id: "gastro",
    text: "Mesas, comandas y cobro, en WalQo Web. Para restaurante, rotisería o pizzería. Conocé más en walqo punto pro.",
  },
];

const ffmpeg =
  process.env.FFMPEG_PATH ||
  path.join(root, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
const bin = fs.existsSync(ffmpeg) ? ffmpeg : "ffmpeg";

function run(args) {
  const r = spawnSync(bin, args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout || "ffmpeg failed");
}

const tts = new EdgeTTS({ voice, lang: "es-AR", rate, pitch });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function ttsWithRetry(text, mp3, tries = 6) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      await tts.ttsPromise(text, mp3);
      return;
    } catch (err) {
      lastErr = err;
      const wait = 2500 * (i + 1);
      console.warn(`  TTS reintento ${i + 1}/${tries} en ${wait}ms… (${err.message || err})`);
      await sleep(wait);
    }
  }
  throw lastErr;
}

console.log(`Voz short spots: ${voice} rate=${rate} pitch=${pitch}`);

for (const spot of SPOTS) {
  const mp3 = path.join(workDir, `${spot.id}.mp3`);
  const raw = path.join(workDir, `${spot.id}-raw.wav`);
  const out = path.join(outDir, `${spot.id}.wav`);
  await sleep(1500);
  await ttsWithRetry(spot.text, mp3);
  run(["-y", "-i", mp3, "-acodec", "pcm_s16le", "-ar", "48000", "-ac", "1", raw]);
  // Post: limpia, comprime y normaliza a loudness de anuncio (~-14 LUFS)
  run([
    "-y",
    "-i",
    raw,
    "-af",
    [
      "highpass=f=70",
      "lowpass=f=14000",
      "acompressor=threshold=-20dB:ratio=2.8:attack=8:release=80:makeup=2",
      "loudnorm=I=-14:TP=-1.2:LRA=9",
      "apad=pad_dur=0.35",
    ].join(","),
    "-ar",
    "48000",
    "-ac",
    "1",
    out,
  ]);
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", out], {
    encoding: "utf8",
  });
  console.log(`  ${spot.id}: ${(Number(probe.stdout) || 0).toFixed(1)}s → ${out}`);
}

// Bed corto 15s
const musicOut = path.join(root, "public", "audio", "music-short.wav");
run([
  "-y",
  "-f",
  "lavfi",
  "-i",
  "sine=frequency=98:sample_rate=48000:duration=15",
  "-f",
  "lavfi",
  "-i",
  "sine=frequency=146.83:sample_rate=48000:duration=15",
  "-f",
  "lavfi",
  "-i",
  "sine=frequency=196:sample_rate=48000:duration=15",
  "-filter_complex",
  "[0]volume=0.12[a];[1]volume=0.08[b];[2]volume=0.06[c];[a][b][c]amix=inputs=3:duration=longest,lowpass=f=500,afade=t=in:st=0:d=0.6,afade=t=out:st=13.5:d=1.4",
  "-ac",
  "2",
  musicOut,
]);
console.log("music-short:", musicOut);

fs.writeFileSync(
  path.join(outDir, "meta.json"),
  JSON.stringify(
    {
      voice,
      rate,
      pitch,
      note: "Neural Edge TTS + loudnorm. Para locución humana: reemplazar public/audio/shorts/<id>.wav",
      createdAt: new Date().toISOString(),
      spots: SPOTS.map((s) => s.id),
    },
    null,
    2,
  ),
);
