import { useCallback, useEffect, useState, type MouseEvent } from "react";

import { isToggleTap, nextChromeVisibility } from "./chrome-visibility";
import { CAN_HOVER_QUERY, useMediaQuery } from "./use-media-query";

/**
 * On touch screens the reader's toolbars step aside while reading; with a mouse they stay.
 * They come back whenever `resetKey` changes, such as on a new chapter.
 */
export function useChromeVisibility(resetKey: string) {
  const canHover = useMediaQuery(CAN_HOVER_QUERY);
  const [hidden, setHidden] = useState({ key: resetKey, isHidden: false });
  const isHidden = hidden.key === resetKey && hidden.isHidden;

  useEffect(() => {
    if (canHover) return undefined;
    let previousY = window.scrollY;
    const onScroll = (): void => {
      const y = window.scrollY;
      const maxY = document.documentElement.scrollHeight - window.innerHeight;
      const step = { previousY, y, maxY };
      previousY = y;
      setHidden((current) => {
        const wasHidden = current.key === resetKey && current.isHidden;
        const isVisible = nextChromeVisibility(!wasHidden, step);
        return isVisible === !wasHidden ? current : { key: resetKey, isHidden: !isVisible };
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [canHover, resetKey]);

  const onContentClick = useCallback(
    (event: MouseEvent) => {
      if (canHover) return;
      if (!isToggleTap(event.target, window.getSelection()?.toString() ?? "")) return;
      setHidden((current) => ({
        key: resetKey,
        isHidden: !(current.key === resetKey && current.isHidden),
      }));
    },
    [canHover, resetKey],
  );

  const toggle = useCallback(() => {
    setHidden((current) => ({
      key: resetKey,
      isHidden: !(current.key === resetKey && current.isHidden),
    }));
  }, [resetKey]);

  const hide = useCallback(() => setHidden({ key: resetKey, isHidden: true }), [resetKey]);

  return { isVisible: canHover || !isHidden, canHover, onContentClick, toggle, hide };
}
