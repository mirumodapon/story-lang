import type { StoryConfig, VocabularyEntry } from "@ai-story/story-schema";

function entryJson(entry: VocabularyEntry): Record<string, unknown> {
  return {
    id: entry.id,
    match: entry.match,
    target: entry.target,
    ...(entry.reading === undefined ? {} : { reading: entry.reading }),
    partOfSpeech: entry.partOfSpeech,
    meaning: entry.meaning,
    examples: entry.examples,
    ...(entry.note === undefined ? {} : { note: entry.note }),
    ...(entry.caseSensitive ? { caseSensitive: true } : {}),
    ...(entry.enabled ? {} : { enabled: false }),
  };
}

export function storyConfigJson(config: StoryConfig, entries: readonly VocabularyEntry[]): string {
  const json = {
    title: config.title,
    ...(config.author === undefined ? {} : { author: config.author }),
    ...(config.description === undefined ? {} : { description: config.description }),
    sourceLanguage: config.sourceLanguage,
    targetLanguage: config.targetLanguage,
    source: config.source,
    vocabulary: entries.map(entryJson),
    ...(config.notes.length === 0 ? {} : { notes: config.notes }),
  };
  return `${JSON.stringify(json, null, 2)}\n`;
}
