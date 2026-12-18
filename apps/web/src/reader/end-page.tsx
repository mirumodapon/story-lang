import {
  IconArchive,
  IconArrowBackUp,
  IconBooks,
  IconCards,
  IconRotate,
} from "@tabler/icons-react";
import { Link } from "react-router";

import { t } from "../i18n/messages";
import { withArchived } from "../settings/settings-actions";
import { useSettings, useSettingsStore } from "../settings/settings-context";
import { WORD_LIST_SEGMENT, readerPath } from "./reader-location";

/** Shown after the last chapter: a short wrap-up and the offer to archive the book. */
export function EndPage({
  storyId,
  title,
  wordCount,
}: {
  readonly storyId: string;
  readonly title: string;
  readonly wordCount: number;
}) {
  const store = useSettingsStore();
  const isArchived = useSettings().archived.includes(storyId);

  return (
    <section aria-labelledby="end-title" className="py-6 text-center sm:py-12">
      <p className="text-sm font-semibold tracking-wide text-primary">{t("end.eyebrow")}</p>
      <h1 id="end-title" className="mt-3 font-serif text-[2.44rem] leading-tight">
        {title}
      </h1>
      <p className="mx-auto mt-6 max-w-prose text-base-content/80">
        {t("end.summary", { title, count: wordCount })}
      </p>

      <div className="mx-auto mt-12 max-w-sm" aria-live="polite">
        {isArchived ? (
          <>
            <p className="text-base-content/80">{t("end.archived")}</p>
            <button
              type="button"
              className="btn btn-ghost mt-3 gap-2"
              onClick={() => store.update(withArchived(storyId, false))}
            >
              <IconArrowBackUp className="size-5" stroke={1.75} aria-hidden="true" />
              {t("end.unarchive")}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-primary btn-block h-12 gap-2"
              onClick={() => store.update(withArchived(storyId, true))}
            >
              <IconArchive className="size-5" stroke={1.75} aria-hidden="true" />
              {t("end.archive")}
            </button>
            <p className="mt-3 text-sm text-base-content/65">{t("end.archiveHint")}</p>
          </>
        )}
      </div>

      <nav className="mx-auto mt-10 flex max-w-sm flex-col gap-1 border-t border-[var(--color-line)] pt-6">
        <Link
          to={readerPath(storyId, WORD_LIST_SEGMENT)}
          className="btn btn-ghost justify-start gap-3"
        >
          <IconCards className="size-5" stroke={1.75} aria-hidden="true" />
          {t("end.wordList")}
        </Link>
        <Link to={readerPath(storyId, "1")} className="btn btn-ghost justify-start gap-3">
          <IconRotate className="size-5" stroke={1.75} aria-hidden="true" />
          {t("end.restart")}
        </Link>
        <Link to="/" className="btn btn-ghost justify-start gap-3">
          <IconBooks className="size-5" stroke={1.75} aria-hidden="true" />
          {t("end.library")}
        </Link>
      </nav>
    </section>
  );
}
