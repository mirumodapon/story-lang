import { describe, expect, it } from "vitest";

import { parseMarkdown } from "../src/parse-markdown";

describe("parseMarkdown", () => {
  it("keeps the language of a fenced code block", () => {
    const document = parseMarkdown(["## 程式", "", "```js", "let a = 1;", "```"].join("\n"));

    expect(document.chapters[0]?.blocks).toEqual([
      { type: "code", value: "let a = 1;", language: "js" },
    ]);
  });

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

  it("turns bare urls into links", () => {
    const document = parseMarkdown("看 https://example.com 吧");

    expect(document.chapters[0]?.blocks).toEqual([
      {
        type: "paragraph",
        children: [
          { type: "text", value: "看 " },
          {
            type: "link",
            href: "https://example.com",
            children: [{ type: "text", value: "https://example.com" }],
          },
          { type: "text", value: " 吧" },
        ],
      },
    ]);
  });

  it("keeps the text of table cells as paragraphs", () => {
    const document = parseMarkdown("| 中文 | English |\n|---|---|\n| 月亮 | moon |");

    const texts = document.chapters[0]?.blocks.map((block) =>
      block.type === "paragraph" && block.children[0]?.type === "text"
        ? block.children[0].value
        : block.type,
    );
    expect(texts).toEqual(["中文", "English", "月亮", "moon"]);
  });

  it("keeps page break comments between paragraphs", () => {
    const document = parseMarkdown("第一頁\n\n<!-- pagebreak -->\n\n第二頁");

    expect(document.chapters[0]?.blocks.map((block) => block.type)).toEqual([
      "paragraph",
      "pageBreak",
      "paragraph",
    ]);
  });
});
