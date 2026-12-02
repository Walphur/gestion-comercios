/**
 * Estima cues de subtítulos repartiendo cada bloque de voz en el timeline de escenas.
 * No es forced alignment; sirve como base editable.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCENE_STARTS = [0, 10, 22, 42, 65, 88, 103];
const LINES = [
  ["Cada negocio tiene su propio ritmo.", "Todos necesitan control, organización y crecimiento."],
  ["Conocé WalQo.", "Gestión para simplificar el día a día."],
  ["Vendé, controlá stock y llevá tus clientes.", "Cerrá la caja con números claros.", "La información del comercio, ordenada y a mano."],
  ["De un kiosco a una verdulería o ferretería.", "Ropa, celulares, peluquería o taller.", "WalQo se adapta a tu rubro."],
  ["Restaurante, rotisería o pizzería.", "Mesas, comandas, cocina, QR y cobro.", "Cada local se configura a su manera."],
  ["Escritorio para la PC del local.", "WalQo Web en el navegador, con datos en la nube."],
  ["Tu negocio tiene mucho por hacer.", "WalQo. Tu negocio, bajo control.", "Conocé más en walqo.pro"],
];

const SCENE_ENDS = [...SCENE_STARTS.slice(1), 120];
const cues = [];
for (let i = 0; i < LINES.length; i++) {
  const start = SCENE_STARTS[i];
  const end = SCENE_ENDS[i];
  const span = end - start;
  const parts = LINES[i];
  const slice = span / parts.length;
  parts.forEach((text, j) => {
    const s = start + j * slice + 0.3;
    const e = Math.min(end - 0.2, start + (j + 1) * slice);
    cues.push({ start: Number(s.toFixed(2)), end: Number(e.toFixed(2)), text });
  });
}

const outTs = path.join(__dirname, "..", "src", "components", "subtitleCues.json");
fs.writeFileSync(outTs, JSON.stringify(cues, null, 2));
console.log("Wrote", outTs, cues.length, "cues");
