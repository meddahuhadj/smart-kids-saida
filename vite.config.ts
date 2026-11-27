import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import path from "node:path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "auto",
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /^https?:\/\/.*\/api\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "api-cache",
              networkTimeoutSeconds: 4,
              broadcastUpdate: { channelName: "saida-api-updates" },
            },
          },
          {
            urlPattern: /\.(?:pdf|jpg|jpeg|png|svg|mp3|mp4)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "media-cache",
            },
          },
        ],
      },
      manifest: {
        name: "SMART KIDS SAÏDA",
        short_name: "SKS",
        description: "Plateforme unifiée d'éducation numérique — Bibliothèques publiques de Saïda",
        theme_color: "#0f172a",
        background_color: "#f8fafc",
        display: "standalone",
        orientation: "landscape",
        start_url: "/",
        lang: "ar",
        dir: "rtl",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8000",
    },
  },
});
