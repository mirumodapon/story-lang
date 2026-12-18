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

export function withoutStory(storyId: string) {
  return (settings: Settings): Settings => {
    const { [storyId]: _progress, ...progress } = settings.progress;
    return { ...settings, progress };
  };
}
