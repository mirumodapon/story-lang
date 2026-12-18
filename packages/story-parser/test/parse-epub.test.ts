import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";

import { EpubFormatError, parseEpub } from "../src/parse-epub";
import { buildEpub } from "./epub-fixture";

describe("parseEpub", () => {
  it("reads chapters in spine order with titles from the nav document", () => {
    const bytes = buildEpub({ toc: "nav" });

    const epub = parseEpub(bytes);

    expect(epub.title).toBe("雨傘店的貓");
    expect(epub.language).toBe("zh-TW");
    expect(epub.document.chapters).toEqual([
      { title: "", blocks: [{ type: "image", src: "OEBPS/images/cat.png", alt: "" }] },
      {
        title: "第二章　貓",
        blocks: [
          { type: "heading", level: 2, children: [{ type: "text", value: "貓來了" }] },
          {
            type: "paragraph",
            children: [
              { type: "text", value: "貓" },
              { type: "text", value: "坐著。" },
            ],
          },
          { type: "image", src: "OEBPS/images/cat.png", alt: "貓" },
        ],
      },
      {
        title: "第一章　雨",
        blocks: [{ type: "paragraph", children: [{ type: "text", value: "下雨了。" }] }],
      },
    ]);
  });

  it("falls back to ncx titles and then to the first heading", () => {
    const bytes = buildEpub({ toc: "ncx" });

    const titles = parseEpub(bytes).document.chapters.map((chapter) => chapter.title);

    expect(titles).toEqual(["", "貓來了", "一、雨"]);
  });

  it("uses the first heading as the title when there is no table of contents", () => {
    const bytes = buildEpub({ toc: "none" });

    const chapters = parseEpub(bytes).document.chapters;

    expect(chapters.map((chapter) => chapter.title)).toEqual(["", "貓來了", "第一章　雨"]);
    expect(chapters[1]?.blocks[0]?.type).toBe("paragraph");
  });

  it("exposes images from the manifest as assets", () => {
    const bytes = buildEpub({ toc: "nav" });

    const epub = parseEpub(bytes);

    expect([...epub.assets.keys()]).toEqual(["OEBPS/images/cat.png"]);
  });

  it("throws a format error for files that are not epubs", () => {
    expect(() => parseEpub(strToU8("plain text"))).toThrow(EpubFormatError);
    expect(() => parseEpub(zipSync({ "a.txt": strToU8("a") }))).toThrow(EpubFormatError);
  });
});
