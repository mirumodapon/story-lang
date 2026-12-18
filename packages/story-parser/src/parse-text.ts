import type { Block, StoryDocument } from "@ai-story/story-schema";

function paragraphs(text: string): Block[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== "")
    .map((paragraph) => ({
      type: "paragraph",
      children: paragraph
        .split("\n")
        .flatMap((line, index) =>
          index === 0
            ? [{ type: "text", value: line } as const]
            : [{ type: "break" } as const, { type: "text", value: line } as const],
        ),
    }));
}

/** Blank lines separate paragraphs; a form feed starts a new page. */
export function parsePlainText(text: string): StoryDocument {
  const pages = text
    .replace(/\r\n?/g, "\n")
    .split("\f")
    .map(paragraphs)
    .filter((page) => page.length > 0);
  const blocks = pages.flatMap((page, index): Block[] =>
    index === 0 ? page : [{ type: "pageBreak" }, ...page],
  );
  return { chapters: blocks.length === 0 ? [] : [{ title: "", blocks }] };
}
