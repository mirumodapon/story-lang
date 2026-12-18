import type { Block } from "@ai-story/story-schema";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import { t } from "../i18n/messages";
import type { ReadingPosition } from "../settings/settings";
import { BlockContent } from "./block-content";
import { isToggleTap } from "./chrome-visibility";
import {
  keyDirection,
  pageCountFromOffset,
  pageLabelNumbers,
  pageOfOffset,
  sectionOfBlock,
  splitSections,
  stepPage,
  swipeDirection,
  tapZone,
  type TurnDirection,
} from "./pagination";

const COLUMN_GAP_PX = 64;

type PageRequest = number | "last" | { readonly block: number };

interface View {
  readonly section: number;
  readonly request: PageRequest;
  readonly animate: boolean;
}

export interface PagedChapterProps {
  readonly title: string;
  readonly blocks: readonly Block[];
  readonly sourceLanguage: string;
  readonly targetLanguage: string;
  readonly initialPosition: ReadingPosition | undefined;
  readonly startAtEnd: boolean;
  readonly canHover: boolean;
  readonly onTurn: () => void;
  readonly onToggleChrome: () => void;
  readonly onLeave: (direction: "previousChapter" | "nextChapter") => void;
  readonly onPositionChange: (position: ReadingPosition) => void;
  readonly onPageInfo: (info: { readonly current: number; readonly total: number }) => void;
}

function initialView(
  sectionCount: number,
  sections: ReturnType<typeof splitSections>,
  initialPosition: ReadingPosition | undefined,
  startAtEnd: boolean,
): View {
  if (initialPosition !== undefined) {
    const section = sectionOfBlock(sections, initialPosition.blockIndex);
    return { section, request: { block: initialPosition.blockIndex }, animate: false };
  }
  if (startAtEnd) return { section: sectionCount - 1, request: "last", animate: false };
  return { section: 0, request: 0, animate: false };
}

function leftOf(element: Element): number {
  return element.getClientRects()[0]?.left ?? element.getBoundingClientRect().left;
}

