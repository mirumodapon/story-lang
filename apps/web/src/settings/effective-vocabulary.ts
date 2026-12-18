import type { VocabularyEntry } from "@ai-story/story-schema";

export function effectiveVocabulary(
  entries: readonly VocabularyEntry[],
  overrides: Readonly<Record<string, boolean>> | undefined,
): VocabularyEntry[] {
  return entries.map((entry) => {
    const override = overrides?.[entry.id];
    return override === undefined || override === entry.enabled
      ? entry
      : { ...entry, enabled: override };
  });
}
