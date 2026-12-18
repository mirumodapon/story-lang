import { useEffect } from "react";

import { applyScroll, captureScroll } from "../session/page-scroll";
import { withReadingPosition } from "../settings/settings-actions";
import type { SettingsStore } from "../settings/settings-store";

const SAVE_DELAY_MS = 500;
const RESTORE_TIMEOUT_MS = 4000;

/**
 * Scrolls back to where the reader stopped in this chapter, then keeps that spot up to date.
 * Must run after the progress update so that a chapter change has already cleared the old spot.
 */
export function useReadingPosition(
  store: SettingsStore,
  storyId: string,
  chapterIndex: number | undefined,
): void {
  useEffect(() => {
    if (chapterIndex === undefined) return undefined;
    const progress = store.getSnapshot().progress[storyId];
    const saved = progress?.chapterIndex === chapterIndex ? progress.position : undefined;

    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let isTracking = false;

    const saveNow = (): void => {
      if (saveTimer !== undefined) clearTimeout(saveTimer);
      saveTimer = undefined;
      if (!isTracking) return;
      const scroll = captureScroll();
      if (scroll.kind !== "block") return;
      store.update(
        withReadingPosition(storyId, chapterIndex, {
          blockIndex: scroll.index,
          offsetPx: Math.round(scroll.offsetPx),
        }),
      );
    };
    const saveSoon = (): void => {
      if (saveTimer !== undefined) clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, SAVE_DELAY_MS);
    };
    const onVisibilityChange = (): void => {
      if (document.visibilityState === "hidden") saveNow();
    };

    window.addEventListener("scroll", saveSoon, { passive: true });
    window.addEventListener("pagehide", saveNow);
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (saved === undefined) {
      isTracking = true;
    } else {
      const deadline = performance.now() + RESTORE_TIMEOUT_MS;
      const attempt = (): void => {
        const isFinalAttempt = performance.now() >= deadline;
        const position = {
          kind: "block",
          index: saved.blockIndex,
          offsetPx: saved.offsetPx,
        } as const;
        if (applyScroll(position, isFinalAttempt) || isFinalAttempt) {
          isTracking = true;
          return;
        }
        frame = requestAnimationFrame(attempt);
      };
      frame = requestAnimationFrame(attempt);
    }

    return () => {
      if (saveTimer !== undefined) clearTimeout(saveTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", saveSoon);
      window.removeEventListener("pagehide", saveNow);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [store, storyId, chapterIndex]);
}
