export const WORD_LIST_SEGMENT = "words";

export type ReaderLocation =
  | { readonly kind: "chapter"; readonly index: number }
  | { readonly kind: "words" };

export function parseReaderLocation(
  segment: string | undefined,
  chapterCount: number,
): ReaderLocation | undefined {
  if (segment === WORD_LIST_SEGMENT) return { kind: "words" };
  if (segment === undefined || !/^\d+$/.test(segment)) return undefined;
  const index = Number(segment) - 1;
  return index >= 0 && index < chapterCount ? { kind: "chapter", index } : undefined;
}

export function progressIndex(location: ReaderLocation, chapterCount: number): number {
  return location.kind === "words" ? chapterCount : location.index;
}

export function locationFromProgress(
  chapterIndex: number | undefined,
  chapterCount: number,
): string {
  if (chapterIndex === undefined) return "1";
  if (chapterIndex >= chapterCount) return WORD_LIST_SEGMENT;
  return String(chapterIndex + 1);
}

export function readerPath(storyId: string, segment?: string): string {
  return segment === undefined ? `/read/${storyId}` : `/read/${storyId}/${segment}`;
}
