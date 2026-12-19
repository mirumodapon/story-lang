import { describe, expect, it } from "vitest";

import { validateStoryConfig } from "../src/validate-story-config";

function validEntry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "moon",
    match: ["月亮"],
    target: "moon",
    partOfSpeech: "noun",
    meaning: "月亮",
    ...overrides,
  };
}

function validConfig(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: "小狐狸與月亮",
    sourceLanguage: "zh-TW",
    targetLanguage: "en",
    source: "story.md",
    vocabulary: [validEntry()],
    ...overrides,
  };
}

describe("validateStoryConfig", () => {
  it("accepts a minimal config and fills in defaults", () => {
    const input = validConfig();

    const result = validateStoryConfig(input);

    expect(result).toEqual({
      ok: true,
      warnings: [],
      config: {
        title: "小狐狸與月亮",
        sourceLanguage: "zh-TW",
        targetLanguage: "en",
        source: "story.md",
        notes: [],
        vocabulary: [
          {
            id: "moon",
            match: ["月亮"],
            target: "moon",
            partOfSpeech: "noun",
            meaning: "月亮",
            examples: [],
            otherSenses: [],
            caseSensitive: false,
            enabled: true,
          },
        ],
      },
    });
  });

  it("keeps optional fields when they are present", () => {
    const input = validConfig({
      author: "範例",
      notes: ["名詞前常加 the"],
      vocabulary: [
        validEntry({
          reading: "/muːn/",
          note: "可數名詞",
          enabled: false,
          examples: [
            { text: "The moon is round.", translation: "月亮是圓的。" },
            { text: "Moon!" },
          ],
        }),
      ],
    });

    const result = validateStoryConfig(input);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.author).toBe("範例");
    expect(result.config.notes).toEqual(["名詞前常加 the"]);
    expect(result.config.vocabulary[0]).toMatchObject({
      reading: "/muːn/",
      note: "可數名詞",
      enabled: false,
      examples: [{ text: "The moon is round.", translation: "月亮是圓的。" }, { text: "Moon!" }],
    });
  });

  it("reads a publication date given as a year, month or day", () => {
    for (const published of ["2026", "2026-12", "2026-12-01"]) {
      const result = validateStoryConfig(validConfig({ published }));
      expect(result.ok && result.config.published).toBe(published);
    }
  });

  it("warns about and drops a publication date that is not a real date", () => {
    for (const published of ["2026-13", "2026-02-30", "12/01/2026", "soon"]) {
      const result = validateStoryConfig(validConfig({ published }));
      if (!result.ok) throw new Error("expected a valid config");
      expect(result.config.published).toBeUndefined();
      expect(result.warnings).toEqual([{ path: "published", code: "invalid-value" }]);
    }
  });

  it("rejects input that is not an object", () => {
    const result = validateStoryConfig([]);

    expect(result).toEqual({ ok: false, errors: [{ path: "", code: "not-object" }] });
  });

  it("reports every missing required field with its path", () => {
    const input = { vocabulary: [{}] };

    const result = validateStoryConfig(input);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual(
      expect.arrayContaining([
        { path: "title", code: "missing" },
        { path: "sourceLanguage", code: "missing" },
        { path: "targetLanguage", code: "missing" },
        { path: "source", code: "missing" },
        { path: "vocabulary[0].id", code: "missing" },
        { path: "vocabulary[0].match", code: "missing" },
        { path: "vocabulary[0].partOfSpeech", code: "missing" },
      ]),
    );
  });

  it("rejects unknown parts of speech and malformed language tags", () => {
    const input = validConfig({
      targetLanguage: "english!",
      vocabulary: [validEntry({ partOfSpeech: "thing" })],
    });

    const result = validateStoryConfig(input);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual([
      { path: "targetLanguage", code: "invalid-value" },
      { path: "vocabulary[0].partOfSpeech", code: "invalid-value" },
    ]);
  });

  it("reads other senses of the same word", () => {
    const sense = {
      partOfSpeech: "adjective",
      meaning: "輕的",
      examples: [{ text: "The bag is light.", translation: "包包很輕。" }],
    };
    const input = validConfig({ vocabulary: [validEntry({ otherSenses: [sense] })] });

    const result = validateStoryConfig(input);

    expect(result.ok && result.config.vocabulary[0]?.otherSenses).toEqual([sense]);
  });

  it("rejects other senses without a valid part of speech or meaning", () => {
    const input = validConfig({
      vocabulary: [
        validEntry({
          otherSenses: [{ partOfSpeech: "thing", meaning: "x" }, { partOfSpeech: "verb" }, 3],
        }),
      ],
    });

    const result = validateStoryConfig(input);

    expect(result.ok ? [] : result.errors).toEqual([
      { path: "vocabulary[0].otherSenses[0].partOfSpeech", code: "invalid-value" },
      { path: "vocabulary[0].otherSenses[1].meaning", code: "missing" },
      { path: "vocabulary[0].otherSenses[2]", code: "not-object" },
    ]);
  });

  it("rejects an entry whose match list is empty", () => {
    const input = validConfig({ vocabulary: [validEntry({ match: [] })] });

    const result = validateStoryConfig(input);

    expect(result).toEqual({
      ok: false,
      errors: [{ path: "vocabulary[0].match", code: "empty" }],
    });
  });

  it("rejects duplicate entry ids", () => {
    const input = validConfig({
      vocabulary: [validEntry(), validEntry({ match: ["月"] })],
    });

    const result = validateStoryConfig(input);

    expect(result).toEqual({
      ok: false,
      errors: [{ path: "vocabulary[1].id", code: "duplicate-id" }],
    });
  });

  it("warns when two entries share a match form, ignoring case for case-insensitive entries", () => {
    const input = validConfig({
      vocabulary: [
        validEntry({ id: "a", match: ["Moon"] }),
        validEntry({ id: "b", match: ["moon"] }),
      ],
    });

    const result = validateStoryConfig(input);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.warnings).toEqual([{ path: "vocabulary[1].match", code: "duplicate-match" }]);
  });
});
