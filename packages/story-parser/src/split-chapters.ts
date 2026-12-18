import type { Block, Chapter } from "@ai-story/story-schema";

import { inlinesToText } from "./inline-text";

type HeadingBlock = Extract<Block, { type: "heading" }>;

function chapterHeadingLevel(blocks: readonly Block[]): number | undefined {
  const countByLevel = new Map<number, number>();
  for (const block of blocks) {
    if (block.type === "heading") {
      countByLevel.set(block.level, (countByLevel.get(block.level) ?? 0) + 1);
    }
  }
  const repeatedLevels = [...countByLevel.entries()]
    .filter(([, count]) => count >= 2)
    .map(([level]) => level);
  return repeatedLevels.length === 0 ? undefined : Math.min(...repeatedLevels);
}

function isOnlyTitles(blocks: readonly Block[]): boolean {
  return blocks.every((block) => block.type === "heading" || block.type === "pageBreak");
}

function hasContent(blocks: readonly Block[]): boolean {
  return blocks.some((block) => block.type !== "pageBreak");
}

function withoutLeadingTitle(blocks: readonly Block[]): { title: string; blocks: Block[] } {
  const [first, ...rest] = blocks;
  if (first?.type === "heading") return { title: inlinesToText(first.children), blocks: rest };
  return { title: "", blocks: [...blocks] };
}

export function splitChapters(blocks: readonly Block[]): Chapter[] {
  const level = chapterHeadingLevel(blocks);
  if (level === undefined) {
    const chapter = withoutLeadingTitle(blocks);
    return hasContent(chapter.blocks) ? [chapter] : [];
  }

  const chapters: Chapter[] = [];
  const preface: Block[] = [];
  let current: { heading: HeadingBlock; blocks: Block[] } | undefined;
  for (const block of blocks) {
    if (block.type === "heading" && block.level === level) {
      if (current !== undefined) {
        chapters.push({ title: inlinesToText(current.heading.children), blocks: current.blocks });
      }
      current = { heading: block, blocks: [] };
    } else if (current === undefined) {
      preface.push(block);
    } else {
      current.blocks.push(block);
    }
  }
  if (current !== undefined) {
    chapters.push({ title: inlinesToText(current.heading.children), blocks: current.blocks });
  }

  if (!isOnlyTitles(preface)) {
    const prefaceChapter = withoutLeadingTitle(preface);
    if (hasContent(prefaceChapter.blocks)) chapters.unshift(prefaceChapter);
  }
  return chapters;
}
