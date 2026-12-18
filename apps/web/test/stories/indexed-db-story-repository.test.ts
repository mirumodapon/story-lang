import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";

import { IndexedDbStoryRepository } from "../../src/stories/indexed-db-story-repository";
import { storyConfig } from "../support/story-fixtures";

describe("IndexedDbStoryRepository", () => {
  it("stores, lists, replaces and removes stories", async () => {
    const repository = new IndexedDbStoryRepository(new IDBFactory());
    const story = {
      id: "mine",
      importedAt: "2026-01-01",
      config: storyConfig(),
      files: { "story.md": new Uint8Array([1, 2]) },
    };

    await repository.put(story);
    await repository.put({ ...story, importedAt: "2026-02-01" });
    const listed = await repository.list();
    await repository.remove("mine");

    expect(listed).toHaveLength(1);
    expect(listed[0]?.importedAt).toBe("2026-02-01");
    expect(Array.from(listed[0]?.files["story.md"] ?? [])).toEqual([1, 2]);
    expect(await repository.list()).toEqual([]);
  });

  it("keeps data between repository instances on the same database", async () => {
    const factory = new IDBFactory();
    const story = { id: "mine", importedAt: "2026-01-01", config: storyConfig(), files: {} };

    await new IndexedDbStoryRepository(factory).put(story);

    expect(await new IndexedDbStoryRepository(factory).list()).toHaveLength(1);
  });
});
