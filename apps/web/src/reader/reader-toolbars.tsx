import {
  IconChevronLeft,
  IconChevronRight,
  IconFlag,
  IconLanguage,
  IconList,
} from "@tabler/icons-react";
import { Link } from "react-router";

import { t } from "../i18n/messages";
import {
  END_SEGMENT,
  readerPath,
  segmentAfterChapter,
  type ReaderLocation,
} from "./reader-location";

const ICON_BUTTON = "btn btn-ghost btn-square size-11";

export function ReaderTopBar({
  title,
  progress,
  progressLabel,
  isVisible,
  showOriginal,
  onToggleOriginal,
  onOpenContents,
}: {
  readonly title: string;
  readonly progress: number;
  readonly progressLabel: string;
  readonly isVisible: boolean;
  readonly showOriginal: boolean;
  readonly onToggleOriginal: () => void;
  readonly onOpenContents: () => void;
}) {
  return (
    <header className="reader-bar reader-bar-top" data-visible={isVisible} inert={!isVisible}>
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-1.5 sm:px-3">
        <Link to="/" className={ICON_BUTTON} aria-label={t("nav.back")}>
          <IconChevronLeft className="size-6" stroke={1.75} aria-hidden="true" />
        </Link>
        <span className="w-[5.25rem]" aria-hidden="true" />
        <p className="min-w-0 flex-1 truncate text-center font-serif">{title}</p>
        <span
          className="w-10 text-end text-xs text-base-content/60 tabular-nums"
          aria-hidden="true"
        >
          {Math.round(progress * 100)}%
        </span>
        <button
          type="button"
          className={`${ICON_BUTTON} ${showOriginal ? "text-primary" : ""}`}
          aria-label={t("reader.showOriginal")}
          aria-pressed={showOriginal}
          title={t("reader.showOriginal")}
          onClick={onToggleOriginal}
        >
          <IconLanguage className="size-6" stroke={1.75} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={ICON_BUTTON}
          aria-label={t("nav.contents")}
          onClick={onOpenContents}
        >
          <IconList className="size-6" stroke={1.75} aria-hidden="true" />
        </button>
      </div>
      <div
        className="h-0.5 bg-primary transition-[width] duration-300 motion-reduce:transition-none"
        style={{ width: `${progress * 100}%` }}
        role="progressbar"
        aria-label={progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      />
    </header>
  );
}

export function ReaderBottomBar({
  storyId,
  location,
  chapterCount,
  label,
  isVisible,
  onOpenContents,
}: {
  readonly storyId: string;
  readonly location: ReaderLocation;
  readonly chapterCount: number;
  readonly label: string;
  readonly isVisible: boolean;
  readonly onOpenContents: () => void;
}) {
  const index = location.kind === "chapter" ? location.index : chapterCount;
  const isLastChapter = index === chapterCount - 1;
  return (
    <nav
      className="reader-bar reader-bar-bottom"
      data-visible={isVisible}
      inert={!isVisible}
      aria-label={t("nav.chapters")}
    >
      <div className="mx-auto flex h-14 max-w-xl items-center gap-1 px-1.5">
        {index > 0 ? (
          <Link
            to={readerPath(storyId, location.kind === "words" ? END_SEGMENT : String(index))}
            className={ICON_BUTTON}
            aria-label={t("reader.previous")}
          >
            <IconChevronLeft className="size-6" stroke={1.75} aria-hidden="true" />
          </Link>
        ) : (
          <span className="size-11" />
        )}
        <button
          type="button"
          className="btn btn-ghost h-11 min-w-0 flex-1 font-normal"
          onClick={onOpenContents}
        >
          <span className="truncate">{label}</span>
        </button>
        {index >= chapterCount ? (
          <span className="size-11" />
        ) : (
          <Link
            to={readerPath(storyId, segmentAfterChapter(index, chapterCount))}
            className={ICON_BUTTON}
            aria-label={isLastChapter ? t("reader.finish") : t("reader.next")}
          >
            {isLastChapter ? (
              <IconFlag className="size-6" stroke={1.75} aria-hidden="true" />
            ) : (
              <IconChevronRight className="size-6" stroke={1.75} aria-hidden="true" />
            )}
          </Link>
        )}
      </div>
    </nav>
  );
}
