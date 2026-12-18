import type { Chapter } from "@ai-story/story-schema";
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
  return `block rounded-field px-3 py-2 ${state}`;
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
      className="modal justify-items-end"
      aria-label={t("nav.contents")}
      onClose={onClose}
    >
      <div className="modal-box h-full max-h-none w-80 max-w-[85vw] rounded-none bg-base-100 p-0">
        <div className="flex items-center justify-between border-b border-[var(--color-line)] px-5 py-4">
          <p className="font-serif text-lg">{storyTitle}</p>
          <form method="dialog">
            <button type="submit" className="btn btn-ghost btn-sm">
              {t("nav.closeContents")}
            </button>
          </form>
        </div>
        <nav className="p-3">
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
