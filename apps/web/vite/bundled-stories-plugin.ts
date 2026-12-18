import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Plugin } from "vite";

import { isFile, scanStoryFolders, type StoryFolderScan } from "./story-folder";

const VIRTUAL_ID = "virtual:bundled-stories";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
const URL_PREFIX = "/stories/";

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".epub": "application/epub+zip",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".json": "application/json",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
};

async function folderRevision(directory: string, files: readonly string[]): Promise<string> {
  const hash = createHash("sha256");
  for (const file of files.toSorted()) {
    hash.update(`${file}\0`);
    hash.update(await readFile(path.join(directory, file)));
  }
  return hash.digest("hex").slice(0, 16);
}

function reportProblems(scan: StoryFolderScan, warn: (message: string) => void): void {
  for (const problem of scan.problems) warn(`[stories] skipped ${problem}`);
}

export function bundledStories(storiesDirectory: string): Plugin {
  const root = path.resolve(storiesDirectory);

  return {
    name: "ai-story:bundled-stories",

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },

    async load(id) {
      if (id !== RESOLVED_ID) return undefined;
      this.addWatchFile(root);
      const scan = await scanStoryFolders(root);
      reportProblems(scan, (message) => this.warn(message));
      const manifest = await Promise.all(
        scan.stories.map(async ({ id: storyId, config, files }) => ({
          id: storyId,
          config,
          files,
          revision: await folderRevision(path.join(root, storyId), files),
        })),
      );
      return `export const bundledStories = ${JSON.stringify(manifest)};`;
    },

    configureServer(server) {
      server.watcher.add(root);
      const invalidate = (file: string): void => {
        if (!file.startsWith(root)) return;
        const module = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (module !== undefined) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("add", invalidate);
      server.watcher.on("change", invalidate);
      server.watcher.on("unlink", invalidate);

      server.middlewares.use(URL_PREFIX, (request, response, next) => {
        const relative = decodeURIComponent((request.url ?? "").split("?")[0] ?? "");
        const filePath = path.join(root, relative);
        if (!filePath.startsWith(root + path.sep)) return next();
        void isFile(filePath).then((exists) => {
          if (!exists) return next();
          const type = CONTENT_TYPES[path.extname(filePath).toLowerCase()];
          if (type !== undefined) response.setHeader("Content-Type", type);
          createReadStream(filePath).pipe(response);
        });
      });
    },

    async generateBundle() {
      const scan = await scanStoryFolders(root);
      for (const story of scan.stories) {
        for (const file of story.files) {
          this.emitFile({
            type: "asset",
            fileName: `stories/${story.id}/${file}`,
            source: await readFile(path.join(root, story.id, file)),
          });
        }
      }
    },
  };
}
