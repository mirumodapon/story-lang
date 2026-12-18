export const STORY_DOWNLOAD_CACHE = "ai-story-downloads";

export type DownloadStatus = "none" | "downloaded" | "outdated";

export interface DownloadableStory {
  readonly id: string;
  readonly files: readonly string[];
  readonly revision: string;
}

export interface StoryDownloads {
  status(story: DownloadableStory): Promise<DownloadStatus>;
  download(story: DownloadableStory): Promise<void>;
  remove(storyId: string): Promise<void>;
  /** Deletes every downloaded story whose id is not in `keep`; resolves to the ids deleted. */
  removeAllExcept(keep: ReadonlySet<string>): Promise<string[]>;
}

export type Fetcher = (url: string) => Promise<Response>;

const MARKER_FILE = ".download.json";

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

export function storyFolderUrl(baseUrl: string, storyId: string): string {
  return `${baseUrl}stories/${storyId}/`;
}

/** The pathname prefix of every bundled story file, for the service worker to route on. */
export function storyFilesPathPrefix(scope: string): string {
  return new URL("stories/", scope).pathname;
}

export function createStoryDownloads(
  caches: CacheStorage,
  baseUrl: string,
  fetcher: Fetcher,
): StoryDownloads {
  const markerUrl = (storyId: string) => storyFolderUrl(baseUrl, storyId) + MARKER_FILE;

  async function remove(storyId: string): Promise<void> {
    const cache = await caches.open(STORY_DOWNLOAD_CACHE);
    const folder = new URL(storyFolderUrl(baseUrl, storyId), "http://x").pathname;
    const keys = await cache.keys();
    await Promise.all(
      keys
        .filter((key) => new URL(key.url, "http://x").pathname.startsWith(folder))
        .map((key) => cache.delete(key)),
    );
  }

  return {
    async status(story) {
      const cache = await caches.open(STORY_DOWNLOAD_CACHE);
      const marker = await cache.match(markerUrl(story.id));
      if (marker === undefined) return "none";
      const saved: unknown = await marker.json().catch(() => undefined);
      const revision =
        typeof saved === "object" && saved !== null && "revision" in saved
          ? saved.revision
          : undefined;
      return revision === story.revision ? "downloaded" : "outdated";
    },

    async download(story) {
      const folder = storyFolderUrl(baseUrl, story.id);
      const responses = await Promise.all(
        story.files.map(async (file) => {
          const url = folder + encodePath(file);
          const response = await fetcher(url);
          if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
          return [url, response] as const;
        }),
      );
      await remove(story.id);
      const cache = await caches.open(STORY_DOWNLOAD_CACHE);
      for (const [url, response] of responses) await cache.put(url, response);
      await cache.put(
        markerUrl(story.id),
        new Response(JSON.stringify({ revision: story.revision }), {
          headers: { "Content-Type": "application/json" },
        }),
      );
    },

    remove,

    async removeAllExcept(keep) {
      const cache = await caches.open(STORY_DOWNLOAD_CACHE);
      const root = new URL(`${baseUrl}stories/`, "http://x").pathname;
      const stale = new Set<string>();
      for (const key of await cache.keys()) {
        const path = new URL(key.url, "http://x").pathname;
        if (!path.startsWith(root)) continue;
        const storyId = decodeURIComponent(path.slice(root.length).split("/")[0] ?? "");
        if (storyId !== "" && !keep.has(storyId)) stale.add(storyId);
      }
      await Promise.all([...stale].map((storyId) => remove(storyId)));
      return [...stale];
    },
  };
}
