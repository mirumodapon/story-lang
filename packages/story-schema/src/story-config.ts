import type { PartOfSpeech } from "./part-of-speech";

export interface VocabularyExample {
  readonly text: string;
  readonly translation?: string;
}

export interface VocabularyEntry {
  readonly id: string;
  readonly match: readonly string[];
  readonly target: string;
  readonly partOfSpeech: PartOfSpeech;
  readonly meaning: string;
  readonly reading?: string;
  readonly examples: readonly VocabularyExample[];
  readonly note?: string;
  readonly caseSensitive: boolean;
  readonly enabled: boolean;
}

export interface StoryConfig {
  readonly title: string;
  readonly author?: string;
  readonly description?: string;
  readonly sourceLanguage: string;
  readonly targetLanguage: string;
  readonly source: string;
  readonly vocabulary: readonly VocabularyEntry[];
  readonly notes: readonly string[];
}
