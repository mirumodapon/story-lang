import { findReadingAnchor, scrollYForAnchor } from "./reading-anchor";
import type { ScrollPosition } from "./session-state";

export const READING_BLOCKS_ATTRIBUTE = "data-reading-blocks";

const HEADER_CLEARANCE_PX = 64;

function readingBlocks(): Element | null {
  return document.querySelector(`[${READING_BLOCKS_ATTRIBUTE}]`);
}

export function captureScroll(): ScrollPosition {
  const container = readingBlocks();
  if (container !== null) {
    const rects = Array.from(container.children, (child) => child.getBoundingClientRect());
    const anchor = findReadingAnchor(rects, HEADER_CLEARANCE_PX);
    if (anchor !== undefined) return { kind: "block", ...anchor };
  }
  return { kind: "offset", y: window.scrollY };
}

export function applyScroll(position: ScrollPosition, isFinalAttempt: boolean): boolean {
  if (position.kind === "block") {
    const block = readingBlocks()?.children[position.index];
    if (block === undefined) return false;
    const top = block.getBoundingClientRect().top;
    window.scrollTo(0, scrollYForAnchor(top, window.scrollY, position.offsetPx));
    return true;
  }
  const maxScrollY = document.documentElement.scrollHeight - window.innerHeight;
  if (maxScrollY < position.y && !isFinalAttempt) return false;
  window.scrollTo(0, position.y);
  return true;
}
