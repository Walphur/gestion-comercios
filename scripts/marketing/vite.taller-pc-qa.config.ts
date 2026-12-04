import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

/** Build mínimo solo para captura QA de WorkshopChecklistPanel (no publicar). */
export default defineConfig({
  root: path.join(here, "taller-pc-qa"),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.join(root, "src"),
    },
  },
  build: {
    outDir: path.join(root, "docs/marketing/qa-visual/taller-tablet/_pc-qa-dist"),
    emptyOutDir: true,
  },
});