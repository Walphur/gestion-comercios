import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const uris = JSON.parse(
  fs.readFileSync(path.join(root, "src/assets/workshop/croquis/croquis-data-uris.json"), "utf8"),
);
const views = ["front", "rear", "top", "left", "right"];
let body =
  "/** Auto-generado desde src/assets/workshop/croquis/view-*.jpg (asset del usuario). No inventar dibujos. */\n";
body += 'export type TallerCroquisView = "front" | "rear" | "top" | "left" | "right";\n\n';
body += "export const TALLER_CROQUIS_DATA_URI: Record<TallerCroquisView, string> = {\n";
for (const v of views) {
  body += `  ${v}: ${JSON.stringify(uris[v])},\n`;
}
body += "};\n";
const out = path.join(root, "workers/catalogo-movil/src/tallerCroquisData.ts");
fs.writeFileSync(out, body);
console.log("wrote", out, Math.round(body.length / 1024) + "KB");
