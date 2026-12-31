const SESSION_KEY = "walqo.newyear.fireworkSound";

let context: AudioContext | null = null;
let played = false;
let playing = false;
let gestureBound = false;
let onGesture: (() => void) | null = null;

function alreadyPlayed(): boolean {
  if (played) return true;
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markPlayed(): void {
  played = true;
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    /* private mode */
  }
  document.documentElement.dataset.newyearFireworkSound = "1";
}

function burst(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const duration = 0.36;

  const thump = ctx.createOscillator();
  const thumpGain = ctx.createGain();
  thump.type = "sine";
  thump.frequency.setValueAtTime(96, now);
  thump.frequency.exponentialRampToValueAtTime(36, now + 0.26);
  thumpGain.gain.setValueAtTime(0.0001, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.08, now + 0.014);
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  thump.connect(thumpGain).connect(ctx.destination);
  thump.start(now);
  thump.stop(now + duration);

  const samples = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i++) {
    const t = i / samples;
    data[i] = (Math.random() * 2 - 1) * (1 - t) * (1 - t);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1500, now);
  filter.frequency.exponentialRampToValueAtTime(160, now + duration);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.055, now + 0.01);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  noise.connect(filter).connect(noiseGain).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + duration);
}

function unbindGesture(): void {
  if (!onGesture) return;
  window.removeEventListener("pointerdown", onGesture);
  window.removeEventListener("keydown", onGesture);
  onGesture = null;
  gestureBound = false;
}

async function tryPlay(): Promise<void> {
  if (alreadyPlayed() || playing) {
    if (alreadyPlayed()) unbindGesture();
    return;
  }
  playing = true;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") {
      await context.resume();
    }
    if (context.state !== "running") {
      bindGesture();
      return;
    }
    burst(context);
    markPlayed();
    unbindGesture();
  } catch {
    bindGesture();
  } finally {
    playing = false;
  }
}

function bindGesture(): void {
  if (gestureBound || alreadyPlayed() || typeof window === "undefined") return;
  gestureBound = true;
  onGesture = () => {
    void tryPlay();
  };
  window.addEventListener("pointerdown", onGesture);
  window.addEventListener("keydown", onGesture);
}

/** Un estallido corto, una sola vez por sesión. Si el navegador pide un gesto, espera el primer clic o tecla. */
export function armNewYearFireworkSound(): () => void {
  if (typeof window === "undefined" || alreadyPlayed()) return () => {};
  void tryPlay();
  return () => unbindGesture();
}
