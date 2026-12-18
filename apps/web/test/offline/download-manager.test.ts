import { describe, expect, it } from "vitest";

import { createDownloadManager } from "../../src/offline/download-manager";
import { createStoryDownloads } from "../../src/offline/story-downloads";
import { MemoryCacheStorage, fakeFetcher } from "../support/memory-cache-storage";

const FOX = { id: "fox", files: ["story.md"], revision: "r1" };

function setup(isOnline = { value: true }) {
  const downloads = createStoryDownloads(
    new MemoryCacheStorage().asCacheStorage(),
    "/",
    fakeFetcher({ "/stories/fox/story.md": "# 狐狸" }, isOnline),
  );
  let persistRequests = 0;
  const manager = createDownloadManager(downloads, [FOX], () => {
    persistRequests += 1;
  });
  return { manager, persistRequests: () => persistRequests };
}

describe("createDownloadManager", () => {
  it("starts with nothing downloaded", async () => {
    const { manager } = setup();

    await manager.refresh();

    expect(manager.getSnapshot()).toEqual({ fox: { kind: "idle", status: "none" } });
  });

  it("shows progress while downloading and asks to keep the storage", async () => {
    const { manager, persistRequests } = setup();
    const kinds: string[] = [];
    manager.subscribe(() => kinds.push(manager.getSnapshot()["fox"]?.kind ?? ""));

    await manager.download("fox");

    expect(kinds).toEqual(["working", "idle"]);
    expect(manager.getSnapshot()["fox"]).toEqual({ kind: "idle", status: "downloaded" });
    expect(persistRequests()).toBe(1);
  });

  it("reports a failed download when offline", async () => {
    const { manager } = setup({ value: false });

    await manager.download("fox");

    expect(manager.getSnapshot()["fox"]).toEqual({ kind: "failed", status: "none" });
  });

  it("removes a download", async () => {
    const { manager } = setup();
    await manager.download("fox");

    await manager.remove("fox");

    expect(manager.getSnapshot()["fox"]).toEqual({ kind: "idle", status: "none" });
  });
});
