import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { bundledStories } from "./vite/bundled-stories-plugin";

const repositoryRoot = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  base: process.env["BASE_PATH"] ?? "/",
  plugins: [
    react(),
    tailwindcss(),
    bundledStories(process.env["STORIES_DIR"] ?? path.join(repositoryRoot, "stories")),
  ],
});
