import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "emblem.png", "emblem-ink.png", "logo-full.png"],
      manifest: {
        name: "FiereLink",
        short_name: "FiereLink",
        description: "Programme, plan des stands et points d'intérêt des foires de Corse",
        lang: "fr",
        theme_color: "#231c14",
        background_color: "#ede4d0",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        importScripts: ["push-worker.js"],
        // Polices auto-hébergées (WOFF2) incluses dans le cache hors ligne.
        globPatterns: ["**/*.{js,css,html,woff2}"],
        // Adresses du serveur ouvertes directement (/health, /api/…) : jamais remplacées par l'application.
        navigateFallbackDenylist: [/^\/api\//, /^\/health$/],
        // Cache borné des services publics consultés.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/api/geo/"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "fierelink-api", expiration: { maxEntries: 100, maxAgeSeconds: 7 * 86400 } },
          },
          {
            // Politique OSM : pas de pré-téléchargement massif, cache limité des tuiles vues.
            urlPattern: ({ url }) => url.hostname === "tile.openstreetmap.org",
            handler: "CacheFirst",
            options: {
              cacheName: "osm-tiles",
              expiration: { maxEntries: 400, maxAgeSeconds: 30 * 86400 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: { proxy: { "/api": "http://localhost:3000" } },
});
