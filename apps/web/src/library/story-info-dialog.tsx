import { useEffect, useId, useRef } from "react";

import { languageName } from "../i18n/language-name";
import { t } from "../i18n/messages";
import type { StoryEntry } from "../stories/story-entry";
import { formatPublished } from "./format-published";

const lastReadFormat = new Intl.DateTimeFormat("zh-TW", { dateStyle: "long", timeStyle: "short" });

export function StoryInfoDialog({
  story,
  progress,
  lastRead,
  onClose,
}: {
  readonly story: StoryEntry;
  readonly progress: string;
  readonly lastRead: number | undefined;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { config } = story;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog !== null && !dialog.open) dialog.showModal();
  }, []);

  const rows: { label: string; value: string | undefined }[] = [
    { label: t("library.infoAuthor"), value: config.author },
    {
      label: t("library.infoPublished"),
      value: config.published === undefined ? undefined : formatPublished(config.published),
    },
    {
      label: t("library.infoLanguages"),
      value: t("library.languages", {
        source: languageName(config.sourceLanguage),
        target: languageName(config.targetLanguage),
      }),
    },
    {
      label: t("library.infoWords"),
      value: t("library.infoWordCount", { count: config.vocabulary.length }),
    },
    {
      label: t("library.infoSource"),
      value: story.origin === "imported" ? t("library.imported") : t("library.infoBundled"),
    },
    { label: t("library.infoProgress"), value: progress },
    {
      label: t("library.infoLastRead"),
      value: lastRead === undefined ? undefined : lastReadFormat.format(lastRead),
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className="modal-box bg-[var(--color-popup)] pb-8">
        <h2 id={titleId} className="font-serif text-heading leading-snug">
          {config.title}
        </h2>
        {config.description === undefined ? null : (
          <p className="mt-2 text-base-content/80">{config.description}</p>
        )}
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          {rows.map(({ label, value }) =>
            value === undefined ? null : (
              <div key={label} className="contents">
                <dt className="text-base-content/65">{label}</dt>
                <dd>{value}</dd>
              </div>
            ),
          )}
        </dl>
        <div className="modal-action">
          <form method="dialog">
            <button type="submit" className="btn btn-ghost">
              {t("library.infoClose")}
            </button>
          </form>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit" tabIndex={-1}>
          {t("library.infoClose")}
        </button>
      </form>
    </dialog>
  );
}
