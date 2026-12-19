import type {
  LibrarySort,
  ReadingMode,
  ReadingPosition,
  Settings,
  ThemePreference,
} from "./settings";

export function withTheme(theme: ThemePreference) {
  return (settings: Settings): Settings => ({ ...settings, theme });
}

export function withColorByPartOfSpeech(isEnabled: boolean) {
  return (settings: Settings): Settings => ({ ...settings, colorByPartOfSpeech: isEnabled });
}

export function withReadingMode(readingMode: ReadingMode) {
  return (settings: Settings): Settings => ({ ...settings, readingMode });
}

export function withProgress(storyId: string, chapterIndex: number, chapterCount: number) {
  return (settings: Settings): Settings => {
    const current = settings.progress[storyId];
    if (current?.chapterIndex === chapterIndex && current.chapterCount === chapterCount) {
      return settings;
    }
    return {
      ...settings,
      progress: { ...settings.progress, [storyId]: { chapterIndex, chapterCount } },
    };
  };
}

export function withReadingPosition(
  storyId: string,
  chapterIndex: number,
  position: ReadingPosition,
) {
  return (settings: Settings): Settings => {
    const current = settings.progress[storyId];
    if (current?.chapterIndex !== chapterIndex) return settings;
    if (
      current.position?.blockIndex === position.blockIndex &&
      current.position.offsetPx === position.offsetPx
    ) {
      return settings;
    }
    return {
      ...settings,
      progress: { ...settings.progress, [storyId]: { ...current, position } },
    };
  };
}

export function withReadingPercent(storyId: string, percent: number) {
  return (settings: Settings): Settings => {
    const current = settings.progress[storyId];
    if (current === undefined || current.percent === percent) return settings;
    return {
      ...settings,
      progress: { ...settings.progress, [storyId]: { ...current, percent } },
    };
  };
}

export function withLibrarySort(librarySort: LibrarySort) {
  return (settings: Settings): Settings => ({ ...settings, librarySort });
}

export function withLastRead(storyId: string, at: number) {
  return (settings: Settings): Settings =>
    settings.lastRead[storyId] === at
      ? settings
      : { ...settings, lastRead: { ...settings.lastRead, [storyId]: at } };
}

export function withArchived(storyId: string, isArchived: boolean) {
  return (settings: Settings): Settings => {
    if (settings.archived.includes(storyId) === isArchived) return settings;
    const others = settings.archived.filter((id) => id !== storyId);
    return { ...settings, archived: isArchived ? [storyId, ...others] : others };
  };
}

export function withoutStory(storyId: string) {
  return (settings: Settings): Settings => {
    const { [storyId]: _progress, ...progress } = settings.progress;
    const { [storyId]: _lastRead, ...lastRead } = settings.lastRead;
    return {
      ...settings,
      progress,
      lastRead,
      archived: settings.archived.filter((id) => id !== storyId),
    };
  };
}

/** Drops progress, archive and last-read entries of stories that are no longer in the catalog. */
export function withOnlyStories(storyIds: ReadonlySet<string>) {
  return (settings: Settings): Settings => {
    const progress = Object.fromEntries(
      Object.entries(settings.progress).filter(([storyId]) => storyIds.has(storyId)),
    );
    const archived = settings.archived.filter((storyId) => storyIds.has(storyId));
    const lastRead = Object.fromEntries(
      Object.entries(settings.lastRead).filter(([storyId]) => storyIds.has(storyId)),
    );
    const isUnchanged =
      Object.keys(progress).length === Object.keys(settings.progress).length &&
      archived.length === settings.archived.length &&
      Object.keys(lastRead).length === Object.keys(settings.lastRead).length;
    return isUnchanged ? settings : { ...settings, progress, archived, lastRead };
  };
}
