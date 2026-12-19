import { readFileSync } from "node:fs";
import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

import { bundledStories } from "./vite/bundled-stories-plugin";
import { PWA_OPTIONS } from "./vite/pwa-options";

const repositoryRoot = path.resolve(import.meta.dirname, "../..");
const { version } = JSON.parse(
  readFileSync(path.join(import.meta.dirname, "package.json"), "utf8"),
) as { version: string };

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function buildTime(): string {
  const now = new Date();
  return `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export default defineConfig({
  base: process.env["BASE_PATH"] ?? "/",
  define: {
    "import.meta.env.APP_VERSION": JSON.stringify(version),
    "import.meta.env.APP_BUILD_TIME": JSON.stringify(buildTime()),
  },
  plugins: [
    react(),
    tailwindcss(),
    bundledStories(process.env["STORIES_DIR"] ?? path.join(repositoryRoot, "stories")),
    VitePWA(PWA_OPTIONS),
  ],
});
