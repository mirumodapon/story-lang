import type { VocabularyEntry, VocabularyInline } from "@ai-story/story-schema";
import { IconCircleCheckFilled, IconDownload, IconRefresh, type Icon } from "@tabler/icons-react";
import { Link } from "react-router";

import { languageName } from "../i18n/language-name";
import { MESSAGES, t } from "../i18n/messages";
import { useDownloads } from "../offline/download-context";
import type { DownloadState } from "../offline/download-manager";
import { CAN_HOVER_QUERY, useMediaQuery } from "../reader/use-media-query";
import { readerPath } from "../reader/reader-location";
import { VocabularyToken } from "../reader/vocabulary-token";
import { WordDetailsProvider } from "../reader/word-details-context";
import type { ReadingProgress } from "../settings/settings";
import { useSettings } from "../settings/settings-context";
import { useStoryCatalog } from "../stories/story-catalog-context";
import type { StoryEntry } from "../stories/story-entry";

const DEMO_ENTRY: VocabularyEntry = {
  id: "demo-moon",
  match: [t("library.demoOriginal")],
  target: "moon",
  reading: "/muːn/",
  partOfSpeech: "noun",
  meaning: t("library.demoMeaning"),
  examples: [{ text: t("library.demoExample"), translation: t("library.demoExampleTranslation") }],
  caseSensitive: false,
  enabled: true,
};

const DEMO_TOKEN: VocabularyInline = {
  type: "vocabulary",
  entryId: DEMO_ENTRY.id,
  original: t("library.demoOriginal"),
  target: DEMO_ENTRY.target,
  partOfSpeech: DEMO_ENTRY.partOfSpeech,
};

const DEMO_ENTRIES = new Map([[DEMO_ENTRY.id, DEMO_ENTRY]]);

function DemoSentence() {
  const canHover = useMediaQuery(CAN_HOVER_QUERY);
  const [before = "", after = ""] = MESSAGES["library.demo"].split("{word}");
  return (
    <WordDetailsProvider entries={DEMO_ENTRIES} targetLanguage="en">
      <p
        className="font-serif text-[1.95rem] leading-snug text-base-content sm:text-[2.44rem]"
        lang="zh-TW"
      >
        {before}
        <VocabularyToken token={DEMO_TOKEN} language="en" />
        {after}
      </p>
      <p className="mt-4 text-sm text-base-content/70">
        {canHover ? t("library.demoHint") : t("library.demoHintTouch")}
      </p>
    </WordDetailsProvider>
  );
}

function progressLabel(progress: ReadingProgress | undefined): string {
  if (progress === undefined) return t("library.notStarted");
  if (progress.chapterIndex >= progress.chapterCount) return t("library.finished");
  return t("library.reading", { chapter: progress.chapterIndex + 1 });
}

function downloadLabels(state: DownloadState | undefined): string[] {
  if (state === undefined) return [];
  if (state.kind === "failed") return [t("library.downloadFailed")];
  if (state.status === "downloaded") return [t("library.downloaded")];
  if (state.status === "outdated") return [t("library.outdated")];
  return [];
}

function DownloadButton({
  story,
  state,
  confirm,
}: {
  readonly story: StoryEntry;
  readonly state: DownloadState | undefined;
  readonly confirm: (message: string) => boolean;
}) {
  const downloads = useDownloads();
  if (downloads === null) return null;
  const { title } = story.config;
  const status = state?.status ?? "none";
  const className =
    "btn btn-ghost btn-circle btn-xs absolute top-3 right-0 text-base-content/55 before:absolute before:-inset-2 before:content-['']";
  if (state?.kind === "working") {
    return (
      <button
        type="button"
        className={className}
        disabled
        aria-label={t("library.downloading", { title })}
      >
        <span className="loading loading-spinner loading-xs" aria-hidden="true" />
      </button>
    );
  }
  const actions: Record<typeof status, { label: string; icon: Icon; run: () => void }> = {
    none: {
      label: t("library.download", { title }),
      icon: IconDownload,
      run: () => void downloads.manager.download(story.id),
    },
    outdated: {
      label: t("library.update", { title }),
      icon: IconRefresh,
      run: () => void downloads.manager.download(story.id),
    },
    downloaded: {
      label: t("library.removeDownload", { title }),
      icon: IconCircleCheckFilled,
      run: () => {
        if (confirm(t("library.confirmRemove", { title }))) void downloads.manager.remove(story.id);
      },
    },
  };
  const { label, icon: ActionIcon, run } = actions[status];
  return (
    <button
      type="button"
      className={`${className} ${status === "downloaded" ? "!text-success" : ""}`}
      aria-label={label}
      title={label}
      onClick={run}
    >
      <ActionIcon className="size-4" stroke={2} aria-hidden="true" />
    </button>
  );
}

function StoryRow({
  story,
  progress,
  download,
  confirm,
}: {
  readonly story: StoryEntry;
  readonly progress: ReadingProgress | undefined;
  readonly download: DownloadState | undefined;
  readonly confirm: (message: string) => boolean;
}) {
  const { config } = story;
  const details = [
    t("library.languages", {
      source: languageName(config.sourceLanguage),
      target: languageName(config.targetLanguage),
    }),
    t("library.wordCount", { count: config.vocabulary.length }),
    progressLabel(progress),
    ...(story.origin === "imported" ? [t("library.imported")] : downloadLabels(download)),
  ];
  return (
    <li className="relative">
      <Link
        to={readerPath(story.id)}
        className={`group -mx-4 block rounded-box px-4 py-5 hover:bg-base-200 focus-visible:bg-base-200 ${story.origin === "bundled" ? "pe-10" : ""}`}
      >
        <span className="block font-serif text-[1.56rem] leading-snug text-base-content decoration-primary decoration-2 underline-offset-4 group-hover:underline">
          {config.title}
        </span>
        {config.description === undefined ? null : (
          <span className="mt-1 block text-base-content/80">{config.description}</span>
        )}
        <span className="mt-2 block text-sm text-base-content/65">{details.join("　")}</span>
      </Link>
      {story.origin === "bundled" ? (
        <DownloadButton story={story} state={download} confirm={confirm} />
      ) : null}
    </li>
  );
}

export function LibraryPage({
  confirm = (message) => window.confirm(message),
}: {
  readonly confirm?: (message: string) => boolean;
}) {
  const { stories } = useStoryCatalog();
  const { progress } = useSettings();
  const downloads = useDownloads();

  return (
    <main className="mx-auto max-w-3xl px-6 pb-24">
      <section className="py-12 sm:py-24" aria-label={t("appName")}>
        <DemoSentence />
      </section>

      <section aria-labelledby="library-title">
        <h1 id="library-title" className="text-sm font-semibold text-base-content/70">
          {t("nav.library")}
        </h1>
        {stories.length === 0 ? (
          <p className="mt-4 max-w-prose text-base-content/80">{t("library.empty")}</p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--color-line)]">
            {stories.map((story) => (
              <StoryRow
                key={story.id}
                story={story}
                progress={progress[story.id]}
                download={downloads?.snapshot[story.id]}
                confirm={confirm}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
