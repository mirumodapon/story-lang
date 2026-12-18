import { applyVocabulary, collectVocabularyUsage } from "@ai-story/replacer";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router";

import { t } from "../i18n/messages";
import { READING_BLOCKS_ATTRIBUTE } from "../session/page-scroll";
import { effectiveVocabulary } from "../settings/effective-vocabulary";
import { withProgress } from "../settings/settings-actions";
import { useSettings, useSettingsStore } from "../settings/settings-context";
import { useStoryCatalog } from "../stories/story-catalog-context";
import type { StoryEntry } from "../stories/story-entry";
import { useStoryDocument } from "../stories/use-story-document";
import { groupWords } from "../words/word-groups";
import { WordList } from "../words/word-list";
import { BlockContent } from "./block-content";
import { ChapterPager } from "./chapter-pager";
import { chapterTitle } from "./chapter-title";
import { ContentsDrawer } from "./contents-drawer";
import {
  locationFromProgress,
  parseReaderLocation,
  progressIndex,
  readerPath,
} from "./reader-location";
import { useReadingPosition } from "./use-reading-position";
import { WordDetailsProvider } from "./word-details-context";

function StatusMessage({ children }: { readonly children: string }) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <p className="text-base-content/80">{children}</p>
      <Link to="/" className="btn btn-ghost mt-6 -ms-4">
        {t("reader.backToLibrary")}
      </Link>
    </main>
  );
}

function StoryReader({
  story,
  segment,
}: {
  readonly story: StoryEntry;
  readonly segment: string | undefined;
}) {
  const state = useStoryDocument(story);
  const settings = useSettings();
  const store = useSettingsStore();
  const [isContentsOpen, setIsContentsOpen] = useState(false);
  const { config } = story;

  const entries = useMemo(
    () => effectiveVocabulary(config.vocabulary, settings.vocabularyOverrides[story.id]),
    [config.vocabulary, settings.vocabularyOverrides, story.id],
  );
  const entriesById = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const document = useMemo(
    () => (state.status === "ready" ? applyVocabulary(state.document, entries) : undefined),
    [state, entries],
  );
  const chapterCount = document?.chapters.length ?? 0;
  const location = document === undefined ? undefined : parseReaderLocation(segment, chapterCount);

  const progressValue = location === undefined ? undefined : progressIndex(location, chapterCount);

  useEffect(() => {
    if (progressValue === undefined) return;
    store.update(withProgress(story.id, progressValue, chapterCount));
  }, [store, story.id, progressValue, chapterCount]);

  useReadingPosition(store, story.id, location?.kind === "chapter" ? location.index : undefined);

  if (state.status === "loading") return <StatusMessage>{t("reader.loading")}</StatusMessage>;
  if (state.status === "failed") {
    return <StatusMessage>{t("reader.loadFailed", { reason: state.reason })}</StatusMessage>;
  }
  if (document === undefined || chapterCount === 0)
    return <StatusMessage>{t("reader.emptyStory")}</StatusMessage>;
  if (location === undefined) {
    return (
      <Navigate
        replace
        to={readerPath(
          story.id,
          locationFromProgress(settings.progress[story.id]?.chapterIndex, chapterCount),
        )}
      />
    );
  }

  const progress = (progressIndex(location, chapterCount) + 1) / (chapterCount + 1);
  const chapter = location.kind === "chapter" ? document.chapters[location.index] : undefined;

  return (
    <WordDetailsProvider entries={entriesById} targetLanguage={config.targetLanguage}>
      <header className="sticky top-0 z-30 border-b border-[var(--color-line)] bg-base-100/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          <Link to="/" className="btn btn-ghost btn-sm">
            {t("nav.library")}
          </Link>
          <p className="min-w-0 flex-1 truncate text-center font-serif">{config.title}</p>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setIsContentsOpen(true)}
          >
            {t("nav.contents")}
          </button>
        </div>
        <div
          className="h-0.5 bg-primary transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${progress * 100}%` }}
          role="progressbar"
          aria-label={t("reader.progress", {
            current: Math.min(progressIndex(location, chapterCount) + 1, chapterCount),
            total: chapterCount,
          })}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        />
      </header>

      <main className="px-6 pt-12 pb-24 sm:pt-16">
        <div className="mx-auto story-prose">
          {chapter === undefined || location.kind !== "chapter" ? (
            <WordList
              storyId={story.id}
              groups={groupWords(entries, collectVocabularyUsage(document))}
              chapters={document.chapters}
              storyTitle={config.title}
              notes={config.notes}
              targetLanguage={config.targetLanguage}
            />
          ) : (
            <article lang={config.sourceLanguage}>
              <h1 className="mb-10 text-[1.95rem] leading-tight font-semibold">
                {chapterTitle(document.chapters, location.index, config.title)}
              </h1>
              <div className="space-y-[1em]" {...{ [READING_BLOCKS_ATTRIBUTE]: "" }}>
                <BlockContent blocks={chapter.blocks} targetLanguage={config.targetLanguage} />
              </div>
              <ChapterPager storyId={story.id} index={location.index} chapterCount={chapterCount} />
            </article>
          )}
        </div>
      </main>

      {isContentsOpen ? (
        <ContentsDrawer
          storyId={story.id}
          storyTitle={config.title}
          chapters={document.chapters}
          location={location}
          onClose={() => setIsContentsOpen(false)}
        />
      ) : null}
    </WordDetailsProvider>
  );
}

export function ReaderPage() {
  const { storyId, chapter } = useParams();
  const { stories, isLoading } = useStoryCatalog();
  const story = stories.find((candidate) => candidate.id === storyId);
  if (story === undefined) {
    return <StatusMessage>{isLoading ? t("reader.loading") : t("reader.notFound")}</StatusMessage>;
  }
  return <StoryReader key={story.id} story={story} segment={chapter} />;
}
