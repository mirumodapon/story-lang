import type { VitePWAOptions } from "vite-plugin-pwa";

const MAX_PRECACHED_FILE_BYTES = 20 * 1024 * 1024;

export const PWA_OPTIONS: Partial<VitePWAOptions> = {
  registerType: "prompt",
  strategies: "injectManifest",
  srcDir: "src",
  filename: "sw.ts",
  manifest: {
    name: "StoryLang",
    short_name: "StoryLang",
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
  injectManifest: {
    globPatterns: ["**/*.{html,js,css,svg,png,woff2}"],
    // Stories are cached only when the reader downloads them.
    globIgnores: [
      "stories/**",
      "**/literata-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2",
    ],
    maximumFileSizeToCacheInBytes: MAX_PRECACHED_FILE_BYTES,
  },
};
