import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

/** Build mínimo para captura QA del peritaje premium PC (no publicar). */
export default defineConfig({
  root: path.join(here, "taller-peritaje-premium-qa"),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.join(root, "src"),
    },
  },
  build: {
    outDir: path.join(root, "docs/marketing/qa-visual/taller-peritaje-premium/_pc-qa-dist"),
    emptyOutDir: true,
  },
});
