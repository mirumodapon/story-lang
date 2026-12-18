export interface BlockRect {
  readonly top: number;
  readonly bottom: number;
}

export interface ReadingAnchor {
  readonly index: number;
  readonly offsetPx: number;
}

export function findReadingAnchor(
  rects: readonly BlockRect[],
  visibleTopPx: number,
): ReadingAnchor | undefined {
  const index = rects.findIndex((rect) => rect.bottom > visibleTopPx);
  const rect = rects[index];
  return rect === undefined ? undefined : { index, offsetPx: rect.top };
}

export function scrollYForAnchor(blockTopPx: number, scrollY: number, offsetPx: number): number {
  return Math.max(0, blockTopPx + scrollY - offsetPx);
}
