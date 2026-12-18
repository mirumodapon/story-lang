import type { StoryDocument } from "@ai-story/story-schema";
import { describe, expect, it } from "vitest";

import { applyVocabulary } from "../src/apply-vocabulary";
import { entry } from "./entry";

const moon = entry({ id: "moon", match: ["月亮"], target: "moon" });

describe("applyVocabulary", () => {
  it("replaces words in nested inlines and blocks", () => {
    const document: StoryDocument = {
      chapters: [
        {
          title: "一",
          blocks: [
            { type: "heading", level: 2, children: [{ type: "text", value: "月亮" }] },
            {
              type: "blockquote",
              children: [
                {
                  type: "paragraph",
                  children: [{ type: "emphasis", children: [{ type: "text", value: "看月亮" }] }],
                },
              ],
            },
            {
              type: "list",
              ordered: false,
              items: [[{ type: "paragraph", children: [{ type: "text", value: "月亮" }] }]],
            },
          ],
        },
      ],
    };

    const result = applyVocabulary(document, [moon]);

    const token = {
      type: "vocabulary",
      entryId: "moon",
      original: "月亮",
      target: "moon",
      partOfSpeech: "noun",
    };
    expect(result.chapters[0]?.blocks).toEqual([
      { type: "heading", level: 2, children: [token] },
      {
        type: "blockquote",
        children: [
          {
            type: "paragraph",
            children: [{ type: "emphasis", children: [{ type: "text", value: "看" }, token] }],
          },
        ],
      },
      { type: "list", ordered: false, items: [[{ type: "paragraph", children: [token] }]] },
    ]);
  });

  it("leaves code, images and link targets untouched", () => {
    const document: StoryDocument = {
      chapters: [
        {
          title: "一",
          blocks: [
            { type: "code", value: "月亮" },
            { type: "image", src: "月亮.png", alt: "月亮" },
            {
              type: "paragraph",
              children: [
                { type: "code", value: "月亮" },
                { type: "link", href: "https://example.com/月亮", children: [] },
              ],
            },
          ],
        },
      ],
    };

    const result = applyVocabulary(document, [moon]);

    expect(result).toEqual(document);
  });
});
