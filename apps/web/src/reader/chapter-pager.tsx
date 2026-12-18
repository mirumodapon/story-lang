import { Link } from "react-router";

import { t } from "../i18n/messages";
import { readerPath, segmentAfterChapter } from "./reader-location";

export function ChapterPager({
  storyId,
  index,
  chapterCount,
}: {
  readonly storyId: string;
  readonly index: number;
  readonly chapterCount: number;
}) {
  const isLast = index === chapterCount - 1;
  return (
    <nav className="mt-16 flex items-center justify-between gap-4 border-t border-[var(--color-line)] pt-6">
      {index > 0 ? (
        <Link to={readerPath(storyId, String(index))} className="btn btn-ghost" rel="prev">
          {t("reader.previous")}
        </Link>
      ) : (
        <span />
      )}
      <Link
        to={readerPath(storyId, segmentAfterChapter(index, chapterCount))}
        className="btn btn-primary"
        rel="next"
      >
        {isLast ? t("reader.finish") : t("reader.next")}
      </Link>
    </nav>
  );
}
