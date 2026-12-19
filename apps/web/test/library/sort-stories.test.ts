import { describe, expect, it } from "vitest";

import { sortStories } from "../../src/library/sort-stories";
import type { StoryEntry } from "../../src/stories/story-entry";
import { storyConfig } from "../support/story-fixtures";

function story(id: string, title: string, published?: string): StoryEntry {
  return {
    id,
    origin: "bundled",
    config: storyConfig({ title, ...(published === undefined ? {} : { published }) }),
  };
}

const STORIES = [
  story("undated-b", "二"),
  story("old", "舊", "2025-03"),
  story("new", "新", "2026-12-01"),
  story("undated-a", "一"),
  story("mid", "中", "2026"),
];

describe("sortStories", () => {
  it("puts the newest publication first and undated stories last, by title", () => {
    expect(sortStories(STORIES, "published", {}).map(({ id }) => id)).toEqual([
      "new",
      "mid",
      "old",
      "undated-a",
      "undated-b",
    ]);
  });

  it("puts the most recently read first and unread stories after, by publication", () => {
    const lastRead = { old: 2_000, "undated-b": 3_000 };
    expect(sortStories(STORIES, "lastRead", lastRead).map(({ id }) => id)).toEqual([
      "undated-b",
      "old",
      "new",
      "mid",
      "undated-a",
    ]);
  });
});
