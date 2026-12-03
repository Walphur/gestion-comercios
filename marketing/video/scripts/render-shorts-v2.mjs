import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "renders", "v2");
fs.mkdirSync(outDir, { recursive: true });

const SPOTS = ["control", "mostrador", "gastro"];
const FORMATS = ["vertical", "horizontal"];

for (const spot of SPOTS) {
  for (const fmt of FORMATS) {
    const id = `ShortV2-${spot}-${fmt}`;
    const out = path.join(outDir, `walqo-${spot}-v2-${fmt}.mp4`);
    console.log("\n→", id, "→", out);
    // shell:true + path con espacios: pasar output entre comillas.
    const cmd = `npx remotion render ${id} "${out}" --codec=h264 --concurrency=4`;
    const r = spawnSync(cmd, { cwd: root, encoding: "utf8", stdio: "inherit", shell: true });
    if ((r.status ?? 1) !== 0 || !fs.existsSync(out)) {
      console.error("Falló", id, "existe?", fs.existsSync(out));
      process.exit(r.status || 1);
    }
  }
}

console.log("\nV2 listo en", outDir);
console.log("Originales intactos en renders/shorts/");
