import { describe, expect, it } from "vitest";

import { chooseStoryId, readStoryFolder, type PickedFile } from "../../src/stories/read-story-folder";

const encoder = new TextEncoder();

function file(path: string, content: string): PickedFile {
  return { path, bytes: encoder.encode(content) };
}

const CONFIG = {
  title: "小狐狸",
  sourceLanguage: "zh-TW",
  targetLanguage: "en",
  source: "story.md",
  vocabulary: [{ id: "moon", match: ["月亮"], target: "moon", partOfSpeech: "noun", meaning: "月亮" }],
};

describe("readStoryFolder", () => {
  it("reads the folder around the shallowest story.json and keeps relative paths", () => {
    const picked = [
      file("little-fox/story.json", JSON.stringify(CONFIG)),
      file("little-fox/story.md", "# 小狐狸"),
      file("little-fox/images/a.svg", "<svg/>"),
      file("little-fox/.DS_Store", ""),
      file("little-fox/drafts/story.json", "{}"),
    ];

    const result = readStoryFolder(picked);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.folderName).toBe("little-fox");
    expect(Object.keys(result.files).toSorted()).toEqual([
      "drafts/story.json",
      "images/a.svg",
      "story.json",
      "story.md",
    ]);
  });

  it("accepts loose files picked without a folder", () => {
    const result = readStoryFolder([file("story.json", JSON.stringify(CONFIG)), file("story.md", "")]);

    expect(result.ok && result.folderName).toBe("");
  });

  it.each([
    [[file("story.md", "")], { code: "missing-config" }],
    [[file("story.json", "{")], { code: "invalid-json" }],
    [[file("story.json", JSON.stringify(CONFIG))], { code: "missing-source", source: "story.md" }],
    [
      [file("story.json", JSON.stringify({ ...CONFIG, source: "a.pdf" })), file("a.pdf", "")],
      { code: "unsupported-source", source: "a.pdf" },
    ],
  ])("reports problems (%#)", (picked, problem) => {
    expect(readStoryFolder(picked)).toEqual({ ok: false, problem });
  });

  it("passes validation issues through", () => {
    const result = readStoryFolder([file("story.json", JSON.stringify({ ...CONFIG, title: "" }))]);

    expect(result).toEqual({
      ok: false,
      problem: { code: "invalid-config", issues: [{ path: "title", code: "empty" }] },
    });
  });
});

describe("chooseStoryId", () => {
  it("slugifies the folder name and avoids ids that are taken", () => {
    expect(chooseStoryId("Little Fox!", new Set())).toBe("little-fox");
    expect(chooseStoryId("little-fox", new Set(["little-fox", "little-fox-2"]))).toBe("little-fox-3");
  });

  it("falls back to a generic id for names without latin letters or digits", () => {
    expect(chooseStoryId("小狐狸", new Set())).toBe("story");
    expect(chooseStoryId("", new Set(["story"]))).toBe("story-2");
  });
});
