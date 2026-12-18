import { applyVocabulary, collectVocabularyUsage } from "@ai-story/replacer";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router";

import { t } from "../i18n/messages";
import { READING_BLOCKS_ATTRIBUTE } from "../session/page-scroll";
import type { ReadingPosition } from "../settings/settings";
import {
  withProgress,
  withReadingPercent,
  withReadingPosition,
} from "../settings/settings-actions";
import { chapterBlockCounts, readingPercent } from "./reading-percent";
import { EndPage } from "./end-page";
import { ShowOriginalContext } from "./show-original-context";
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
import { PagedChapter } from "./paged-chapter";
import {
  segmentAfterChapter,
  locationFromProgress,
  parseReaderLocation,
  progressIndex,
  readerPath,
} from "./reader-location";
import { ReaderBottomBar, ReaderTopBar } from "./reader-toolbars";
import { useChromeVisibility } from "./use-chrome-visibility";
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
  const [showOriginal, setShowOriginal] = useState(false);
  const { config } = story;

  const entries = config.vocabulary;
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

  const blockCounts = useMemo(
    () => (document === undefined ? [] : chapterBlockCounts(document)),
    [document],
  );
  const saved = settings.progress[story.id];
  const percent =
    progressValue === undefined
      ? undefined
      : readingPercent(
          blockCounts,
          progressValue,
          saved?.chapterIndex === progressValue ? saved.position?.blockIndex : undefined,
        );

  useEffect(() => {
    if (percent === undefined) return;
    store.update(withReadingPercent(story.id, percent));
  }, [store, story.id, percent]);

  const chapterIndex = location?.kind === "chapter" ? location.index : undefined;
  const isPaged = settings.readingMode === "paged" && chapterIndex !== undefined;
  useReadingPosition(store, story.id, isPaged ? undefined : chapterIndex);
  const chrome = useChromeVisibility(segment ?? "");
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const startAtEnd =
    typeof routerLocation.state === "object" &&
    routerLocation.state !== null &&
    "startAtEnd" in routerLocation.state &&
    routerLocation.state.startAtEnd === true;
  const [pageInfo, setPageInfo] = useState<{
    key: string;
    current: number;
    total: number;
  }>();

  const onPageInfo = (info: { readonly current: number; readonly total: number }): void =>
    setPageInfo({ key: segment ?? "", ...info });
  const onPositionChange = (position: ReadingPosition): void => {
    if (chapterIndex !== undefined) {
      store.update(withReadingPosition(story.id, chapterIndex, position));
    }
  };
  const onLeave = (direction: "previousChapter" | "nextChapter"): void => {
    if (chapterIndex === undefined) return;
    if (direction === "nextChapter") {
      void navigate(readerPath(story.id, segmentAfterChapter(chapterIndex, chapterCount)));
    } else if (chapterIndex > 0) {
      void navigate(readerPath(story.id, String(chapterIndex)), { state: { startAtEnd: true } });
    }
  };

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

  const progress = (percent ?? 0) / 100;
  const progressLabel =
    location.kind === "chapter"
      ? t("reader.progress", { current: location.index + 1, total: chapterCount })
      : location.kind === "words"
        ? t("reader.toWordList")
        : t("reader.finished");
  const chapter = location.kind === "chapter" ? document.chapters[location.index] : undefined;
  const savedProgress = settings.progress[story.id];
  const barLabel =
    isPaged && location.kind === "chapter" && pageInfo?.key === (segment ?? "")
      ? t("reader.pageProgress", {
          chapter: location.index + 1,
          current: pageInfo.current,
          total: pageInfo.total,
        })
      : progressLabel;

  return (
    <WordDetailsProvider entries={entriesById} targetLanguage={config.targetLanguage}>
      <ReaderTopBar
        title={config.title}
        progress={progress}
        progressLabel={progressLabel}
        isVisible={chrome.isVisible}
        showOriginal={showOriginal}
        onToggleOriginal={() => setShowOriginal((value) => !value)}
        onOpenContents={() => setIsContentsOpen(true)}
      />

      <ShowOriginalContext value={showOriginal}>
        {isPaged && chapter !== undefined && location.kind === "chapter" ? (
          <main>
            <PagedChapter
              key={`${location.index}:${showOriginal ? "original" : "mixed"}`}
              title={chapterTitle(document.chapters, location.index, config.title)}
              blocks={chapter.blocks}
              sourceLanguage={config.sourceLanguage}
              targetLanguage={config.targetLanguage}
              initialPosition={
                savedProgress?.chapterIndex === location.index ? savedProgress.position : undefined
              }
              startAtEnd={startAtEnd}
              canHover={chrome.canHover}
              onTurn={chrome.hide}
              onToggleChrome={chrome.toggle}
              onLeave={onLeave}
              onPositionChange={onPositionChange}
              onPageInfo={onPageInfo}
            />
          </main>
        ) : (
          /* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- touch-only shortcut; every toolbar action is also reachable by keyboard */
          <main className="px-6 pt-26 pb-32 sm:pt-30" onClick={chrome.onContentClick}>
            <div className="mx-auto story-prose">
              {location.kind === "end" ? (
                <EndPage
                  storyId={story.id}
                  title={config.title}
                  wordCount={collectVocabularyUsage(document).length}
                />
              ) : chapter === undefined || location.kind !== "chapter" ? (
                <WordList
                  storyId={story.id}
                  groups={groupWords(
                    entries,
                    collectVocabularyUsage(document),
                    config.targetLanguage,
                  )}
                  chapters={document.chapters}
                  storyTitle={config.title}
                  notes={config.notes}
                  targetLanguage={config.targetLanguage}
                />
              ) : (
                <article lang={config.sourceLanguage}>
                  <h1 className="mb-10 text-title leading-tight font-semibold">
                    {chapterTitle(document.chapters, location.index, config.title)}
                  </h1>
                  <div className="space-y-[1em]" {...{ [READING_BLOCKS_ATTRIBUTE]: "" }}>
                    <BlockContent blocks={chapter.blocks} targetLanguage={config.targetLanguage} />
                  </div>
                  <ChapterPager
                    storyId={story.id}
                    index={location.index}
                    chapterCount={chapterCount}
                  />
                </article>
              )}
            </div>
          </main>
        )}
      </ShowOriginalContext>

      <ReaderBottomBar
        storyId={story.id}
        location={location}
        chapterCount={chapterCount}
        label={barLabel}
        isVisible={chrome.isVisible}
        onOpenContents={() => setIsContentsOpen(true)}
      />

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
