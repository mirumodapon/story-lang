import type { Block, StoryDocument } from "@ai-story/story-schema";

export function parsePlainText(text: string): StoryDocument {
  const blocks: Block[] = text
    .replace(/\r\n?/g, "\n")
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
  return { chapters: blocks.length === 0 ? [] : [{ title: "", blocks }] };
}
