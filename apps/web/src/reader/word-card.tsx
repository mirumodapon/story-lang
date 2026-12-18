import type { VocabularyEntry, VocabularySense } from "@ai-story/story-schema";

import { PART_OF_SPEECH_LABELS, t } from "../i18n/messages";
import { SpeakButton } from "./speak-button";

export interface WordCardProps {
  readonly entry: VocabularyEntry;
  readonly original: string;
  readonly targetLanguage: string;
  readonly titleId?: string;
  /** Other parts of speech or meanings of the word, listed below the one used here. */
  readonly otherSenses?: readonly VocabularySense[];
}

function Headword({
  entry,
  language,
  titleId,
}: {
  readonly entry: VocabularyEntry;
  readonly language: string;
  readonly titleId: string | undefined;
}) {
  return (
    <span
      id={titleId}
      lang={language}
      className="block min-w-0 font-serif text-2xl leading-tight text-base-content"
    >
      {entry.target}
    </span>
  );
}

function ExampleText({ text, language }: { readonly text: string; readonly language: string }) {
  return (
    <span lang={language} className="block font-serif text-base text-base-content">
      {text}
    </span>
  );
}

function OtherSenses({
  senses,
  targetLanguage,
}: {
  readonly senses: readonly VocabularySense[];
  readonly targetLanguage: string;
}) {
  return (
    <section
      className="mt-4 border-t border-[var(--color-line)] pt-3"
      aria-label={t("word.otherSenses")}
    >
      <h3 className="text-xs font-semibold text-base-content/60">{t("word.otherSenses")}</h3>
      <ul className="mt-2 space-y-2.5">
        {senses.map((sense) => (
          <li key={`${sense.partOfSpeech}:${sense.meaning}`}>
            <p className="flex items-center gap-2 text-sm text-base-content/80">
              <span className="pos-swatch" data-pos={sense.partOfSpeech} aria-hidden="true" />
              {PART_OF_SPEECH_LABELS[sense.partOfSpeech]}
              <span className="text-base-content">{sense.meaning}</span>
            </p>
            {sense.examples.slice(0, 1).map((example) => (
              <p key={example.text} className="mt-0.5 ps-4 text-sm text-base-content/70">
                <span lang={targetLanguage} className="font-serif">
                  {example.text}
                </span>
                {example.translation === undefined ? null : `　${example.translation}`}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function WordCard({
  entry,
  original,
  targetLanguage,
  titleId,
  otherSenses = [],
}: WordCardProps) {
  return (
    <div className="text-left">
      <div>
        <SpeakButton
          text={entry.target}
          language={targetLanguage}
          label={t("word.speak", { word: entry.target })}
          className="speak-target -mx-2 -my-1 flex max-w-full items-center gap-2 rounded-field px-2 py-1 text-left"
          fallback={<Headword entry={entry} language={targetLanguage} titleId={titleId} />}
        >
          <Headword entry={entry} language={targetLanguage} titleId={titleId} />
        </SpeakButton>
        {entry.reading === undefined ? null : (
          <p lang={targetLanguage} className="mt-0.5 text-sm text-base-content/70">
            {entry.reading}
          </p>
        )}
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
              <SpeakButton
                text={example.text}
                language={targetLanguage}
                label={t("word.speakExample", { sentence: example.text })}
                className="speak-target -mx-2 flex w-[calc(100%+1rem)] items-start justify-between gap-2 rounded-field px-2 py-0.5 text-left"
                fallback={<ExampleText text={example.text} language={targetLanguage} />}
              >
                <ExampleText text={example.text} language={targetLanguage} />
              </SpeakButton>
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

      {otherSenses.length === 0 ? null : (
        <OtherSenses senses={otherSenses} targetLanguage={targetLanguage} />
      )}
    </div>
  );
}
