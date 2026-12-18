export const WORD_LIST_SEGMENT = "words";
export const END_SEGMENT = "end";

export type ReaderLocation =
  | { readonly kind: "chapter"; readonly index: number }
  | { readonly kind: "words" }
  | { readonly kind: "end" };

export function parseReaderLocation(
  segment: string | undefined,
  chapterCount: number,
): ReaderLocation | undefined {
  if (segment === WORD_LIST_SEGMENT) return { kind: "words" };
  if (segment === END_SEGMENT) return { kind: "end" };
  if (segment === undefined || !/^\d+$/.test(segment)) return undefined;
  const index = Number(segment) - 1;
  return index >= 0 && index < chapterCount ? { kind: "chapter", index } : undefined;
}

export function progressIndex(location: ReaderLocation, chapterCount: number): number {
  return location.kind === "chapter" ? location.index : chapterCount;
}

export function locationFromProgress(
  chapterIndex: number | undefined,
  chapterCount: number,
): string {
  if (chapterIndex === undefined) return "1";
  if (chapterIndex >= chapterCount) return END_SEGMENT;
  return String(chapterIndex + 1);
}

/** Where "next" leads from a chapter: the following chapter, or the end page after the last. */
export function segmentAfterChapter(index: number, chapterCount: number): string {
  return index >= chapterCount - 1 ? END_SEGMENT : String(index + 2);
}

export function readerPath(storyId: string, segment?: string): string {
  return segment === undefined ? `/read/${storyId}` : `/read/${storyId}/${segment}`;
}
