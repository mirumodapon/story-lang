import type { StoryDocument, VocabularyInline } from "@ai-story/story-schema";
import { describe, expect, it } from "vitest";

import { collectVocabularyUsage } from "../src/vocabulary-usage";

function token(entryId: string, original: string): VocabularyInline {
  return { type: "vocabulary", entryId, original, target: entryId, partOfSpeech: "noun" };
}

describe("collectVocabularyUsage", () => {
  it("counts each entry and remembers the chapter where it first appears", () => {
    const document: StoryDocument = {
      chapters: [
        { title: "一", blocks: [{ type: "paragraph", children: [token("fox", "狐狸")] }] },
        {
          title: "二",
          blocks: [
            {
              type: "list",
              ordered: true,
              items: [
                [
                  {
                    type: "paragraph",
                    children: [
                      token("moon", "月亮"),
                      { type: "strong", children: [token("fox", "小狐狸")] },
                    ],
                  },
                ],
              ],
            },
          ],
        },
      ],
    };

    const usage = collectVocabularyUsage(document);

    expect(usage).toEqual([
      { entryId: "fox", count: 2, firstChapterIndex: 0, originals: ["狐狸", "小狐狸"] },
      { entryId: "moon", count: 1, firstChapterIndex: 1, originals: ["月亮"] },
    ]);
  });
});
