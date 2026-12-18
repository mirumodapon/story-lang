import { describe, expect, it } from "vitest";

import { effectiveVocabulary } from "../../src/settings/effective-vocabulary";
import { vocabularyEntry } from "../support/story-fixtures";

describe("effectiveVocabulary", () => {
  it("applies overrides and keeps untouched entries identical", () => {
    const moon = vocabularyEntry({ id: "moon" });
    const river = vocabularyEntry({ id: "river", enabled: false });
    const hill = vocabularyEntry({ id: "hill" });

    const result = effectiveVocabulary([moon, river, hill], {
      moon: false,
      river: true,
      hill: true,
    });

    expect(result.map((entry) => entry.enabled)).toEqual([false, true, true]);
    expect(result[2]).toBe(hill);
  });

  it("returns the config values when there are no overrides", () => {
    const entries = [vocabularyEntry({ id: "moon", enabled: false })];

    expect(effectiveVocabulary(entries, undefined)).toEqual(entries);
  });
});
