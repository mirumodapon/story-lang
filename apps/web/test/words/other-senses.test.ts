import { describe, expect, it } from "vitest";

import { otherSensesOf } from "../../src/words/other-senses";
import { vocabularyEntry } from "../support/story-fixtures";

describe("otherSensesOf", () => {
  it("lists the entry's own other senses, then those of entries with the same word", () => {
    const light = vocabularyEntry({
      id: "light-noun",
      target: "light",
      partOfSpeech: "noun",
      meaning: "光",
      otherSenses: [{ partOfSpeech: "verb", meaning: "點燃", examples: [] }],
    });
    const lightAdjective = vocabularyEntry({
      id: "light-adj",
      target: "Light",
      partOfSpeech: "adjective",
      meaning: "輕的",
      otherSenses: [{ partOfSpeech: "noun", meaning: "光", examples: [] }],
    });
    const moon = vocabularyEntry({ id: "moon", target: "moon" });

    expect(otherSensesOf(light, [light, lightAdjective, moon])).toEqual([
      { partOfSpeech: "verb", meaning: "點燃", examples: [] },
      { partOfSpeech: "adjective", meaning: "輕的", examples: lightAdjective.examples },
    ]);
    expect(
      otherSensesOf(lightAdjective, [light, lightAdjective, moon]).map((s) => s.meaning),
    ).toEqual(["光", "點燃"]);
  });

  it("has nothing to add for a word with a single sense", () => {
    const moon = vocabularyEntry({ id: "moon", target: "moon" });

    expect(otherSensesOf(moon, [moon])).toEqual([]);
  });
});
