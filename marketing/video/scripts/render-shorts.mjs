import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const renders = path.join(root, "renders", "shorts");
const docsOut = path.resolve(root, "..", "..", "docs", "marketing", "videos", "shorts");
fs.mkdirSync(renders, { recursive: true });
fs.mkdirSync(docsOut, { recursive: true });

const SPOTS = ["control", "mostrador", "gastro"];
const FORMATS = [
  { suffix: "vertical", idSuffix: "vertical" },
  { suffix: "horizontal", idSuffix: "horizontal" },
];

for (const spot of SPOTS) {
  for (const fmt of FORMATS) {
    const id = `Short-${spot}-${fmt.idSuffix}`;
    const out = path.join(renders, `walqo-${spot}-${fmt.suffix}.mp4`);
    if (fs.existsSync(out) && fs.statSync(out).size > 1000) {
      console.log("skip existing", path.basename(out));
    } else {
      console.log("\n→", id);
      const r = spawnSync(
        "npx",
        ["remotion", "render", id, out, "--codec=h264", "--concurrency=4"],
        { cwd: root, encoding: "utf8", stdio: "inherit", shell: true },
      );
      if ((r.status ?? 1) !== 0 || !fs.existsSync(out)) {
        console.error("Falló render", id, "status", r.status);
        process.exit(r.status || 1);
      }
    }
    const dest = path.join(docsOut, `walqo-${spot}-${fmt.suffix}.mp4`);
    fs.copyFileSync(out, dest);
    console.log("  →", dest);
  }
}

console.log("\nListo. Shorts en", docsOut);
