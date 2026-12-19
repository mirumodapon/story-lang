import type { PartOfSpeech } from "./part-of-speech";

export interface VocabularyExample {
  readonly text: string;
  readonly translation?: string;
}

/** Another part of speech or meaning of the same target word, beyond the one used in the story. */
export interface VocabularySense {
  readonly partOfSpeech: PartOfSpeech;
  readonly meaning: string;
  readonly examples: readonly VocabularyExample[];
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
  /** Senses besides the one the original text means; shown below it. */
  readonly otherSenses: readonly VocabularySense[];
  readonly caseSensitive: boolean;
  readonly enabled: boolean;
}

export interface StoryConfig {
  readonly title: string;
  readonly author?: string;
  readonly description?: string;
  /** Publication date: `YYYY`, `YYYY-MM` or `YYYY-MM-DD`. */
  readonly published?: string;
  readonly sourceLanguage: string;
  readonly targetLanguage: string;
  readonly source: string;
  readonly vocabulary: readonly VocabularyEntry[];
  readonly notes: readonly string[];
}
