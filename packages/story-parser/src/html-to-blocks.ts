import type { Block, Inline } from "@ai-story/story-schema";

import { elementsByLocalName } from "./elements-by-local-name";

export interface HtmlToBlocksOptions {
  readonly resolveImage: (src: string) => string | undefined;
}

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const COMMENT_NODE = 8;

const PAGE_BREAK_COMMENT = /^\s*page-?break\s*$/i;
const PAGE_BREAK_BEFORE =
  /(?:^|;)\s*(?:page-break-before\s*:\s*always|break-before\s*:\s*(?:page|left|right|recto|verso))/i;
const PAGE_BREAK_AFTER =
  /(?:^|;)\s*(?:page-break-after\s*:\s*always|break-after\s*:\s*(?:page|left|right|recto|verso))/i;
const PAGE_BREAK: Block = { type: "pageBreak" };

const INLINE_TAGS = new Set([
  "a",
  "abbr",
  "b",
  "bdi",
  "bdo",
  "br",
  "cite",
  "code",
  "data",
  "dfn",
  "em",
  "font",
  "i",
  "kbd",
  "mark",
  "q",
  "ruby",
  "s",
  "samp",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "time",
  "u",
  "var",
  "wbr",
]);

const SKIPPED_TAGS = new Set(["head", "script", "style", "template", "noscript", "rt", "rp"]);

