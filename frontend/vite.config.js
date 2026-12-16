import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Porta da API local (padrão 8000). Exemplo: API_PORTA=8010 npm run dev
const porta = process.env.API_PORTA || "8000";

// Repassa /api para a API, no "dev" e no "preview"
const proxy = {
  "/api": { target: `http://127.0.0.1:${porta}`, changeOrigin: true },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } }, // "@/..." = "src/..."
  server: { port: 5173, proxy },
  preview: { port: 5173, proxy },
  build: { outDir: "dist" },
});
