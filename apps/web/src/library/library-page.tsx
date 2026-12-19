import type { VocabularyEntry, VocabularyInline } from "@ai-story/story-schema";
import {
  IconArchive,
  IconArchiveOff,
  IconDotsVertical,
  IconDownload,
  IconInfoCircle,
  IconLoader2,
  IconRefresh,
  IconTrash,
  type Icon,
} from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

import { languageName } from "../i18n/language-name";
import { MESSAGES, t } from "../i18n/messages";
import { useDownloads } from "../offline/download-context";
import type { DownloadState } from "../offline/download-manager";
import { CAN_HOVER_QUERY, useMediaQuery } from "../reader/use-media-query";
import { readerPath } from "../reader/reader-location";
import { VocabularyToken } from "../reader/vocabulary-token";
import { WordDetailsProvider } from "../reader/word-details-context";
import type { LibrarySort, ReadingProgress } from "../settings/settings";
import { withArchived, withLibrarySort } from "../settings/settings-actions";
import { useSettings, useSettingsStore } from "../settings/settings-context";
import { savedPercent } from "../reader/reading-percent";
import { useStoryCatalog } from "../stories/story-catalog-context";
import type { StoryEntry } from "../stories/story-entry";
import { sortStories } from "./sort-stories";
import { StoryInfoDialog } from "./story-info-dialog";

const DEMO_ENTRY: VocabularyEntry = {
  id: "demo-moon",
  match: [t("library.demoOriginal")],
  target: "moon",
  reading: "/muːn/",
  partOfSpeech: "noun",
  meaning: t("library.demoMeaning"),
  examples: [{ text: t("library.demoExample"), translation: t("library.demoExampleTranslation") }],
  otherSenses: [],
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
        className="font-serif text-title leading-snug text-base-content sm:text-display"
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
  const percent = savedPercent(progress);
  if (percent >= 100) return t("library.finished");
  return t("library.reading", { percent });
}

function downloadLabels(state: DownloadState | undefined): string[] {
  if (state === undefined) return [];
  if (state.kind === "failed") return [t("library.downloadFailed")];
  if (state.status === "downloaded") return [t("library.downloaded")];
  if (state.status === "outdated") return [t("library.outdated")];
  return [];
}

interface MenuAction {
  readonly label: string;
  readonly icon: Icon;
  readonly run?: () => void;
}

function downloadAction(
  story: StoryEntry,
  state: DownloadState | undefined,
  downloads: ReturnType<typeof useDownloads>,
  confirm: (message: string) => boolean,
): MenuAction | undefined {
  if (downloads === null || story.origin !== "bundled") return undefined;
  if (state?.kind === "working") return { label: t("library.menuDownloading"), icon: IconLoader2 };
  const download = () => void downloads.manager.download(story.id);
  switch (state?.status ?? "none") {
    case "downloaded": {
      return {
        label: t("library.menuRemoveDownload"),
        icon: IconTrash,
        run: () => {
          const title = story.config.title;
          if (confirm(t("library.confirmRemove", { title }))) {
            void downloads.manager.remove(story.id);
          }
        },
      };
    }
    case "outdated": {
      return { label: t("library.menuUpdate"), icon: IconRefresh, run: download };
    }
    default: {
      return { label: t("library.menuDownload"), icon: IconDownload, run: download };
    }
  }
}

