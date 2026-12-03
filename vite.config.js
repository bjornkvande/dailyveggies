import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// GitHub Pages serves the app from https://<user>.github.io/dailyveggies/.
// Set BASE=/ to build for a host that serves it from the root.
const base = process.env.BASE ?? "/dailyveggies/";

export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? base : "/",
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "favicon.ico", "apple-touch-icon-180x180.png"],
      manifest: {
        name: "Daily Veggies",
        short_name: "Veggies",
        description: "Track the vegetables, fruit, berries and nuts you eat every day.",
        lang: "en",
        theme_color: "#fcf0f3",
        background_color: "#fcf0f3",
        display: "standalone",
        orientation: "portrait",
        start_url: ".",
        scope: ".",
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico}"],
      },
    }),
  ],
  test: {
    include: ["src/**/*.test.js"],
  },
}));
