import { t } from "../i18n/messages";
import type { StoryFiles } from "./story-entry";

export type Fetcher = (url: string) => Promise<Response>;

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

export function bundledStoryFiles(baseUrl: string, storyId: string, fetcher: Fetcher): StoryFiles {
  const folderUrl = `${baseUrl}stories/${storyId}/`;
  return {
    fileUrl: (path) => folderUrl + encodePath(path),
    async readFile(path) {
      let response: Response;
      try {
        response = await fetcher(folderUrl + encodePath(path));
      } catch {
        throw new Error(t("reader.notDownloaded"));
      }
      if (!response.ok) return undefined;
      return new Uint8Array(await response.arrayBuffer());
    },
  };
}
