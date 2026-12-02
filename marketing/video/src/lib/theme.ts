export const COLORS = {
  nightDeep: "#0b1422",
  night: "#101b2b",
  night2: "#16243a",
  night3: "#1f3150",
  blue: "#2563eb",
  blueBright: "#3b82f6",
  blueElectric: "#1d4ed8",
  violet: "#8b5cf6",
  teal: "#14b8a6",
  white: "#ffffff",
  onDark: "#e9eef6",
  onDarkMuted: "#a7b3c6",
} as const;

export const FPS = 30;
/** Duración total objetivo ~105 s */
export const TOTAL_SECONDS = 105;
export const TOTAL_FRAMES = TOTAL_SECONDS * FPS;

export const SCENE = {
  problem: { from: 0, seconds: 10 },
  present: { from: 10, seconds: 12 },
  general: { from: 22, seconds: 20 },
  rubros: { from: 42, seconds: 23 },
  gastro: { from: 65, seconds: 23 },
  tech: { from: 88, seconds: 15 },
  close: { from: 103, seconds: 17 },
} as const;

export function sceneRange(key: keyof typeof SCENE) {
  const s = SCENE[key];
  return {
    from: s.from * FPS,
    durationInFrames: s.seconds * FPS,
  };
}
