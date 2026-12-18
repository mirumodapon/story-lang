import type { ReadingMode, ReadingPosition, Settings, ThemePreference } from "./settings";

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

export function withVocabularyEnabled(storyId: string, flags: Readonly<Record<string, boolean>>) {
  return (settings: Settings): Settings => ({
    ...settings,
    vocabularyOverrides: {
      ...settings.vocabularyOverrides,
      [storyId]: { ...settings.vocabularyOverrides[storyId], ...flags },
    },
  });
}

export function withoutVocabularyOverrides(storyId: string) {
  return (settings: Settings): Settings => {
    if (!(storyId in settings.vocabularyOverrides)) return settings;
    const { [storyId]: _removed, ...rest } = settings.vocabularyOverrides;
    return { ...settings, vocabularyOverrides: rest };
  };
}

export function withoutStory(storyId: string) {
  return (settings: Settings): Settings => {
    const { [storyId]: _overrides, ...vocabularyOverrides } = settings.vocabularyOverrides;
    const { [storyId]: _progress, ...progress } = settings.progress;
    return { ...settings, vocabularyOverrides, progress };
  };
}
