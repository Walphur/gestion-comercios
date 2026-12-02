import { shots } from "./assets";

export const SHORT_SECONDS = 15;
export const SHORT_FRAMES = SHORT_SECONDS * 30;

export type ShortSpotId = "control" | "mostrador" | "gastro";

export interface ShortSpot {
  id: ShortSpotId;
  title: string;
  /** Locución corta (~8–11 s hablados). */
  voice: string;
  /** Textos en pantalla (máx. 3 beats). */
  beats: Array<{ at: number; text: string; sub?: string }>;
  shots: string[];
  cta: string;
}

/** Spots comerciales cortos — claims alineados a la auditoría. */
export const SHORT_SPOTS: Record<ShortSpotId, ShortSpot> = {
  control: {
    id: "control",
    title: "Tu negocio, bajo control",
    voice:
      "Tu negocio, bajo control. Con WalQo ordenás ventas, stock y caja en un solo lugar. Empezá en walqo.pro.",
    beats: [
      { at: 0.2, text: "Tu negocio,", sub: "bajo control." },
      { at: 5.2, text: "Ventas, stock y caja,", sub: "ordenados." },
      { at: 10.5, text: "walqo.pro", sub: "Probá WalQo" },
    ],
    shots: [shots.inicio, shots.pos, shots.caja],
    cta: "walqo.pro",
  },
  mostrador: {
    id: "mostrador",
    title: "Cobrá sin frenar la fila",
    voice:
      "Cobrá sin frenar la fila. Escaneás, sumás y cerrás la venta. WalQo, para el mostrador de verdad.",
    beats: [
      { at: 0.2, text: "Cola en el mostrador?", sub: "Cobrás más rápido." },
      { at: 5.0, text: "Código, precio y vuelto,", sub: "en la misma pantalla." },
      { at: 10.2, text: "WalQo", sub: "Tu negocio, bajo control." },
    ],
    shots: [shots.pos, shots.granel, shots.fiado],
    cta: "walqo.pro",
  },
  gastro: {
    id: "gastro",
    title: "Salón y cocina, en WalQo Web",
    voice:
      "Mesas, comandas y cobro, en WalQo Web. Para restaurante, rotisería o pizzería. Conocé más en walqo.pro.",
    beats: [
      { at: 0.2, text: "Gastronomía", sub: "en WalQo Web." },
      { at: 5.0, text: "Mesas, mozos y QR,", sub: "comanda a cocina." },
      { at: 10.0, text: "walqo.pro/web", sub: "Tu salón, bajo control." },
    ],
    shots: [shots.gastroMesas, shots.mozoMesas, shots.gastroCuenta],
    cta: "walqo.pro/web",
  },
};

export const SHORT_SPOT_LIST = Object.values(SHORT_SPOTS);
