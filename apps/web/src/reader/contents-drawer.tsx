import type { Chapter } from "@ai-story/story-schema";
import { IconX } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router";

import { t } from "../i18n/messages";
import { chapterTitle } from "./chapter-title";
import { WORD_LIST_SEGMENT, readerPath, type ReaderLocation } from "./reader-location";

export interface ContentsDrawerProps {
  readonly storyId: string;
  readonly storyTitle: string;
  readonly chapters: readonly Chapter[];
  readonly location: ReaderLocation;
  readonly onClose: () => void;
}

function linkClass(isCurrent: boolean): string {
  const state = isCurrent ? "bg-base-300 text-base-content" : "hover:bg-base-200";
  return `flex min-h-11 items-center rounded-field px-3 py-2 ${state}`;
}

export function ContentsDrawer({
  storyId,
  storyTitle,
  chapters,
  location,
  onClose,
}: ContentsDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog !== null && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-bottom sm:modal-end"
      aria-label={t("nav.contents")}
      onClose={onClose}
    >
      <div className="modal-box max-h-[80dvh] bg-base-100 p-0 pb-[env(safe-area-inset-bottom)] sm:h-full sm:max-h-none sm:w-80 sm:rounded-none sm:pb-0">
        <div
          className="mx-auto mt-2 h-1 w-10 rounded-full bg-base-content/20 sm:hidden"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-line)] py-2 ps-5 pe-2">
          <p className="min-w-0 truncate font-serif text-lg">{storyTitle}</p>
          <form method="dialog">
            <button
              type="submit"
              className="btn btn-ghost btn-square size-11"
              aria-label={t("nav.closeContents")}
            >
              <IconX className="size-6" stroke={1.75} aria-hidden="true" />
            </button>
          </form>
        </div>
        <nav className="overflow-y-auto p-3">
          <ol className="space-y-0.5">
            {chapters.map((_chapter, index) => {
              const isCurrent = location.kind === "chapter" && location.index === index;
              return (
                <li key={`${index}`}>
                  <Link
                    to={readerPath(storyId, String(index + 1))}
                    className={linkClass(isCurrent)}
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={onClose}
                  >
                    {chapterTitle(chapters, index, storyTitle)}
                  </Link>
                </li>
              );
            })}
          </ol>
          <Link
            to={readerPath(storyId, WORD_LIST_SEGMENT)}
            className={`${linkClass(location.kind === "words")} mt-3 border-t border-[var(--color-line)] pt-4`}
            aria-current={location.kind === "words" ? "page" : undefined}
            onClick={onClose}
          >
            {t("reader.toWordList")}
          </Link>
        </nav>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit" tabIndex={-1}>
          {t("nav.closeContents")}
        </button>
      </form>
    </dialog>
  );
}
