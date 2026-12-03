/**
 * Locuciones cortas para spots de 15s.
 * Prioridad: OpenAI TTS (OPENAI_API_KEY) → fallback Edge Elena.
 * Nunca commitear la API key: usá marketing/video/.env (gitignored).
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public", "audio", "shorts");
const workDir = path.join(outDir, "_work");
fs.mkdirSync(workDir, { recursive: true });

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(path.join(root, ".env"));
loadEnvFile(path.join(root, ".env.local"));

const SPOTS = [
  {
    id: "control",
    text: "Tu negocio, bajo control. Con WalQo ordenás ventas, stock y caja en un solo lugar. Empezá en walqo.pro.",
  },
  {
    id: "mostrador",
    text: "Cobrá sin frenar la fila. Escaneás, sumás y cerrás la venta. WalQo, para el mostrador de verdad.",
  },
  {
    id: "gastro",
    text: "Mesas, comandas y cobro, en WalQo Web. Para restaurante, rotisería o pizzería. Conocé más en walqo.pro.",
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

function postProcess(rawWav, outWav) {
  run([
    "-y",
    "-i",
    rawWav,
    "-af",
    [
      "highpass=f=70",
      "lowpass=f=14000",
      "acompressor=threshold=-20dB:ratio=2.6:attack=8:release=80:makeup=1.5",
      "loudnorm=I=-14:TP=-1.2:LRA=9",
      "apad=pad_dur=0.35",
    ].join(","),
    "-ar",
    "48000",
    "-ac",
    "1",
    outWav,
  ]);
}

async function openaiTts(text, mp3Path) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("Falta OPENAI_API_KEY");

  const model = process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts";
  const voice = process.env.OPENAI_TTS_VOICE || "coral";
  const instructions =
    process.env.OPENAI_TTS_INSTRUCTIONS ||
    "Habla en español argentino rioplatense, neutro y profesional. Tono de spot comercial corto: claro, confiado, natural, sin exagerar ni sonar a locutor de televisión. Ritmo ágil pero comprensible. Pronunciá WalQo como «ual-co» y walqo.pro como «ualco punto pro».";

  const body = {
    model,
    voice,
    input: text,
    response_format: "mp3",
  };
  // gpt-4o-mini-tts / gpt-4o-audio soportan instructions
  if (model.includes("gpt-4o") || model.includes("mini-tts")) {
    body.instructions = instructions;
  }

  let res;
  try {
    res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    if (String(err?.cause?.code || err?.message || "").includes("CERT")) {
      throw new Error(
        "TLS falló al llamar OpenAI (proxy/antivirus). Probá: $env:NODE_TLS_REJECT_UNAUTHORIZED='0'; npm run voice:shorts",
      );
    }
    throw err;
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI TTS ${res.status}: ${errText.slice(0, 400)}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(mp3Path, buf);
  return { model, voice };
}

async function edgeTts(text, mp3Path) {
  const { EdgeTTS } = await import("node-edge-tts");
  const voice = process.env.WALQO_VOICE || "es-AR-ElenaNeural";
  const tts = new EdgeTTS({
    voice,
    lang: "es-AR",
    rate: process.env.WALQO_VOICE_RATE || "-4%",
    pitch: process.env.WALQO_VOICE_PITCH || "+0Hz",
  });
  await tts.ttsPromise(text, mp3Path);
  return { model: "edge-tts", voice };
}

function ensureMusicShort() {
  const musicOut = path.join(root, "public", "audio", "music-short.wav");
  if (fs.existsSync(musicOut) && fs.statSync(musicOut).size > 1000) return;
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
}

const useOpenAI = Boolean(process.env.OPENAI_API_KEY);
console.log(useOpenAI ? "TTS: OpenAI" : "TTS: Edge (fallback)");

const used = [];
for (const spot of SPOTS) {
  const mp3 = path.join(workDir, `${spot.id}.mp3`);
  const raw = path.join(workDir, `${spot.id}-raw.wav`);
  const out = path.join(outDir, `${spot.id}.wav`);
  const meta = useOpenAI ? await openaiTts(spot.text, mp3) : await edgeTts(spot.text, mp3);
  run(["-y", "-i", mp3, "-acodec", "pcm_s16le", "-ar", "48000", "-ac", "1", raw]);
  postProcess(raw, out);
  const probe = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", out],
    { encoding: "utf8" },
  );
  const duration = Number(probe.stdout) || 0;
  console.log(`  ${spot.id}: ${duration.toFixed(1)}s (${meta.model}/${meta.voice})`);
  used.push({ id: spot.id, duration, ...meta });
}

ensureMusicShort();

fs.writeFileSync(
  path.join(outDir, "meta.json"),
  JSON.stringify(
    {
      provider: useOpenAI ? "openai" : "edge",
      createdAt: new Date().toISOString(),
      spots: used,
      note: "WAV en public/audio/shorts/. Key solo en .env local (gitignored).",
    },
    null,
    2,
  ),
);
console.log("Listo.");
