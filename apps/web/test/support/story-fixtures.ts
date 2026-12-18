import type { StoryConfig, VocabularyEntry } from "@ai-story/story-schema";

import type { StoryCatalog } from "../../src/stories/story-catalog-context";
import type { StoryEntry, StoryFiles } from "../../src/stories/story-entry";

export function vocabularyEntry(
  overrides: Partial<VocabularyEntry> & Pick<VocabularyEntry, "id">,
): VocabularyEntry {
  return {
    match: [overrides.id],
    target: overrides.id,
    partOfSpeech: "noun",
    meaning: overrides.id,
    examples: [],
    otherSenses: [],
    caseSensitive: false,
    enabled: true,
    ...overrides,
  };
}

export function storyConfig(overrides: Partial<StoryConfig> = {}): StoryConfig {
  return {
    title: "小狐狸與月亮",
    sourceLanguage: "zh-TW",
    targetLanguage: "en",
    source: "story.md",
    vocabulary: [
      vocabularyEntry({
        id: "moon",
        match: ["月亮"],
        target: "moon",
        meaning: "月亮的意思",
        examples: [{ text: "The moon is round.", translation: "月亮是圓的。" }],
      }),
      vocabularyEntry({
        id: "river",
        match: ["河"],
        target: "river",
        meaning: "河流",
        enabled: false,
      }),
    ],
    notes: ["名詞前常加 the。"],
    ...overrides,
  };
}

export function memoryFiles(files: Readonly<Record<string, string | Uint8Array>>): StoryFiles {
  const encoder = new TextEncoder();
  return {
    fileUrl: (path) => (path in files ? `memory://${path}` : undefined),
    readFile: async (path) => {
      const file = files[path];
      if (file === undefined) return undefined;
      return typeof file === "string" ? encoder.encode(file) : file;
    },
  };
}

export function memoryCatalog(
  stories: readonly { readonly entry: StoryEntry; readonly files: StoryFiles }[],
): StoryCatalog {
  return {
    stories: stories.map((story) => story.entry),
    isLoading: false,
    filesFor: (entry) => {
      const match = stories.find((story) => story.entry.id === entry.id);
      if (match === undefined) throw new Error(`unknown story ${entry.id}`);
      return match.files;
    },
  };
}
