import type { Block, Inline, StoryDocument, VocabularyEntry } from "@ai-story/story-schema";

import { createVocabularyMatcher, type VocabularyMatcher } from "./vocabulary-matcher";

function replaceInText(value: string, matcher: VocabularyMatcher): Inline[] {
  return matcher.splitText(value).map((segment) =>
    segment.type === "text"
      ? { type: "text", value: segment.value }
      : {
          type: "vocabulary",
          entryId: segment.entry.id,
          original: segment.original,
          target: segment.entry.target,
          partOfSpeech: segment.entry.partOfSpeech,
        },
  );
}

function replaceInInlines(inlines: readonly Inline[], matcher: VocabularyMatcher): Inline[] {
  return inlines.flatMap((inline): Inline[] => {
    switch (inline.type) {
      case "text":
        return replaceInText(inline.value, matcher);
      case "emphasis":
      case "strong":
      case "link":
        return [{ ...inline, children: replaceInInlines(inline.children, matcher) }];
      case "code":
      case "break":
      case "vocabulary":
        return [inline];
    }
  });
}

function replaceInBlock(block: Block, matcher: VocabularyMatcher): Block {
  switch (block.type) {
    case "heading":
    case "paragraph":
      return { ...block, children: replaceInInlines(block.children, matcher) };
    case "blockquote":
      return { ...block, children: block.children.map((child) => replaceInBlock(child, matcher)) };
    case "list":
      return {
        ...block,
        items: block.items.map((item) => item.map((child) => replaceInBlock(child, matcher))),
      };
    case "image":
    case "code":
    case "rule":
    case "pageBreak":
      return block;
  }
}

export function applyVocabulary(
  document: StoryDocument,
  entries: readonly VocabularyEntry[],
): StoryDocument {
  const matcher = createVocabularyMatcher(entries);
  return {
    chapters: document.chapters.map((chapter) => ({
      ...chapter,
      blocks: chapter.blocks.map((block) => replaceInBlock(block, matcher)),
    })),
  };
}
