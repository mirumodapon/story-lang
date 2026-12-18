import type { DownloadableStory, DownloadStatus, StoryDownloads } from "./story-downloads";

export type DownloadState =
  | { readonly kind: "idle"; readonly status: DownloadStatus }
  | { readonly kind: "working"; readonly status: DownloadStatus }
  | { readonly kind: "failed"; readonly status: DownloadStatus };

export type DownloadSnapshot = Readonly<Record<string, DownloadState>>;

export interface DownloadManager {
  subscribe(listener: () => void): () => void;
  getSnapshot(): DownloadSnapshot;
  refresh(): Promise<void>;
  download(storyId: string): Promise<void>;
  remove(storyId: string): Promise<void>;
}

export function createDownloadManager(
  downloads: StoryDownloads,
  stories: readonly DownloadableStory[],
  onFirstDownload: () => void = () => undefined,
): DownloadManager {
  const byId = new Map(stories.map((story) => [story.id, story]));
  const listeners = new Set<() => void>();
  let snapshot: DownloadSnapshot = {};

  const set = (storyId: string, state: DownloadState): void => {
    snapshot = { ...snapshot, [storyId]: state };
    for (const listener of listeners) listener();
  };
  const statusOf = (storyId: string): DownloadStatus => snapshot[storyId]?.status ?? "none";

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,

    async refresh() {
      await Promise.all(
        stories.map(async (story) => {
          const status = await downloads.status(story).catch((): DownloadStatus => "none");
          if (snapshot[story.id]?.kind !== "working") set(story.id, { kind: "idle", status });
        }),
      );
    },

    async download(storyId) {
      const story = byId.get(storyId);
      if (story === undefined || snapshot[storyId]?.kind === "working") return;
      set(storyId, { kind: "working", status: statusOf(storyId) });
      try {
        await downloads.download(story);
        onFirstDownload();
        set(storyId, { kind: "idle", status: "downloaded" });
      } catch {
        set(storyId, { kind: "failed", status: await downloads.status(story).catch(() => "none") });
      }
    },

    async remove(storyId) {
      if (!byId.has(storyId) || snapshot[storyId]?.kind === "working") return;
      set(storyId, { kind: "working", status: statusOf(storyId) });
      try {
        await downloads.remove(storyId);
        set(storyId, { kind: "idle", status: "none" });
      } catch {
        set(storyId, { kind: "failed", status: statusOf(storyId) });
      }
    },
  };
}
