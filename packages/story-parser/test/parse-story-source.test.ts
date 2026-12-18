import { strToU8 } from "fflate";
import { describe, expect, it } from "vitest";

import {
  UnsupportedSourceError,
  isSupportedSource,
  parseStorySource,
} from "../src/parse-story-source";
import { buildEpub } from "./epub-fixture";

describe("parseStorySource", () => {
  it("chooses the parser from the file extension", () => {
    const markdown = parseStorySource("story.MD", strToU8("# 一\n\n內容"));
    const text = parseStorySource("story.txt", strToU8("內容"));
    const epub = parseStorySource("book.epub", buildEpub({ toc: "nav" }));

    expect(markdown.document.chapters[0]?.title).toBe("一");
    expect(text.document.chapters[0]?.blocks).toHaveLength(1);
    expect(epub.embeddedAssets.size).toBe(1);
  });

  it("rejects formats it cannot read", () => {
    expect(isSupportedSource("story.pdf")).toBe(false);
    expect(isSupportedSource("story.epub")).toBe(true);
    expect(() => parseStorySource("story.pdf", new Uint8Array())).toThrow(UnsupportedSourceError);
  });
});
