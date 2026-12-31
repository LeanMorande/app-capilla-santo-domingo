import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Configuración Vite para la aplicación web modular.
export default defineConfig({
  base: "/",
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    outDir: "dist",
    assetsDir: "assets",
    target: "es2018",
  },
});
