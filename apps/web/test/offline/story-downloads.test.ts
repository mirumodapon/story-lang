import { describe, expect, it } from "vitest";

import {
  STORY_DOWNLOAD_CACHE,
  createStoryDownloads,
  storyFilesPathPrefix,
} from "../../src/offline/story-downloads";
import { MemoryCacheStorage, fakeFetcher } from "../support/memory-cache-storage";

const FOX = { id: "fox", files: ["story.json", "story.md", "images/a b.svg"], revision: "r1" };
const SERVER = {
  "/stories/fox/story.json": "{}",
  "/stories/fox/story.md": "# 狐狸",
  "/stories/fox/images/a%20b.svg": "<svg/>",
};

describe("createStoryDownloads", () => {
  it("stores every file of the story and reports it as downloaded", async () => {
    const storage = new MemoryCacheStorage();
    const downloads = createStoryDownloads(storage.asCacheStorage(), "/", fakeFetcher(SERVER));

    expect(await downloads.status(FOX)).toBe("none");
    await downloads.download(FOX);

    expect(storage.urls(STORY_DOWNLOAD_CACHE)).toEqual([
      "/stories/fox/.download.json",
      "/stories/fox/images/a%20b.svg",
      "/stories/fox/story.json",
      "/stories/fox/story.md",
    ]);
    expect(await downloads.status(FOX)).toBe("downloaded");
  });

  it("notices when the site ships a newer version of a downloaded story", async () => {
    const storage = new MemoryCacheStorage();
    const downloads = createStoryDownloads(storage.asCacheStorage(), "/", fakeFetcher(SERVER));
    await downloads.download(FOX);

    expect(await downloads.status({ ...FOX, revision: "r2" })).toBe("outdated");
  });

  it("writes nothing when a file cannot be fetched", async () => {
    const storage = new MemoryCacheStorage();
    const downloads = createStoryDownloads(
      storage.asCacheStorage(),
      "/",
      fakeFetcher({ "/stories/fox/story.json": "{}" }),
    );

    await expect(downloads.download(FOX)).rejects.toThrow("story.md");
    expect(storage.urls(STORY_DOWNLOAD_CACHE)).toEqual([]);
  });

  it("removes only the files of that story, including ones from older versions", async () => {
    const storage = new MemoryCacheStorage();
    const cache = await storage.open(STORY_DOWNLOAD_CACHE);
    await cache.put("/stories/fox/old.md", new Response("舊"));
    await cache.put("/stories/foxes/story.md", new Response("別本"));
    const downloads = createStoryDownloads(storage.asCacheStorage(), "/", fakeFetcher(SERVER));
    await downloads.download(FOX);

    expect(storage.urls(STORY_DOWNLOAD_CACHE)).not.toContain("/stories/fox/old.md");
    await downloads.remove("fox");

    expect(storage.urls(STORY_DOWNLOAD_CACHE)).toEqual(["/stories/foxes/story.md"]);
  });

  it("works for a site served from a subfolder", async () => {
    const storage = new MemoryCacheStorage();
    const server = Object.fromEntries(
      Object.entries(SERVER).map(([url, body]) => [`/app${url}`, body]),
    );
    const downloads = createStoryDownloads(storage.asCacheStorage(), "/app/", fakeFetcher(server));

    await downloads.download(FOX);

    expect(await downloads.status(FOX)).toBe("downloaded");
    expect(storyFilesPathPrefix("https://example.com/app/")).toBe("/app/stories/");
  });
});
