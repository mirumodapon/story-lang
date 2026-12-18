import { describe, expect, it } from "vitest";

import type { ObjectUrls } from "../../src/stories/load-story-document";
import { MemoryStoryRepository, type ImportedStory } from "../../src/stories/imported-story";
import { createStoryLibrary } from "../../src/stories/story-library";
import { memoryCatalog, memoryFiles, storyConfig } from "../support/story-fixtures";

const objectUrls: ObjectUrls = {
  create: (_bytes, type) => `blob:${type}`,
  revoke: () => undefined,
};

function importedStory(id: string, importedAt: string): ImportedStory {
  return {
    id,
    importedAt,
    config: storyConfig({ title: id }),
    files: { "story.md": new TextEncoder().encode("# 一"), "a.svg": new Uint8Array([60]) },
  };
}

const bundled = memoryCatalog([
  { entry: { id: "bundled", origin: "bundled", config: storyConfig() }, files: memoryFiles({}) },
]);

describe("createStoryLibrary", () => {
  it("is loading until imported stories are read, then lists them after bundled ones", async () => {
    const repository = new MemoryStoryRepository();
    await repository.put(importedStory("later", "2026-02-01"));
    await repository.put(importedStory("earlier", "2026-01-01"));
    const library = createStoryLibrary(bundled, repository, objectUrls);
    const before = library.getSnapshot();

    expect(await library.load()).toBe(true);

    expect(before.isLoading).toBe(true);
    expect(library.getSnapshot().isLoading).toBe(false);
    expect(library.getSnapshot().stories.map((story) => [story.id, story.origin])).toEqual([
      ["bundled", "bundled"],
      ["earlier", "imported"],
      ["later", "imported"],
    ]);
  });

  it("serves imported files from memory with typed object urls", async () => {
    const library = createStoryLibrary(bundled, new MemoryStoryRepository(), objectUrls);
    await library.load();
    await library.save(importedStory("mine", "2026-01-01"));
    const entry = library.getSnapshot().stories.find((story) => story.id === "mine");
    if (entry === undefined) throw new Error("missing story");

    const files = library.getSnapshot().filesFor(entry);

    expect(new TextDecoder().decode(await files.readFile("story.md"))).toBe("# 一");
    expect(files.fileUrl("a.svg")).toBe("blob:image/svg+xml");
    expect(files.fileUrl("missing.png")).toBeUndefined();
  });

  it("notifies subscribers when stories are saved or removed and persists both", async () => {
    const repository = new MemoryStoryRepository();
    const library = createStoryLibrary(bundled, repository, objectUrls);
    let notifications = 0;
    library.subscribe(() => {
      notifications += 1;
    });

    await library.save(importedStory("mine", "2026-01-01"));
    await library.remove("mine");

    expect(notifications).toBe(2);
    expect(await repository.list()).toEqual([]);
    expect(library.importedStories()).toEqual([]);
  });

  it("stops loading with no imported stories when storage fails", async () => {
    const failing = new MemoryStoryRepository();
    failing.list = () => Promise.reject(new Error("blocked"));
    const library = createStoryLibrary(bundled, failing, objectUrls);

    await library.load();

    expect(library.getSnapshot().isLoading).toBe(false);
    expect(library.getSnapshot().stories).toHaveLength(1);
  });

  it("reports an incomplete list when imported stories cannot be read", async () => {
    const repository = new MemoryStoryRepository();
    repository.list = () => Promise.reject(new Error("blocked"));
    const library = createStoryLibrary(bundled, repository, objectUrls);

    expect(await library.load()).toBe(false);
    expect(library.getSnapshot().stories.map((story) => story.id)).toEqual(["bundled"]);
  });
});