function StoryMenu({
  title,
  actions,
}: {
  readonly title: string;
  readonly actions: readonly MenuAction[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent): void => {
      if (!container.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={container} className="absolute top-3 right-0">
      <button
        type="button"
        className="btn btn-ghost btn-circle btn-xs text-base-content/55 before:absolute before:-inset-2 before:content-['']"
        aria-label={t("library.menu", { title })}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((open) => !open)}
      >
        <IconDotsVertical className="size-4" stroke={2} aria-hidden="true" />
      </button>
      {isOpen ? (
        <ul
          id={menuId}
          role="menu"
          aria-label={t("library.menu", { title })}
          className="menu absolute top-full right-0 z-20 mt-1 w-52 rounded-box border border-[var(--color-line)] bg-base-100 p-1.5 shadow-lg"
        >
          {actions.map(({ label, icon: ActionIcon, run }) => (
            <li key={label} role="none">
              <button
                type="button"
                role="menuitem"
                className="gap-3 py-2.5"
                disabled={run === undefined}
                aria-disabled={run === undefined}
                onClick={() => {
                  setIsOpen(false);
                  run?.();
                }}
              >
                <ActionIcon
                  className={`size-4 ${run === undefined ? "animate-spin" : ""}`}
                  stroke={1.75}
                  aria-hidden="true"
                />
                {label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function StoryRow({
  story,
  progress,
  lastRead,
  download,
  isArchived,
  confirm,
}: {
  readonly story: StoryEntry;
  readonly progress: ReadingProgress | undefined;
  readonly lastRead: number | undefined;
  readonly download: DownloadState | undefined;
  readonly isArchived: boolean;
  readonly confirm: (message: string) => boolean;
}) {
  const store = useSettingsStore();
  const downloads = useDownloads();
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const { config } = story;
  const percent = progress === undefined ? 0 : savedPercent(progress);
  const details = [
    t("library.languages", {
      source: languageName(config.sourceLanguage),
      target: languageName(config.targetLanguage),
    }),
    t("library.wordCount", { count: config.vocabulary.length }),
    progressLabel(progress),
    ...(story.origin === "imported" ? [t("library.imported")] : downloadLabels(download)),
  ];
  const offline = downloadAction(story, download, downloads, confirm);
  const actions: MenuAction[] = [
    { label: t("library.menuInfo"), icon: IconInfoCircle, run: () => setIsInfoOpen(true) },
    ...(offline === undefined ? [] : [offline]),
    isArchived
      ? {
          label: t("library.menuUnarchive"),
          icon: IconArchiveOff,
          run: () => store.update(withArchived(story.id, false)),
        }
      : {
          label: t("library.menuArchive"),
          icon: IconArchive,
          run: () => store.update(withArchived(story.id, true)),
        },
  ];
  return (
    <li className="relative">
      <Link
        to={readerPath(story.id)}
        className="group -mx-4 block rounded-box py-5 ps-4 pe-10 hover:bg-base-200 focus-visible:bg-base-200"
      >
        <span className="block font-serif text-heading leading-snug text-base-content decoration-primary decoration-2 underline-offset-4 group-hover:underline">
          {config.title}
        </span>
        {config.description === undefined ? null : (
          <span className="mt-1 block text-base-content/80">{config.description}</span>
        )}
        <span className="mt-2 block text-sm text-base-content/65">{details.join("　")}</span>
        {progress === undefined ? null : (
          <span className="mt-3 block h-1 w-40 max-w-full overflow-hidden rounded-full bg-base-300">
            <span className="block h-full bg-primary" style={{ width: `${percent}%` }} />
          </span>
        )}
      </Link>
      <StoryMenu title={config.title} actions={actions} />
      {isInfoOpen ? (
        <StoryInfoDialog
          story={story}
          progress={progressLabel(progress)}
          lastRead={lastRead}
          onClose={() => setIsInfoOpen(false)}
        />
      ) : null}
    </li>
  );
}

function ShelfTabs({ archivedCount }: { readonly archivedCount: number }) {
  const { pathname } = useLocation();
  const shelves = [
    { to: "/", label: t("library.shelfReading") },
    {
      to: "/archive",
      label:
        archivedCount === 0
          ? t("library.shelfArchived")
          : `${t("library.shelfArchived")} ${archivedCount}`,
    },
  ];
  return (
    <nav aria-label={t("library.shelves")} className="flex gap-1">
      {shelves.map(({ to, label }) => (
        <Link
          key={to}
          to={to}
          aria-current={pathname === to ? "page" : undefined}
          className="rounded-field px-3 py-1.5 text-sm font-semibold text-base-content/60 hover:bg-base-200 aria-[current=page]:bg-base-200 aria-[current=page]:text-base-content"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

const SORT_LABELS: Record<LibrarySort, string> = {
  published: t("library.sortPublished"),
  lastRead: t("library.sortLastRead"),
};

function SortSelect() {
  const store = useSettingsStore();
  const { librarySort } = useSettings();
  return (
    <label className="flex items-center gap-2 text-sm text-base-content/60">
      {t("library.sort")}
      <select
        className="select select-ghost select-sm w-auto font-semibold text-base-content"
        value={librarySort}
        onChange={(event) => store.update(withLibrarySort(event.target.value as LibrarySort))}
      >
        {Object.entries(SORT_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function LibraryPage({
  shelf = "reading",
  confirm = (message) => window.confirm(message),
}: {
  readonly shelf?: "reading" | "archived";
  readonly confirm?: (message: string) => boolean;
}) {
  const { stories } = useStoryCatalog();
  const { progress, archived, lastRead, librarySort } = useSettings();
  const downloads = useDownloads();
  const archivedIds = new Set(archived);
  const isArchivedShelf = shelf === "archived";
  const shown = sortStories(
    stories.filter((story) => archivedIds.has(story.id) === isArchivedShelf),
    librarySort,
    lastRead,
  );
  const archivedCount = stories.filter((story) => archivedIds.has(story.id)).length;
  const emptyMessage = isArchivedShelf
    ? t("library.archivedEmpty")
    : stories.length === 0
      ? t("library.empty")
      : t("library.allArchived");

  return (
    <main className="mx-auto max-w-3xl px-6 pb-24">
      {isArchivedShelf ? (
        <div className="pt-6 sm:pt-12" />
      ) : (
        <section className="py-12 sm:py-24" aria-label={t("appName")}>
          <DemoSentence />
        </section>
      )}

      <section aria-labelledby="library-title">
        <h1 id="library-title" className="sr-only">
          {isArchivedShelf ? t("library.shelfArchived") : t("nav.library")}
        </h1>
        <div className="-ms-3 flex flex-wrap items-center justify-between gap-2">
          <ShelfTabs archivedCount={archivedCount} />
          <SortSelect />
        </div>
        {shown.length === 0 ? (
          <p className="mt-4 max-w-prose text-base-content/80">{emptyMessage}</p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--color-line)]">
            {shown.map((story) => (
              <StoryRow
                key={story.id}
                story={story}
                progress={progress[story.id]}
                lastRead={lastRead[story.id]}
                download={downloads?.snapshot[story.id]}
                isArchived={archivedIds.has(story.id)}
                confirm={confirm}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
