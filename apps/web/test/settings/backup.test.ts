import { describe, expect, it } from "vitest";

import { createBackup, readBackup } from "../../src/settings/backup";
import { DEFAULT_SETTINGS } from "../../src/settings/settings";
import { storyConfig } from "../support/story-fixtures";

const story = {
  id: "mine",
  importedAt: "2026-01-01T00:00:00.000Z",
  config: storyConfig(),
  files: { "story.md": new TextEncoder().encode("# 月亮") },
};

const settings = {
  ...DEFAULT_SETTINGS,
  theme: "ayu-dark" as const,
  progress: { mine: { chapterIndex: 1, chapterCount: 2 } },
};

describe("backup", () => {
  it("round-trips settings and imported stories with their files", () => {
    const text = createBackup({ settings, stories: [story] }, new Date("2026-12-18T00:00:00Z"));

    const backup = readBackup(text);

    expect(backup?.settings).toEqual(settings);
    expect(backup?.stories).toHaveLength(1);
    expect(backup?.stories[0]?.config).toEqual(story.config);
    expect(new TextDecoder().decode(backup?.stories[0]?.files["story.md"])).toBe("# 月亮");
    expect(JSON.parse(text).exportedAt).toBe("2026-12-18T00:00:00.000Z");
  });

  it.each([
    ["not json", "{"],
    ["another app's file", JSON.stringify({ format: "other", version: 1, stories: [] })],
    ["a newer version", JSON.stringify({ format: "ai-story-backup", version: 2, stories: [] })],
    [
      "a story without its source",
      JSON.stringify({
        format: "ai-story-backup",
        version: 1,
        stories: [{ id: "mine", importedAt: "x", config: storyConfig(), files: {} }],
      }),
    ],
    [
      "a story with an unsafe id",
      JSON.stringify({
        format: "ai-story-backup",
        version: 1,
        stories: [
          { id: "../x", importedAt: "x", config: storyConfig(), files: { "story.md": "" } },
        ],
      }),
    ],
  ])("rejects %s", (_name, text) => {
    expect(readBackup(text)).toBeUndefined();
  });
});
