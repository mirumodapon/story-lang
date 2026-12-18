import type { Block, Inline, StoryDocument } from "@ai-story/story-schema";

export interface VocabularyUsage {
  readonly entryId: string;
  readonly count: number;
  readonly firstChapterIndex: number;
  readonly originals: readonly string[];
}

interface MutableUsage {
  entryId: string;
  count: number;
  firstChapterIndex: number;
  originals: Set<string>;
}

function* inlineChildren(inlines: readonly Inline[]): Generator<Inline> {
  for (const inline of inlines) {
    yield inline;
    if (inline.type === "emphasis" || inline.type === "strong" || inline.type === "link") {
      yield* inlineChildren(inline.children);
    }
  }
}

function* blockInlines(blocks: readonly Block[]): Generator<Inline> {
  for (const block of blocks) {
    switch (block.type) {
      case "heading":
      case "paragraph":
        yield* inlineChildren(block.children);
        break;
      case "blockquote":
        yield* blockInlines(block.children);
        break;
      case "list":
        for (const item of block.items) yield* blockInlines(item);
        break;
      case "image":
      case "code":
      case "rule":
      case "pageBreak":
        break;
    }
  }
}

export function collectVocabularyUsage(document: StoryDocument): VocabularyUsage[] {
  const usageById = new Map<string, MutableUsage>();
  for (const [chapterIndex, chapter] of document.chapters.entries()) {
    for (const inline of blockInlines(chapter.blocks)) {
      if (inline.type !== "vocabulary") continue;
      const usage = usageById.get(inline.entryId) ?? {
        entryId: inline.entryId,
        count: 0,
        firstChapterIndex: chapterIndex,
        originals: new Set<string>(),
      };
      usage.count += 1;
      usage.originals.add(inline.original);
      usageById.set(inline.entryId, usage);
    }
  }
  return [...usageById.values()].map((usage) => ({
    ...usage,
    originals: [...usage.originals],
  }));
}
