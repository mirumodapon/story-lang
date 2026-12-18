import type { Block } from "@ai-story/story-schema";
import { describe, expect, it } from "vitest";

import { splitChapters } from "../src/split-chapters";

function heading(level: 1 | 2 | 3, value: string): Block {
  return { type: "heading", level, children: [{ type: "text", value }] };
}

function paragraph(value: string): Block {
  return { type: "paragraph", children: [{ type: "text", value }] };
}

describe("splitChapters", () => {
  it("splits on the highest heading level that repeats and drops a lone book title", () => {
    const blocks = [
      heading(1, "書名"),
      heading(2, "第一章"),
      paragraph("a"),
      heading(3, "小節"),
      heading(2, "第二章"),
      paragraph("b"),
    ];

    const chapters = splitChapters(blocks);

    expect(chapters).toEqual([
      { title: "第一章", blocks: [paragraph("a"), heading(3, "小節")] },
      { title: "第二章", blocks: [paragraph("b")] },
    ]);
  });

  it("keeps text before the first chapter as an untitled preface", () => {
    const blocks = [heading(1, "書名"), paragraph("序"), heading(2, "一"), heading(2, "二")];

    const chapters = splitChapters(blocks);

    expect(chapters).toEqual([
      { title: "書名", blocks: [paragraph("序")] },
      { title: "一", blocks: [] },
      { title: "二", blocks: [] },
    ]);
  });

  it("returns one chapter titled by its leading heading when no level repeats", () => {
    const blocks = [heading(1, "短篇"), paragraph("a"), heading(2, "唯一小節"), paragraph("b")];

    const chapters = splitChapters(blocks);

    expect(chapters).toEqual([
      { title: "短篇", blocks: [paragraph("a"), heading(2, "唯一小節"), paragraph("b")] },
    ]);
  });

  it("returns no chapters for an empty document", () => {
    expect(splitChapters([])).toEqual([]);
  });

  it("does not make a preface out of page breaks before the first chapter", () => {
    const chapters = splitChapters([
      { type: "pageBreak" },
      heading(2, "一"),
      paragraph("a"),
      { type: "pageBreak" },
      heading(2, "二"),
      paragraph("b"),
    ]);

    expect(chapters.map((chapter) => chapter.title)).toEqual(["一", "二"]);
  });
});
