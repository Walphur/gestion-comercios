import { staticFile } from "remotion";

export const images = {
  mark: staticFile("images/walqo-mark.png"),
  wordmark: staticFile("images/walqo-wordmark-light.png"),
  lockup: staticFile("images/walqo-lockup-light.png"),
  tagline: staticFile("images/walqo-wordmark-tagline-light.png"),
};

export const shots = {
  inicio: staticFile("screenshots/inicio.jpg"),
  pos: staticFile("screenshots/pos-cobrar.jpg"),
  caja: staticFile("screenshots/caja.jpg"),
  stock: staticFile("screenshots/stock.jpg"),
  fiado: staticFile("screenshots/fiado.jpg"),
  granel: staticFile("screenshots/granel.jpg"),
  productos: staticFile("screenshots/productos.jpg"),
  reportes: staticFile("screenshots/reportes.jpg"),
  gastroMesas: staticFile("screenshots/gastro-mesas.jpg"),
  gastroCuenta: staticFile("screenshots/gastro-cuenta.jpg"),
  gastroInicio: staticFile("screenshots/gastro-inicio.jpg"),
  gastroCaja: staticFile("screenshots/gastro-caja.jpg"),
  mozoMesas: staticFile("screenshots/mozo-mesas.jpg"),
  mozoComanda: staticFile("screenshots/mozo-comanda.jpg"),
  cartaQr: staticFile("screenshots/carta-qr.jpg"),
  cartaPedido: staticFile("screenshots/carta-pedido.jpg"),
  ropaPos: staticFile("screenshots/ropa-pos.jpg"),
  ropaStock: staticFile("screenshots/ropa-stock.jpg"),
  ferreteria: staticFile("screenshots/ferreteria-stock.jpg"),
  peluqueria: staticFile("screenshots/peluqueria-agenda.jpg"),
  taller: staticFile("screenshots/taller-ordenes.jpg"),
  celulares: staticFile("screenshots/celulares-imei.jpg"),
  gym: staticFile("screenshots/gym-recepcion.jpg"),
  clinica: staticFile("screenshots/clinica-agenda.jpg"),
  webMovil: staticFile("screenshots/web-movil.jpg"),
};

export const audio = {
  voice: staticFile("audio/voice.wav"),
  music: staticFile("audio/music.wav"),
};

/** Rubros confirmados en auditoría con captura real. */
export const RUBRO_BEATS: Array<{
  name: string;
  need: string;
  answer: string;
  shot: string;
}> = [
  {
    name: "Kiosco / Almacén",
    need: "Cobrar rápido y anotar el fiado",
    answer: "POS + código de barras + cuenta corriente",
    shot: shots.pos,
  },
  {
    name: "Verdulería",
    need: "Vender por kilo o por importe",
    answer: "Venta a granel y PLU",
    shot: shots.granel,
  },
  {
    name: "Ferretería",
    need: "Stock por unidad, metro o kilo",
    answer: "Productos y control de stock",
    shot: shots.ferreteria,
  },
  {
    name: "Indumentaria",
    need: "Talles y colores con stock propio",
    answer: "Variantes en el punto de venta",
    shot: shots.ropaPos,
  },
  {
    name: "Celulares",
    need: "Cada equipo trazable",
    answer: "IMEI, garantía y precios en dólares",
    shot: shots.celulares,
  },
  {
    name: "Peluquería",
    need: "Agenda y comisiones",
    answer: "Turnos por profesional",
    shot: shots.peluqueria,
  },
  {
    name: "Taller",
    need: "Órdenes por patente",
    answer: "Presupuestos y órdenes de trabajo",
    shot: shots.taller,
  },
  {
    name: "Gimnasio",
    need: "Ingreso y membresías",
    answer: "Recepción y check-in en WalQo Web",
    shot: shots.gym,
  },
];
