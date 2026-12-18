import { describe, expect, it } from "vitest";

import { groupWords } from "../../src/words/word-groups";
import { vocabularyEntry } from "../support/story-fixtures";

describe("groupWords", () => {
  it("groups used words by part of speech in a fixed order and skips unused ones", () => {
    const entries = [
      vocabularyEntry({ id: "run", partOfSpeech: "verb" }),
      vocabularyEntry({ id: "moon", partOfSpeech: "noun" }),
      vocabularyEntry({ id: "unused", partOfSpeech: "adverb" }),
    ];
    const usages = [
      { entryId: "run", count: 1, firstChapterIndex: 0, originals: ["跑"] },
      { entryId: "moon", count: 2, firstChapterIndex: 1, originals: ["月亮"] },
      { entryId: "removed", count: 1, firstChapterIndex: 0, originals: ["x"] },
    ];

    const groups = groupWords(entries, usages);

    expect(
      groups.map((group) => [group.partOfSpeech, group.items.map((item) => item.entry.id)]),
    ).toEqual([
      ["noun", ["moon"]],
      ["verb", ["run"]],
    ]);
  });
});
