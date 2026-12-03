import { shots } from "./assets";
import { SHORT_FRAMES, SHORT_SECONDS, type ShortSpotId } from "./shorts";

export { SHORT_FRAMES, SHORT_SECONDS, type ShortSpotId };

export type ShotMotion = "hold" | "softZoom" | "drift";

export interface ShortShotV2 {
  src: string;
  motion: ShotMotion;
  /** object-position CSS */
  focus: string;
  /** Vertical: cover para modales; contain para pantallas completas. */
  fit?: "contain" | "cover";
}

export interface ShortSpotV2 {
  id: ShortSpotId;
  cta: string;
  tagline: string;
  beats: Array<{ at: number; end: number; text: string; sub?: string }>;
  /** Tres tomas con motion distinto (no repetir el mismo seguido). */
  shots: [ShortShotV2, ShortShotV2, ShortShotV2];
}

/** Contenido hasta el cierre (~13.2 s). Cierre 13.2–15.0 = 1.8 s. */
export const V2_CONTENT_END = 13.2;
export const V2_CLOSE_START = 13.2;

export const SHORT_SPOTS_V2: Record<ShortSpotId, ShortSpotV2> = {
  control: {
    id: "control",
    cta: "walqo.pro",
    tagline: "Tu negocio, bajo control.",
    beats: [
      { at: 0.15, end: 4.0, text: "Tu negocio,", sub: "bajo control." },
      { at: 4.05, end: 8.3, text: "Ventas, stock y caja,", sub: "ordenados." },
      { at: 8.35, end: 13.0, text: "Todo el comercio,", sub: "en un solo lugar." },
    ],
    shots: [
      { src: shots.inicio, motion: "hold", focus: "top center", fit: "contain" },
      { src: shots.stock, motion: "softZoom", focus: "top center", fit: "contain" },
      { src: shots.caja, motion: "drift", focus: "center top", fit: "contain" },
    ],
  },
  mostrador: {
    id: "mostrador",
    cta: "walqo.pro",
    tagline: "Tu negocio, bajo control.",
    beats: [
      { at: 0.15, end: 4.0, text: "¿Cola en el mostrador?", sub: "Cobrás más rápido." },
      { at: 4.05, end: 8.3, text: "Código, precio y vuelto,", sub: "en la misma pantalla." },
      { at: 8.35, end: 13.0, text: "Vendé, cobrá", sub: "y seguí atendiendo." },
    ],
    shots: [
      { src: shots.pos, motion: "softZoom", focus: "center center", fit: "contain" },
      { src: shots.granel, motion: "hold", focus: "center center", fit: "cover" },
      { src: shots.pos, motion: "drift", focus: "right top", fit: "contain" },
    ],
  },
  gastro: {
    id: "gastro",
    cta: "walqo.pro/web",
    tagline: "Tu negocio, bajo control.",
    beats: [
      { at: 0.15, end: 4.0, text: "Gastronomía", sub: "en WalQo Web." },
      { at: 4.05, end: 8.3, text: "Mesas y comandas,", sub: "mozo al toque." },
      { at: 8.35, end: 13.0, text: "Cobro de mesa,", sub: "sin perder el ritmo." },
    ],
    shots: [
      { src: shots.gastroMesas, motion: "hold", focus: "top center", fit: "contain" },
      { src: shots.mozoComanda, motion: "drift", focus: "top center", fit: "cover" },
      { src: shots.gastroCuenta, motion: "softZoom", focus: "top center", fit: "contain" },
    ],
  },
};

export const SHORT_SPOT_V2_LIST = Object.values(SHORT_SPOTS_V2);

/** Inicio de cada toma (s) — ritmo más vivo que V1. */
export const V2_SHOT_STARTS = [0, 4.15, 8.4] as const;
