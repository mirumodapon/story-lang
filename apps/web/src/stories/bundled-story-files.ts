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
      const response = await fetcher(folderUrl + encodePath(path));
      if (!response.ok) return undefined;
      return new Uint8Array(await response.arrayBuffer());
    },
  };
}
