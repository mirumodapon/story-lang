import { describe, expect, it } from "vitest";

import { parsePlainText } from "../src/parse-text";

describe("parsePlainText", () => {
  it("splits paragraphs on blank lines and keeps single line breaks", () => {
    const document = parsePlainText("第一段\r\n第二行\r\n\r\n\r\n第二段\n");

    expect(document.chapters).toEqual([
      {
        title: "",
        blocks: [
          {
            type: "paragraph",
            children: [
              { type: "text", value: "第一段" },
              { type: "break" },
              { type: "text", value: "第二行" },
            ],
          },
          { type: "paragraph", children: [{ type: "text", value: "第二段" }] },
        ],
      },
    ]);
  });

  it("returns no chapters for blank text", () => {
    expect(parsePlainText(" \n\n ").chapters).toEqual([]);
  });

  it("starts a new page at a form feed", () => {
    const document = parsePlainText("第一頁\n\n還是第一頁\n\f\n第二頁\f\f");

    expect(document.chapters[0]?.blocks.map((block) => block.type)).toEqual([
      "paragraph",
      "paragraph",
      "pageBreak",
      "paragraph",
    ]);
  });
});
