import type { VocabularyEntry } from "@ai-story/story-schema";

import { PART_OF_SPEECH_LABELS, t } from "../i18n/messages";
import { canSpeak, speak } from "./speak";

export interface WordCardProps {
  readonly entry: VocabularyEntry;
  readonly original: string;
  readonly targetLanguage: string;
  readonly titleId?: string;
}

function SpeakerIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z" strokeLinejoin="round" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" strokeLinecap="round" />
    </svg>
  );
}

export function WordCard({ entry, original, targetLanguage, titleId }: WordCardProps) {
  return (
    <div className="text-left">
      <div className="flex items-start gap-3">
        <div className="min-w-0">
          <p
            id={titleId}
            lang={targetLanguage}
            className="font-serif text-2xl leading-tight text-base-content"
          >
            {entry.target}
          </p>
          {entry.reading === undefined ? null : (
            <p lang={targetLanguage} className="mt-0.5 text-sm text-base-content/70">
              {entry.reading}
            </p>
          )}
        </div>
        {canSpeak() ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-square ms-auto shrink-0"
            aria-label={t("word.speak", { word: entry.target })}
            onClick={() => speak(entry.target, targetLanguage)}
          >
            <SpeakerIcon />
          </button>
        ) : null}
      </div>

      <p className="mt-3 flex items-center gap-2 text-sm text-base-content/80">
        <span className="pos-swatch" data-pos={entry.partOfSpeech} aria-hidden="true" />
        {PART_OF_SPEECH_LABELS[entry.partOfSpeech]}
      </p>
      <p className="mt-1 text-base text-base-content">{entry.meaning}</p>
      <p className="mt-1 text-sm text-base-content/70">
        {t("word.original")}：{original}
      </p>

      {entry.examples.length === 0 ? null : (
        <ul className="mt-4 space-y-3" aria-label={t("word.examples")}>
          {entry.examples.map((example) => (
            <li key={example.text} className="border-s-2 border-base-content/15 ps-3">
              <p lang={targetLanguage} className="font-serif text-base text-base-content">
                {example.text}
              </p>
              {example.translation === undefined ? null : (
                <p className="mt-0.5 text-sm text-base-content/70">{example.translation}</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {entry.note === undefined ? null : (
        <p className="mt-4 text-sm text-base-content/80">
          {t("word.note")}：{entry.note}
        </p>
      )}
    </div>
  );
}
