import { describe, expect, it } from "vitest";

import { STORY_DOWNLOAD_CACHE, createStoryDownloads } from "../../src/offline/story-downloads";
import { SESSION_STORAGE_KEY, loadSession, saveSession } from "../../src/session/session-state";
import { withArchived, withProgress } from "../../src/settings/settings-actions";
import { createSettingsStore } from "../../src/settings/settings-store";
import { forgetRemovedStories } from "../../src/stories/forget-removed-stories";
import { MemoryCacheStorage, fakeFetcher } from "../support/memory-cache-storage";
import { MemoryStorage } from "../support/memory-storage";

const SERVER = {
  "/stories/fox/story.md": "# 狐狸",
  "/stories/gone/story.md": "# 下架",
  "/stories/gone/images/a.svg": "<svg/>",
};

async function deviceWithTwoStories() {
  const storage = new MemoryStorage();
  const settings = createSettingsStore(storage);
  for (const id of ["fox", "gone"]) {
    settings.update(withProgress(id, 1, 3));
    settings.update(withArchived(id, true));
  }
  const caches = new MemoryCacheStorage();
  const downloads = createStoryDownloads(caches.asCacheStorage(), "/", fakeFetcher(SERVER));
  await downloads.download({ id: "fox", files: ["story.md"], revision: "r1" });
  await downloads.download({ id: "gone", files: ["story.md", "images/a.svg"], revision: "r1" });
  return { storage, settings, caches, downloads };
}

describe("forgetRemovedStories", () => {
  it("forgets the progress, archive entry and offline copy of a story taken off the site", async () => {
    const { storage, settings, caches, downloads } = await deviceWithTwoStories();

    await forgetRemovedStories(new Set(["fox"]), {
      settings,
      sessionStorage: storage,
      downloads,
    });

    expect(Object.keys(settings.getSnapshot().progress)).toEqual(["fox"]);
    expect(settings.getSnapshot().archived).toEqual(["fox"]);
    expect(caches.urls(STORY_DOWNLOAD_CACHE)).toEqual([
      "/stories/fox/.download.json",
      "/stories/fox/story.md",
    ]);
  });

  it("stops reopening a removed story on launch and keeps other saved pages", async () => {
    const { storage, settings } = await deviceWithTwoStories();
    const scroll = { kind: "offset", y: 120 } as const;

    saveSession(storage, { path: "/read/fox/2", scroll });
    await forgetRemovedStories(new Set(["fox"]), { settings, sessionStorage: storage });
    expect(loadSession(storage)?.path).toBe("/read/fox/2");

    saveSession(storage, { path: "/read/gone/2", scroll });
    await forgetRemovedStories(new Set(["fox"]), { settings, sessionStorage: storage });
    expect(loadSession(storage)?.path).toBe("/");
    expect(storage.getItem(SESSION_STORAGE_KEY)).not.toContain("gone");
  });

  it("leaves everything alone while every story is still there", async () => {
    const { storage, settings } = await deviceWithTwoStories();
    const before = settings.getSnapshot();

    await forgetRemovedStories(new Set(["fox", "gone"]), { settings, sessionStorage: storage });

    expect(settings.getSnapshot()).toBe(before);
  });
});
