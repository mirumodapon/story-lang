import type { Settings, ThemePreference } from "./settings";

export function withTheme(theme: ThemePreference) {
  return (settings: Settings): Settings => ({ ...settings, theme });
}

export function withColorByPartOfSpeech(isEnabled: boolean) {
  return (settings: Settings): Settings => ({ ...settings, colorByPartOfSpeech: isEnabled });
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

export function withVocabularyEnabled(storyId: string, flags: Readonly<Record<string, boolean>>) {
  return (settings: Settings): Settings => ({
    ...settings,
    vocabularyOverrides: {
      ...settings.vocabularyOverrides,
      [storyId]: { ...settings.vocabularyOverrides[storyId], ...flags },
    },
  });
}
