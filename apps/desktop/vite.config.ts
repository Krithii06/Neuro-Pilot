import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// Detect if running inside Tauri (tauri dev sets TAURI_PLATFORM)
const isTauri = !!process.env.TAURI_PLATFORM;

export default defineConfig(async () => ({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  clearScreen: false,
  server: {
    // Tauri expects port 1420 by default; allow fallback for browser preview
    port: Number(process.env.PORT ?? 1420),
    strictPort: isTauri,          // strict only when running inside Tauri
    host: isTauri ? "127.0.0.1" : "0.0.0.0",
    watch: {
      ignored: ["**/src-tauri/**"],
    },
    proxy: {
      "/api/telemetry": {
        target: "http://localhost:8080",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/telemetry/, ""),
      },
      "/api/ai": {
        target: "http://localhost:8090",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/ai/, ""),
      },
      "/ws": {
        target: "ws://localhost:8081",
        ws: true,
      },
    },
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "@tanstack/react-query",
      "zustand",
      "zustand/middleware/immer",
      "immer",
      "lucide-react",
      "clsx",
      "tailwind-merge",
    ],
    esbuildOptions: {
      target: "es2020",
    },
  },
  envPrefix: ["VITE_", "TAURI_"],
  build: {
    // Tauri on Windows targets chrome105; macOS/Linux uses safari13 baseline
    target: process.env.TAURI_PLATFORM === "windows" ? "chrome105" : "safari13",
    minify: process.env.TAURI_DEBUG ? false : "esbuild",
    sourcemap: !!process.env.TAURI_DEBUG,
    // Output to dist/ which tauri.conf.json points at
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor":  ["react", "react-dom"],
          "three-vendor":  ["three", "@react-three/fiber", "@react-three/drei"],
          "chart-vendor":  ["recharts"],
          "state-vendor":  ["zustand", "immer"],
          "motion-vendor": ["framer-motion"],
        },
      },
    },
  },
}));
