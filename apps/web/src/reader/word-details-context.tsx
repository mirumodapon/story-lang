import type { VocabularyEntry, VocabularyInline } from "@ai-story/story-schema";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { CAN_HOVER_QUERY, useMediaQuery } from "./use-media-query";
import { otherSensesOf } from "../words/other-senses";
import { WordCard } from "./word-card";
import { WordDialog } from "./word-dialog";
import { WordPopover } from "./word-popover";

interface ActiveWord {
  readonly token: VocabularyInline;
  readonly anchor: HTMLElement;
  readonly mode: "popover" | "dialog";
}

export interface WordDetailsApi {
  readonly popoverId: string;
  readonly activeAnchor: HTMLElement | undefined;
  hoverStart(token: VocabularyInline, anchor: HTMLElement): void;
  hoverEnd(): void;
  focusLeave(next: Element | null): void;
  activate(token: VocabularyInline, anchor: HTMLElement): void;
  close(): void;
}

const HIDE_DELAY_MS = 160;

const WordDetailsContext = createContext<WordDetailsApi | null>(null);

export interface WordDetailsProviderProps {
  readonly entries: ReadonlyMap<string, VocabularyEntry>;
  readonly targetLanguage: string;
  readonly children: ReactNode;
}

export function WordDetailsProvider({
  entries,
  targetLanguage,
  children,
}: WordDetailsProviderProps) {
  const canHover = useMediaQuery(CAN_HOVER_QUERY);
  const [active, setActive] = useState<ActiveWord | undefined>();
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const popoverId = useId();
  const titleId = useId();

  const cancelHide = useCallback(() => {
    if (hideTimer.current !== undefined) clearTimeout(hideTimer.current);
    hideTimer.current = undefined;
  }, []);

  const close = useCallback(() => {
    cancelHide();
    setActive(undefined);
  }, [cancelHide]);

  const scheduleHide = useCallback(() => {
    cancelHide();
    hideTimer.current = setTimeout(() => {
      setActive((current) => (current?.mode === "popover" ? undefined : current));
    }, HIDE_DELAY_MS);
  }, [cancelHide]);

  useEffect(() => cancelHide, [cancelHide]);

  useEffect(() => {
    if (active?.mode !== "popover") return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      active.anchor.focus();
      close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, close]);

  const api = useMemo<WordDetailsApi>(
    () => ({
      popoverId,
      activeAnchor: active?.anchor,
      hoverStart(token, anchor) {
        if (!canHover) return;
        cancelHide();
        setActive({ token, anchor, mode: "popover" });
      },
      hoverEnd: scheduleHide,
      focusLeave(next) {
        const popover = document.getElementById(popoverId);
        if (next !== null && popover?.contains(next)) return;
        scheduleHide();
      },
      activate(token, anchor) {
        cancelHide();
        setActive({ token, anchor, mode: canHover ? "popover" : "dialog" });
      },
      close,
    }),
    [active?.anchor, canHover, cancelHide, close, popoverId, scheduleHide],
  );

  const entry = active === undefined ? undefined : entries.get(active.token.entryId);
  const card =
    active === undefined || entry === undefined ? null : (
      <WordCard
        entry={entry}
        original={active.token.original}
        otherSenses={otherSensesOf(entry, entries.values())}
        targetLanguage={targetLanguage}
        titleId={titleId}
      />
    );

  return (
    <WordDetailsContext value={api}>
      {children}
      {card !== null && active?.mode === "popover" ? (
        <WordPopover
          id={popoverId}
          anchor={active.anchor}
          labelledBy={titleId}
          onPointerEnter={cancelHide}
          onPointerLeave={scheduleHide}
          onBlur={(next) => {
            if (next !== active.anchor) api.focusLeave(next);
          }}
        >
          {card}
        </WordPopover>
      ) : null}
      {card !== null && active?.mode === "dialog" ? (
        <WordDialog labelledBy={titleId} onClose={close}>
          {card}
        </WordDialog>
      ) : null}
    </WordDetailsContext>
  );
}

export function useWordDetails(): WordDetailsApi {
  const api = use(WordDetailsContext);
  if (api === null) throw new Error("useWordDetails must be used inside WordDetailsProvider");
  return api;
}
