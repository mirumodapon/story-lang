import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { placePopover, type PopoverPosition } from "./popover-position";

export interface WordPopoverProps {
  readonly id: string;
  readonly anchor: HTMLElement;
  readonly labelledBy: string;
  readonly onPointerEnter: () => void;
  readonly onPointerLeave: () => void;
  readonly onBlur: (next: Element | null) => void;
  readonly children: ReactNode;
}

const INITIAL_POSITION: PopoverPosition = { left: -9999, top: -9999 };

export function WordPopover({
  id,
  anchor,
  labelledBy,
  onPointerEnter,
  onPointerLeave,
  onBlur,
  children,
}: WordPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<PopoverPosition>(INITIAL_POSITION);

  useLayoutEffect(() => {
    const update = (): void => {
      const popover = popoverRef.current;
      if (popover === null) return;
      setPosition(
        placePopover(
          anchor.getBoundingClientRect(),
          { width: popover.offsetWidth, height: popover.offsetHeight },
          { width: window.innerWidth, height: window.innerHeight },
        ),
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [anchor]);

  const style: CSSProperties = {
    left: position.left,
    ...(position.top === undefined ? {} : { top: position.top }),
    ...(position.bottom === undefined ? {} : { bottom: position.bottom }),
  };

  return (
    <div
      ref={popoverRef}
      id={id}
      role="dialog"
      aria-labelledby={labelledBy}
      className="word-popover fixed z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-box p-4"
      style={style}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onBlur={(event) => onBlur(event.relatedTarget as Element | null)}
    >
      {children}
    </div>
  );
}
