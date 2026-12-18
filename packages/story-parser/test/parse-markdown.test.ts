import { describe, expect, it } from "vitest";

import { parseMarkdown } from "../src/parse-markdown";

describe("parseMarkdown", () => {
  it("parses chapters, inline formatting and relative images", () => {
    const text = [
      "# 小狐狸",
      "",
      "## 第一章",
      "",
      "小狐狸**看見**了",
      "月亮。",
      "",
      "![狐狸](images/fox.svg)",
      "",
      "## 第二章",
      "",
      "- 一",
      "- 二",
    ].join("\n");

    const document = parseMarkdown(text);

    expect(document.chapters).toEqual([
      {
        title: "第一章",
        blocks: [
          {
            type: "paragraph",
            children: [
              { type: "text", value: "小狐狸" },
              { type: "strong", children: [{ type: "text", value: "看見" }] },
              { type: "text", value: "了月亮。" },
            ],
          },
          { type: "image", src: "images/fox.svg", alt: "狐狸" },
        ],
      },
      {
        title: "第二章",
        blocks: [
          {
            type: "list",
            ordered: false,
            items: [
              [{ type: "paragraph", children: [{ type: "text", value: "一" }] }],
              [{ type: "paragraph", children: [{ type: "text", value: "二" }] }],
            ],
          },
        ],
      },
    ]);
  });

  it("never turns raw html in markdown into executable markup", () => {
    const document = parseMarkdown('<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">');

    expect(document.chapters).toEqual([
      { title: "", blocks: [{ type: "image", src: "x", alt: "" }] },
    ]);
  });
});
