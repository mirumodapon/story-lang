import type { VitePWAOptions } from "vite-plugin-pwa";

const MAX_PRECACHED_FILE_BYTES = 20 * 1024 * 1024;

export const PWA_OPTIONS: Partial<VitePWAOptions> = {
  registerType: "prompt",
  manifest: {
    name: "故事混讀",
    short_name: "故事混讀",
    description: "用夾著外語單字的故事書學語言。",
    lang: "zh-Hant-TW",
    display: "standalone",
    background_color: "#1f2430",
    theme_color: "#1f2430",
    icons: [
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
    globPatterns: ["**/*.{html,js,css,svg,png,jpg,jpeg,gif,webp,woff2,json,md,markdown,txt,epub}"],
    globIgnores: ["**/literata-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2"],
    maximumFileSizeToCacheInBytes: MAX_PRECACHED_FILE_BYTES,
    navigateFallback: "index.html",
    cleanupOutdatedCaches: true,
  },
};
