import type { StoryDocument } from "@ai-story/story-schema";

/** Blocks a reader can stop at in each chapter; page breaks are not counted. */
export function chapterBlockCounts(document: StoryDocument): number[] {
  return document.chapters.map(
    (chapter) => chapter.blocks.filter((block) => block.type !== "pageBreak").length,
  );
}

/**
 * Share of the story before the reader's spot, 0 to 100. It reaches 100 only past the last
 * chapter, so a story is never shown as finished while its last page is still open.
 */
export function readingPercent(
  blockCounts: readonly number[],
  chapterIndex: number,
  blockIndex = 0,
): number {
  if (chapterIndex >= blockCounts.length) return 100;
  const total = blockCounts.reduce((sum, count) => sum + count, 0);
  if (total === 0) return Math.floor((chapterIndex / blockCounts.length) * 100);
  const before = blockCounts.slice(0, chapterIndex).reduce((sum, count) => sum + count, 0);
  const within = Math.min(blockIndex, blockCounts[chapterIndex] ?? 0);
  return Math.min(99, Math.floor(((before + within) / total) * 100));
}

/** The percent to show for saved progress, for progress saved before percents were kept too. */
export function savedPercent(progress: {
  readonly chapterIndex: number;
  readonly chapterCount: number;
  readonly percent?: number;
}): number {
  if (progress.chapterIndex >= progress.chapterCount) return 100;
  return progress.percent ?? Math.floor((progress.chapterIndex / progress.chapterCount) * 100);
}
