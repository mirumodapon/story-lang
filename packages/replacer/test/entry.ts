import type { VocabularyEntry } from "@ai-story/story-schema";

export function entry(
  overrides: Partial<VocabularyEntry> & Pick<VocabularyEntry, "id">,
): VocabularyEntry {
  return {
    match: [overrides.id],
    target: overrides.id.toUpperCase(),
    partOfSpeech: "noun",
    meaning: overrides.id,
    examples: [],
    otherSenses: [],
    caseSensitive: false,
    enabled: true,
    ...overrides,
  };
}
