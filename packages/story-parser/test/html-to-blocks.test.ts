import { describe, expect, it } from "vitest";

import { htmlToBlocks } from "../src/html-to-blocks";

function convert(html: string) {
  const page = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  return htmlToBlocks(page.body, { resolveImage: (src) => `resolved/${src}` });
}

describe("htmlToBlocks", () => {
  it("converts paragraphs with nested emphasis, strong, code and breaks", () => {
    const blocks = convert("<p> 你好 <em>小<b>狐狸</b></em><br><code>x</code> </p>");

    expect(blocks).toEqual([
      {
        type: "paragraph",
        children: [
          { type: "text", value: "你好 " },
          {
            type: "emphasis",
            children: [
              { type: "text", value: "小" },
              { type: "strong", children: [{ type: "text", value: "狐狸" }] },
            ],
          },
          { type: "break" },
          { type: "code", value: "x" },
        ],
      },
    ]);
  });

  it("joins lines of chinese text without inserting a space", () => {
    const blocks = convert("<p>小狐狸\n走到河邊。\nThen it\nslept.</p>");

    expect(blocks).toEqual([
      { type: "paragraph", children: [{ type: "text", value: "小狐狸走到河邊。 Then it slept." }] },
    ]);
  });

  it("keeps only safe links and flattens the rest", () => {
    const blocks = convert(
      '<p><a href="https://example.com">site</a><a href="javascript:alert(1)">bad</a><a href="#n1">note</a></p>',
    );

    expect(blocks).toEqual([
      {
        type: "paragraph",
        children: [
          {
            type: "link",
            href: "https://example.com",
            children: [{ type: "text", value: "site" }],
          },
          { type: "text", value: "bad" },
          { type: "text", value: "note" },
        ],
      },
    ]);
  });

  it("moves images out of paragraphs and resolves their paths", () => {
    const blocks = convert('<p>前<img src="a.png" alt="圖">後</p>');

    expect(blocks).toEqual([
      {
        type: "paragraph",
        children: [
          { type: "text", value: "前" },
          { type: "text", value: "後" },
        ],
      },
      { type: "image", src: "resolved/a.png", alt: "圖" },
    ]);
  });

  it("keeps the language of a code block from its class", () => {
    expect(
      convert(
        '<pre><code class="language-TypeScript">let a = 1;\n</code></pre><pre class="lang-py">x</pre>',
      ),
    ).toEqual([
      { type: "code", value: "let a = 1;", language: "typescript" },
      { type: "code", value: "x", language: "py" },
    ]);
  });

  it("converts headings, quotes, lists, rules and preformatted text", () => {
    const blocks = convert(
      "<h2>第一章</h2><blockquote><p>引言</p></blockquote><ol><li>一</li><li><p>二</p></li></ol><hr><pre>code\n</pre>",
    );

    expect(blocks).toEqual([
      { type: "heading", level: 2, children: [{ type: "text", value: "第一章" }] },
      {
        type: "blockquote",
        children: [{ type: "paragraph", children: [{ type: "text", value: "引言" }] }],
      },
      {
        type: "list",
        ordered: true,
        items: [
          [{ type: "paragraph", children: [{ type: "text", value: "一" }] }],
          [{ type: "paragraph", children: [{ type: "text", value: "二" }] }],
        ],
      },
      { type: "rule" },
      { type: "code", value: "code" },
    ]);
  });

  it("unwraps containers, drops scripts and ruby annotations, and wraps loose text", () => {
    const blocks = convert(
      "<section><div>散文<ruby>漢<rt>かん</rt></ruby>字</div><script>evil()</script><style>p{}</style></section>",
    );

    expect(blocks).toEqual([
      {
        type: "paragraph",
        children: [
          { type: "text", value: "散文" },
          { type: "text", value: "漢" },
          { type: "text", value: "字" },
        ],
      },
    ]);
  });

  it("skips empty paragraphs and headings", () => {
    const blocks = convert("<p> </p><h3>\n</h3><p><br></p>");

    expect(blocks).toEqual([]);
  });

  it("turns page break comments and page break styles into page breaks", () => {
    const blocks = convert(
      [
        "<p>一</p>",
        "<!-- pagebreak -->",
        "<p>二</p>",
        "<!-- page-break -->",
        "<!-- just a note -->",
        '<div style="page-break-before: always"><p>三</p></div>',
        '<p style="color: red; break-after: page">四</p>',
        '<p style="break-before: avoid">五</p>',
      ].join(""),
    );

    expect(blocks.map((block) => (block.type === "paragraph" ? block.children[0] : block))).toEqual(
      [
        { type: "text", value: "一" },
        { type: "pageBreak" },
        { type: "text", value: "二" },
        { type: "pageBreak" },
        { type: "pageBreak" },
        { type: "text", value: "三" },
        { type: "text", value: "四" },
        { type: "pageBreak" },
        { type: "text", value: "五" },
      ],
    );
  });
});
