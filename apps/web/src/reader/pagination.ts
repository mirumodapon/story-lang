import type { Block } from "@ai-story/story-schema";

/** Blocks between two author page breaks; `start` counts content blocks only, as the DOM does. */
export interface PageSection {
  readonly start: number;
  readonly blocks: readonly Block[];
}

export function splitSections(blocks: readonly Block[]): PageSection[] {
  const sections: PageSection[] = [];
  let current: Block[] = [];
  let start = 0;
  let count = 0;
  const flush = (): void => {
    if (current.length > 0) sections.push({ start, blocks: current });
    current = [];
    start = count;
  };
  for (const block of blocks) {
    if (block.type === "pageBreak") {
      flush();
      continue;
    }
    current.push(block);
    count += 1;
  }
  flush();
  return sections.length > 0 ? sections : [{ start: 0, blocks: [] }];
}

export function sectionOfBlock(sections: readonly PageSection[], blockIndex: number): number {
  const index = sections.findIndex(
    (section) => blockIndex >= section.start && blockIndex < section.start + section.blocks.length,
  );
  return Math.max(0, index);
}

// Column positions come back with rounding errors of a fraction of a pixel.
const SUBPIXEL_PX = 0.5;

/** Pages a section fills, from where its end marker landed in the column flow. */
export function pageCountFromOffset(endOffsetPx: number, pageStridePx: number): number {
  if (pageStridePx <= 0) return 1;
  return Math.max(1, Math.floor((endOffsetPx + SUBPIXEL_PX) / pageStridePx) + 1);
}

export function pageOfOffset(offsetPx: number, pageStridePx: number): number {
  return pageStridePx <= 0 ? 0 : Math.max(0, Math.floor((offsetPx + SUBPIXEL_PX) / pageStridePx));
}

export type TurnDirection = "previous" | "next";

const EDGE_ZONE = 0.3;

/** Taps on the outer thirds turn pages; the middle shows or hides the toolbars. */
export function tapZone(x: number, width: number): TurnDirection | "toggle" {
  if (width <= 0) return "toggle";
  const ratio = x / width;
  if (ratio < EDGE_ZONE) return "previous";
  if (ratio > 1 - EDGE_ZONE) return "next";
  return "toggle";
}

const SWIPE_MIN_PX = 48;

export function swipeDirection(dx: number, dy: number): TurnDirection | undefined {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return undefined;
  return dx < 0 ? "next" : "previous";
}

export interface PagePosition {
  readonly section: number;
  readonly page: number;
}

export type PageTarget =
  | PagePosition
  | { readonly section: number; readonly page: "last" }
  | "previousChapter"
  | "nextChapter";

/** Moves one page, crossing into the neighbouring section or chapter at either end. */
export function stepPage(
  position: PagePosition,
  direction: TurnDirection,
  sectionCount: number,
  currentPageCount: number,
): PageTarget {
  if (direction === "next") {
    if (position.page + 1 < currentPageCount) return { ...position, page: position.page + 1 };
    if (position.section + 1 < sectionCount) return { section: position.section + 1, page: 0 };
    return "nextChapter";
  }
  if (position.page > 0) return { ...position, page: position.page - 1 };
  if (position.section > 0) return { section: position.section - 1, page: "last" };
  return "previousChapter";
}

export function pageLabelNumbers(
  position: PagePosition,
  knownCounts: ReadonlyMap<number, number>,
  sectionCount: number,
): { current: number; total: number } {
  let before = 0;
  let total = 0;
  for (let section = 0; section < sectionCount; section += 1) {
    const count = knownCounts.get(section) ?? 1;
    if (section < position.section) before += count;
    total += count;
  }
  return { current: before + position.page + 1, total };
}

const IGNORED_KEY_TARGETS = "input, textarea, select, [contenteditable='true']";

export function keyDirection(
  key: string,
  shiftKey: boolean,
  target: EventTarget | null,
): TurnDirection | undefined {
  if (target instanceof Element && target.closest(IGNORED_KEY_TARGETS) !== null) return undefined;
  switch (key) {
    case "ArrowRight":
    case "PageDown":
      return "next";
    case "ArrowLeft":
    case "PageUp":
      return "previous";
    case " ":
      if (target instanceof Element && target.closest("button, a") !== null) return undefined;
      return shiftKey ? "previous" : "next";
    default:
      return undefined;
  }
}
