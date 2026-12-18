import type { VocabularyEntry, VocabularySense } from "@ai-story/story-schema";

function senseKey(sense: Pick<VocabularySense, "partOfSpeech" | "meaning">): string {
  return `${sense.partOfSpeech}\u0000${sense.meaning.trim()}`;
}

function primarySense(entry: VocabularyEntry): VocabularySense {
  return { partOfSpeech: entry.partOfSpeech, meaning: entry.meaning, examples: entry.examples };
}

/**
 * The senses of an entry's word other than the one the original text means: those listed in the
 * entry first, then those of other entries in the story with the same target word. Repeats of a
 * part of speech and meaning already shown are left out.
 */
export function otherSensesOf(
  entry: VocabularyEntry,
  entries: Iterable<VocabularyEntry>,
): VocabularySense[] {
  const word = entry.target.trim().toLocaleLowerCase();
  const sameWord = [...entries].filter(
    (other) => other.id !== entry.id && other.target.trim().toLocaleLowerCase() === word,
  );
  const candidates = [
    ...entry.otherSenses,
    ...sameWord.flatMap((other) => [primarySense(other), ...other.otherSenses]),
  ];
  const seen = new Set([senseKey(entry)]);
  return candidates.filter((sense) => {
    const key = senseKey(sense);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
