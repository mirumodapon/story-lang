import { describe, expect, it } from "vitest";

import { prepareImport } from "../../src/stories/import-story";

const encoder = new TextEncoder();
const CONFIG = {
  title: "小狐狸",
  sourceLanguage: "zh-TW",
  targetLanguage: "en",
  source: "story.txt",
  vocabulary: [{ id: "moon", match: ["月亮"], target: "moon", partOfSpeech: "noun", meaning: "月亮" }],
};

describe("prepareImport", () => {
  it("names the story after its folder without clashing with existing stories", () => {
    const picked = [
      { path: "fox/story.json", bytes: encoder.encode(JSON.stringify(CONFIG)) },
      { path: "fox/story.txt", bytes: encoder.encode("月亮") },
    ];

    const result = prepareImport(picked, new Set(["fox"]), new Date("2026-12-18T00:00:00Z"));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.story.id).toBe("fox-2");
    expect(result.story.importedAt).toBe("2026-12-18T00:00:00.000Z");
    expect(result.story.config.title).toBe("小狐狸");
  });
});
