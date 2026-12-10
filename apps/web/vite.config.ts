import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "emblem.png", "logo-full.png"],
      manifest: {
        name: "FiereLink",
        short_name: "FiereLink",
        description: "Programme, plan des stands et bonnes adresses des foires de Corse",
        lang: "fr",
        theme_color: "#111318",
        background_color: "#111318",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Hors-ligne léger : on consulte sans réseau, on modifie seulement en ligne.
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