const EMPHASIS_TAGS = new Set(["em", "i", "cite", "dfn"]);
const STRONG_TAGS = new Set(["strong", "b"]);
const CODE_TAGS = new Set(["code", "kbd", "samp"]);
const HEADING_LEVELS = { h1: 1, h2: 2, h3: 3, h4: 4, h5: 5, h6: 6 } as const;
const HTML_WHITESPACE = /[ \t\n\r\f]+/g;
const SAFE_LINK_PATTERN = /^(?:https?:|mailto:)/i;
const LANGUAGE_CLASS = /(?:^|\s)(?:language|lang)-([\w+#.-]+)/;

const UNSPACED_CHARACTER =
  "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Bopomofo}\\u3000-\\u303f\\uff00-\\uffef";
const LINE_BREAK_BETWEEN_UNSPACED = new RegExp(
  `(?<=[${UNSPACED_CHARACTER}])[ \\t]*\\n[ \\t\\n\\r\\f]*(?=[${UNSPACED_CHARACTER}])`,
  "gu",
);

function tagOf(element: Element): string {
  return element.localName.toLowerCase();
}

function normalizeWhitespace(text: string): string {
  return text.replace(LINE_BREAK_BETWEEN_UNSPACED, "").replace(HTML_WHITESPACE, " ");
}

function isElement(node: Node): node is Element {
  return node.nodeType === ELEMENT_NODE;
}

function imageSource(element: Element): string | undefined {
  return (
    element.getAttribute("src") ??
    element.getAttribute("href") ??
    element.getAttribute("xlink:href") ??
    undefined
  );
}

function trimInlines(inlines: Inline[]): Inline[] {
  const result = [...inlines];
  const first = result[0];
  if (first?.type === "text") result[0] = { type: "text", value: first.value.trimStart() };
  const lastIndex = result.length - 1;
  const last = result[lastIndex];
  if (last?.type === "text") result[lastIndex] = { type: "text", value: last.value.trimEnd() };
  return result.filter((inline) => inline.type !== "text" || inline.value !== "");
}

function hasVisibleContent(inlines: readonly Inline[]): boolean {
  return inlines.some((inline) => {
    switch (inline.type) {
      case "text":
      case "code":
        return inline.value.trim() !== "";
      case "emphasis":
      case "strong":
      case "link":
        return hasVisibleContent(inline.children);
      case "vocabulary":
        return true;
      case "break":
        return false;
    }
  });
}

class BlockConverter {
  constructor(private readonly options: HtmlToBlocksOptions) {}

  convertBlocks(parent: Node): Block[] {
    const blocks: Block[] = [];
    let run: Node[] = [];
    const flush = (): void => {
      if (run.length > 0) blocks.push(...this.paragraph(run));
      run = [];
    };

    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType === TEXT_NODE) {
        run.push(child);
        continue;
      }
      if (child.nodeType === COMMENT_NODE && PAGE_BREAK_COMMENT.test(child.textContent ?? "")) {
        flush();
        blocks.push(PAGE_BREAK);
        continue;
      }
      if (!isElement(child)) continue;
      const tag = tagOf(child);
      if (SKIPPED_TAGS.has(tag)) continue;
      if (INLINE_TAGS.has(tag)) {
        run.push(child);
        continue;
      }
      flush();
      const style = child.getAttribute("style") ?? "";
      if (PAGE_BREAK_BEFORE.test(style)) blocks.push(PAGE_BREAK);
      blocks.push(...this.blockElement(child, tag));
      if (PAGE_BREAK_AFTER.test(style)) blocks.push(PAGE_BREAK);
    }
    flush();
    return blocks;
  }

  private blockElement(element: Element, tag: string): Block[] {
    if (tag in HEADING_LEVELS) {
      const level = HEADING_LEVELS[tag as keyof typeof HEADING_LEVELS];
      const images: Block[] = [];
      const children = trimInlines(this.convertInlines(element.childNodes, images));
      return hasVisibleContent(children)
        ? [{ type: "heading", level, children }, ...images]
        : images;
    }
    switch (tag) {
      case "p":
        return this.paragraph(Array.from(element.childNodes));
      case "blockquote": {
        const children = this.convertBlocks(element);
        return children.length > 0 ? [{ type: "blockquote", children }] : [];
      }
      case "ul":
      case "ol": {
        const items = Array.from(element.children)
          .filter((child) => tagOf(child) === "li")
          .map((item) => this.convertBlocks(item))
          .filter((item) => item.length > 0);
        return items.length > 0 ? [{ type: "list", ordered: tag === "ol", items }] : [];
      }
      case "pre": {
        const value = element.textContent ?? "";
        if (value.trim() === "") return [];
        const language = codeLanguage(element);
        return [
          {
            type: "code",
            value: value.replace(/\n$/, ""),
            ...(language === undefined ? {} : { language }),
          },
        ];
      }
      case "hr":
        return [{ type: "rule" }];
      case "img":
      case "image":
        return this.image(element);
      case "svg":
        return elementsByLocalName(element, "image").flatMap((image) => this.image(image));
      default:
        return this.convertBlocks(element);
    }
  }

  private image(element: Element): Block[] {
    const source = imageSource(element);
    const src = source === undefined ? undefined : this.options.resolveImage(source);
    if (src === undefined) return [];
    return [{ type: "image", src, alt: element.getAttribute("alt") ?? "" }];
  }

  private paragraph(nodes: readonly Node[]): Block[] {
    const images: Block[] = [];
    const children = trimInlines(this.convertInlines(nodes, images));
    const blocks: Block[] = hasVisibleContent(children) ? [{ type: "paragraph", children }] : [];
    return [...blocks, ...images];
  }

  private convertInlines(nodes: Iterable<Node>, images: Block[]): Inline[] {
    const inlines: Inline[] = [];
    for (const node of Array.from(nodes)) {
      if (node.nodeType === TEXT_NODE) {
        const value = normalizeWhitespace(node.textContent ?? "");
        if (value !== "") inlines.push({ type: "text", value });
        continue;
      }
      if (!isElement(node)) continue;
      inlines.push(...this.inlineElement(node, images));
    }
    return inlines;
  }

  private inlineElement(element: Element, images: Block[]): Inline[] {
    const tag = tagOf(element);
    if (SKIPPED_TAGS.has(tag)) return [];
    if (tag === "br") return [{ type: "break" }];
    if (tag === "img" || tag === "image") {
      images.push(...this.image(element));
      return [];
    }
    if (CODE_TAGS.has(tag)) return [{ type: "code", value: element.textContent ?? "" }];

    const children = this.convertInlines(element.childNodes, images);
    if (EMPHASIS_TAGS.has(tag)) return [{ type: "emphasis", children }];
    if (STRONG_TAGS.has(tag)) return [{ type: "strong", children }];
    const href = element.getAttribute("href");
    if (tag === "a" && href !== null && SAFE_LINK_PATTERN.test(href)) {
      return [{ type: "link", href, children }];
    }
    return children;
  }
}

export function htmlToBlocks(root: Node, options: HtmlToBlocksOptions): Block[] {
  return new BlockConverter(options).convertBlocks(root);
}

function codeLanguage(pre: Element): string | undefined {
  const code = Array.from(pre.children).find((child) => tagOf(child) === "code");
  for (const element of [pre, code]) {
    const match = LANGUAGE_CLASS.exec(element?.getAttribute("class") ?? "");
    if (match?.[1] !== undefined) return match[1].toLowerCase();
  }
  return undefined;
}