/** One chapter laid out in screen-sized columns, turned page by page. */
export function PagedChapter({
  title,
  blocks,
  sourceLanguage,
  targetLanguage,
  initialPosition,
  startAtEnd,
  canHover,
  onTurn,
  onToggleChrome,
  onLeave,
  onPositionChange,
  onPageInfo,
}: PagedChapterProps) {
  const sections = useMemo(() => splitSections(blocks), [blocks]);
  const [view, setView] = useState(() =>
    initialView(sections.length, sections, initialPosition, startAtEnd),
  );
  const [layout, setLayout] = useState({ section: -1, pageCount: 1, page: 0 });
  const [knownCounts, setKnownCounts] = useState<ReadonlyMap<number, number>>(new Map());
  const viewportRef = useRef<HTMLDivElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const blocksRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | undefined>(undefined);
  const suppressClick = useRef(false);

  const callbacks = useRef({ onPageInfo, onPositionChange });
  useEffect(() => {
    callbacks.current = { onPageInfo, onPositionChange };
  });

  const section = sections[view.section] ?? sections[0];
  const isMeasured = layout.section === view.section;
  const page = isMeasured ? layout.page : 0;
  const pageCount = isMeasured ? layout.pageCount : 1;

  const measureRef = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    measureRef.current = (): void => {
      const columns = columnsRef.current;
      const end = endRef.current;
      if (columns === null || end === null) return;
      const stride = columns.clientWidth + COLUMN_GAP_PX;
      const origin = columns.getBoundingClientRect().left;
      const count = pageCountFromOffset(leftOf(end) - origin, stride);
      let resolved: number;
      if (view.request === "last") {
        resolved = count - 1;
      } else if (typeof view.request === "number") {
        resolved = view.request;
      } else {
        const element = blocksRef.current?.children[view.request.block - (section?.start ?? 0)];
        resolved = element === undefined ? 0 : pageOfOffset(leftOf(element) - origin, stride);
      }
      const clamped = Math.min(Math.max(resolved, 0), count - 1);
      setLayout((current) =>
        current.section === view.section && current.page === clamped && current.pageCount === count
          ? current
          : { section: view.section, page: clamped, pageCount: count },
      );
      setKnownCounts((current) =>
        current.get(view.section) === count ? current : new Map(current).set(view.section, count),
      );
    };
    const frame = requestAnimationFrame(() => measureRef.current());
    return () => cancelAnimationFrame(frame);
  }, [view, section]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport === null) return undefined;
    const remeasure = (): void => measureRef.current();
    const observer = new ResizeObserver(remeasure);
    observer.observe(viewport);
    void document.fonts?.ready.then(remeasure);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (!isMeasured) return;
    callbacks.current.onPageInfo(
      pageLabelNumbers({ section: view.section, page }, knownCounts, sections.length),
    );
    const columns = columnsRef.current;
    const container = blocksRef.current;
    if (columns === null || container === null || section === undefined) return;
    const stride = columns.clientWidth + COLUMN_GAP_PX;
    const origin = columns.getBoundingClientRect().left;
    const index = Array.from(container.children).findIndex((child) =>
      Array.from(child.getClientRects()).some(
        (rect) => pageOfOffset(rect.left - origin, stride) === page,
      ),
    );
    callbacks.current.onPositionChange({
      blockIndex: section.start + Math.max(0, index),
      offsetPx: 0,
    });
  }, [isMeasured, page, view.section, knownCounts, sections.length, section]);

  const turn = (direction: TurnDirection): void => {
    const target = stepPage({ section: view.section, page }, direction, sections.length, pageCount);
    if (target === "previousChapter" || target === "nextChapter") {
      onLeave(target);
      return;
    }
    const isSameSection = target.section === view.section;
    if (isSameSection && typeof target.page === "number") {
      setLayout((current) => ({ ...current, page: target.page as number }));
    }
    setView({ section: target.section, request: target.page, animate: isSameSection });
    onTurn();
  };
  const turnRef = useRef(turn);
  useEffect(() => {
    turnRef.current = turn;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || document.querySelector("dialog[open]") !== null) return;
      const direction = keyDirection(event.key, event.shiftKey, event.target);
      if (direction === undefined) return;
      event.preventDefault();
      turnRef.current(direction);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const onPointerDown = (event: PointerEvent): void => {
    swipeStart.current =
      event.pointerType === "mouse" ? undefined : { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: PointerEvent): void => {
    const start = swipeStart.current;
    swipeStart.current = undefined;
    if (start === undefined) return;
    const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y);
    if (direction === undefined) return;
    suppressClick.current = true;
    turn(direction);
  };
  const onClick = (event: React.MouseEvent): void => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (!isToggleTap(event.target, window.getSelection()?.toString() ?? "")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const zone = tapZone(event.clientX - bounds.left, bounds.width);
    if (zone === "toggle") {
      if (!canHover) onToggleChrome();
      return;
    }
    turn(zone);
  };

  const offset = `calc(${-page} * (100% + ${COLUMN_GAP_PX}px))`;
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- taps and swipes mirror the arrow keys and page buttons
    <div
      ref={viewportRef}
      className="paged-viewport"
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <div className="paged-frame story-prose">
        <div
          ref={columnsRef}
          className="paged-columns"
          data-animate={view.animate && isMeasured}
          style={{ columnGap: COLUMN_GAP_PX, transform: `translateX(${offset})` }}
          lang={sourceLanguage}
          onLoadCapture={() => measureRef.current()}
        >
          {view.section === 0 ? (
            <h1 className="mb-10 text-[1.95rem] leading-tight font-semibold">{title}</h1>
          ) : null}
          <div ref={blocksRef} className="space-y-[1em]">
            <BlockContent blocks={section?.blocks ?? []} targetLanguage={targetLanguage} />
          </div>
          <div ref={endRef} aria-hidden="true" />
        </div>
      </div>
      {canHover ? (
        <>
          <button
            type="button"
            className="paged-turn paged-turn-previous btn btn-ghost btn-square size-11"
            aria-label={t("reader.previousPage")}
            onClick={(event) => {
              event.stopPropagation();
              turn("previous");
            }}
          >
            <IconChevronLeft className="size-6" stroke={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="paged-turn paged-turn-next btn btn-ghost btn-square size-11"
            aria-label={t("reader.nextPage")}
            onClick={(event) => {
              event.stopPropagation();
              turn("next");
            }}
          >
            <IconChevronRight className="size-6" stroke={1.75} aria-hidden="true" />
          </button>
        </>
      ) : null}
    </div>
  );
}
