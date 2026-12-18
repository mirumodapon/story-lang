import type { VocabularyUsage } from "@ai-story/replacer";
import { PARTS_OF_SPEECH, type PartOfSpeech, type VocabularyEntry } from "@ai-story/story-schema";

export interface WordListItem {
  readonly entry: VocabularyEntry;
  readonly usage: VocabularyUsage;
}

export interface WordGroup {
  readonly partOfSpeech: PartOfSpeech;
  readonly items: readonly WordListItem[];
}

export function groupWords(
  entries: readonly VocabularyEntry[],
  usages: readonly VocabularyUsage[],
): WordGroup[] {
  const entriesById = new Map(entries.map((entry) => [entry.id, entry]));
  const items = usages.flatMap((usage) => {
    const entry = entriesById.get(usage.entryId);
    return entry === undefined ? [] : [{ entry, usage }];
  });
  return PARTS_OF_SPEECH.map((partOfSpeech) => ({
    partOfSpeech,
    items: items.filter((item) => item.entry.partOfSpeech === partOfSpeech),
  })).filter((group) => group.items.length > 0);
}
