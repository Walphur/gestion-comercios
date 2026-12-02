import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { EdgeTTS } from "node-edge-tts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public", "audio");
const workDir = path.join(outDir, "_voice_parts");
fs.mkdirSync(workDir, { recursive: true });

const voice = process.env.WALQO_VOICE || "es-AR-TomasNeural";
const tts = new EdgeTTS({ voice, lang: "es-AR", rate: "-8%" });

/** Bloques alineados a escenas + silencio posterior (segundos). */
const PARTS = [
  {
    text: "Cada negocio tiene su propio ritmo. Pero todos necesitan lo mismo: control, organización y herramientas que acompañen su crecimiento.",
    silenceAfter: 1.2,
  },
  {
    text: "Conocé WalQo. Un sistema de gestión diseñado para simplificar el trabajo diario y ayudarte a tener tu negocio bajo control.",
    silenceAfter: 1.4,
  },
  {
    text: "Vendé, controlá el stock, llevá tus clientes y cerrá la caja con números claros. Productos, reportes y permisos: la información del comercio, ordenada y a mano.",
    silenceAfter: 1.5,
  },
  {
    text: "Desde un kiosco hasta una verdulería, una ferretería, una tienda de ropa o un local de celulares. WalQo se adapta a tu rubro, con las pantallas y los campos que necesitás.",
    silenceAfter: 1.3,
  },
  {
    text: "Si tenés un restaurante, una rotisería o una pizzería, WalQo Web arma la operatoria: mesas, comandas, cocina, QR y cobro. Cada tipo de local se configura a su manera.",
    silenceAfter: 1.4,
  },
  {
    text: "WalQo Escritorio para la PC del local. WalQo Web en el navegador, con los datos en la nube. Dos modalidades distintas: elegí la que mejor acompaña tu día a día.",
    silenceAfter: 1.2,
  },
  {
    text: "Tu negocio tiene mucho por hacer. Dejá que WalQo te ayude a gestionarlo. WalQo. Tu negocio, bajo control. Conocé más en walqo.pro.",
    silenceAfter: 2.0,
  },
];

const ffmpeg =
  process.env.FFMPEG_PATH ||
  path.join(root, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
const bin = fs.existsSync(ffmpeg) ? ffmpeg : "ffmpeg";

function runFfmpeg(args) {
  const r = spawnSync(bin, args, { encoding: "utf8" });
  if (r.status !== 0) {
    throw new Error(r.stderr || r.stdout || "ffmpeg failed");
  }
}

console.log(`Generando locución por escenas con ${voice}…`);
const concatList = [];

for (let i = 0; i < PARTS.length; i++) {
  const part = PARTS[i];
  const mp3 = path.join(workDir, `part-${i}.mp3`);
  const wav = path.join(workDir, `part-${i}.wav`);
  const withSil = path.join(workDir, `part-${i}-pad.wav`);
  await tts.ttsPromise(part.text, mp3);
  runFfmpeg(["-y", "-i", mp3, "-acodec", "pcm_s16le", "-ar", "48000", "-ac", "1", wav]);
  runFfmpeg([
    "-y",
    "-i",
    wav,
    "-af",
    `apad=pad_dur=${part.silenceAfter}`,
    "-ar",
    "48000",
    "-ac",
    "1",
    withSil,
  ]);
  concatList.push(withSil);
  console.log(`  parte ${i + 1}/${PARTS.length}`);
}

const listFile = path.join(workDir, "concat.txt");
fs.writeFileSync(
  listFile,
  concatList.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"),
);

const outWav = path.join(outDir, "voice.wav");
runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", outWav]);

const probe = spawnSync(
  bin.replace(/ffmpeg(\.exe)?$/i, "ffprobe$1"),
  ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", outWav],
  { encoding: "utf8" },
);
const duration = Number.parseFloat((probe.stdout || "").trim());
fs.writeFileSync(
  path.join(outDir, "voice-meta.json"),
  JSON.stringify(
    {
      voice,
      rate: "-8%",
      duration,
      parts: PARTS.length,
      createdAt: new Date().toISOString(),
    },
    null,
    2,
  ),
);
console.log("WAV listo:", outWav, duration ? `(${duration.toFixed(1)} s)` : "");
