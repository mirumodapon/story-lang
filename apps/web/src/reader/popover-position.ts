export interface Rect {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
}

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export interface PopoverPosition {
  readonly left: number;
  readonly top?: number;
  readonly bottom?: number;
}

const GAP_PX = 8;
const EDGE_PX = 12;

export function placePopover(
  anchor: Rect,
  popover: { readonly width: number; readonly height: number },
  viewport: Viewport,
): PopoverPosition {
  const maxLeft = Math.max(EDGE_PX, viewport.width - popover.width - EDGE_PX);
  const left = Math.min(Math.max(anchor.left, EDGE_PX), maxLeft);
  const spaceBelow = viewport.height - anchor.bottom - GAP_PX;
  const spaceAbove = anchor.top - GAP_PX;
  if (spaceBelow >= popover.height || spaceBelow >= spaceAbove) {
    return { left, top: anchor.bottom + GAP_PX };
  }
  return { left, bottom: viewport.height - anchor.top + GAP_PX };
}
