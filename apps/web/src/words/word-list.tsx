import type { Chapter, VocabularyInline } from "@ai-story/story-schema";
import { useState } from "react";
import { Link } from "react-router";

import { PART_OF_SPEECH_LABELS, t } from "../i18n/messages";
import { chapterTitle } from "../reader/chapter-title";
import { readerPath } from "../reader/reader-location";
import { useWordDetails } from "../reader/word-details-context";
import type { WordGroup, WordListItem } from "./word-groups";

export interface WordListProps {
  readonly storyId: string;
  readonly groups: readonly WordGroup[];
  readonly chapters: readonly Chapter[];
  readonly storyTitle: string;
  readonly notes: readonly string[];
  readonly targetLanguage: string;
}

function WordRow({
  item,
  chapters,
  storyTitle,
  targetLanguage,
  isMeaningHidden,
  onReveal,
}: {
  readonly item: WordListItem;
  readonly chapters: readonly Chapter[];
  readonly storyTitle: string;
  readonly targetLanguage: string;
  readonly isMeaningHidden: boolean;
  readonly onReveal: () => void;
}) {
  const { entry, usage } = item;
  const details = useWordDetails();
  const token: VocabularyInline = {
    type: "vocabulary",
    entryId: entry.id,
    original: usage.originals[0] ?? entry.match[0] ?? entry.target,
    target: entry.target,
    partOfSpeech: entry.partOfSpeech,
  };
  return (
    <li className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[minmax(9rem,14rem)_1fr]">
      <div>
        <button
          type="button"
          lang={targetLanguage}
          className="-mx-1 rounded-field px-1 text-left font-serif text-xl text-base-content decoration-primary decoration-2 underline-offset-4 hover:underline"
          aria-haspopup="dialog"
          onClick={(event) => details.activate(token, event.currentTarget)}
        >
          {entry.target}
        </button>
        {entry.reading === undefined ? null : (
          <p lang={targetLanguage} className="text-sm text-base-content/70">
            {entry.reading}
          </p>
        )}
      </div>
      <div>
        {isMeaningHidden ? (
          <button type="button" className="btn btn-sm btn-ghost -ms-3" onClick={onReveal}>
            {t("words.reveal")}
          </button>
        ) : (
          <>
            <p className="text-base text-base-content">{entry.meaning}</p>
            {item.otherSenses.length === 0 ? null : (
              <ul className="mt-1 space-y-0.5" aria-label={t("word.otherSenses")}>
                {item.otherSenses.map((sense) => (
                  <li
                    key={`${sense.partOfSpeech}:${sense.meaning}`}
                    className="flex items-center gap-2 text-sm text-base-content/75"
                  >
                    <span className="pos-swatch" data-pos={sense.partOfSpeech} aria-hidden="true" />
                    {PART_OF_SPEECH_LABELS[sense.partOfSpeech]}　{sense.meaning}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <p className="mt-1 text-sm text-base-content/70">
          {t("word.original")}：{usage.originals.join("、")}　
          {t("words.occurrences", { count: usage.count })}
          {`　${t("words.firstSeen", { chapter: chapterTitle(chapters, usage.firstChapterIndex, storyTitle) })}`}
        </p>
      </div>
    </li>
  );
}

export function WordList({
  storyId,
  groups,
  chapters,
  storyTitle,
  notes,
  targetLanguage,
}: WordListProps) {
  const [isHidingMeanings, setIsHidingMeanings] = useState(false);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <section aria-labelledby="word-list-title">
      <h1 id="word-list-title" className="font-serif text-title leading-tight font-semibold">
        {t("words.title")}
      </h1>

      {total === 0 ? (
        <p className="mt-6 text-base-content/80">{t("words.none")}</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="text-base-content/80">{t("words.intro", { count: total })}</p>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="toggle toggle-sm toggle-primary"
                checked={isHidingMeanings}
                onChange={(event) => {
                  setIsHidingMeanings(event.target.checked);
                  setRevealed(new Set());
                }}
              />
              {t("words.hideMeanings")}
            </label>
          </div>

          {groups.map((group) => (
            <section
              key={group.partOfSpeech}
              className="mt-10"
              aria-labelledby={`pos-${group.partOfSpeech}`}
            >
              <h2
                id={`pos-${group.partOfSpeech}`}
                className="flex items-center gap-2 text-base font-semibold"
              >
                <span className="pos-swatch" data-pos={group.partOfSpeech} aria-hidden="true" />
                {PART_OF_SPEECH_LABELS[group.partOfSpeech]}
                <span className="font-normal text-base-content/60">{group.items.length}</span>
              </h2>
              <ul className="mt-2 divide-y divide-[var(--color-line)]">
                {group.items.map((item) => (
                  <WordRow
                    key={item.entry.id}
                    item={item}
                    chapters={chapters}
                    storyTitle={storyTitle}
                    targetLanguage={targetLanguage}
                    isMeaningHidden={isHidingMeanings && !revealed.has(item.entry.id)}
                    onReveal={() => setRevealed((current) => new Set(current).add(item.entry.id))}
                  />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {notes.length === 0 ? null : (
        <section className="mt-12" aria-labelledby="word-notes-title">
          <h2 id="word-notes-title" className="text-base font-semibold">
            {t("words.notes")}
          </h2>
          <ul className="mt-3 list-disc space-y-2 ps-6 text-base-content/90">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-16 border-t border-[var(--color-line)] pt-6">
        <Link to={readerPath(storyId, "1")} className="btn btn-ghost">
          {t("words.restart")}
        </Link>
      </div>
    </section>
  );
}
