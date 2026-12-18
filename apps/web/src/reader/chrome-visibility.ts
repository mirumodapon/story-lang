export interface ScrollStep {
  readonly previousY: number;
  readonly y: number;
  readonly maxY: number;
}

const THRESHOLD_PX = 12;
const TOP_ZONE_PX = 80;

/** Hides the reader's toolbars while scrolling down through text and brings them back otherwise. */
export function nextChromeVisibility(isVisible: boolean, step: ScrollStep): boolean {
  if (step.y <= TOP_ZONE_PX || step.y >= step.maxY - THRESHOLD_PX) return true;
  const delta = step.y - step.previousY;
  if (delta > THRESHOLD_PX) return false;
  if (delta < -THRESHOLD_PX) return true;
  return isVisible;
}

const INTERACTIVE = "a, button, input, select, textarea, summary, label, [role='button'], dialog";

/** A tap on plain text toggles the toolbars; taps on words, links and controls do not. */
export function isToggleTap(target: EventTarget | null, selectedText: string): boolean {
  if (selectedText !== "") return false;
  return !(target instanceof Element) || target.closest(INTERACTIVE) === null;
}
