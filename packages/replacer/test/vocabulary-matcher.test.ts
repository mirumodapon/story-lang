import { describe, expect, it } from "vitest";

import { createVocabularyMatcher, type TextSegment } from "../src/vocabulary-matcher";
import { entry } from "./entry";

function describeSegments(segments: TextSegment[]): string[] {
  return segments.map((segment) =>
    segment.type === "text" ? segment.value : `[${segment.entry.id}:${segment.original}]`,
  );
}

describe("createVocabularyMatcher", () => {
  it("replaces chinese words without needing spaces around them", () => {
    const matcher = createVocabularyMatcher([entry({ id: "moon", match: ["月亮"] })]);

    const segments = matcher.splitText("小狐狸看著月亮笑了。");

    expect(describeSegments(segments)).toEqual(["小狐狸看著", "[moon:月亮]", "笑了。"]);
  });

  it("prefers the longest form when several start at the same place", () => {
    const matcher = createVocabularyMatcher([
      entry({ id: "moon", match: ["月"] }),
      entry({ id: "moonlight", match: ["月光"] }),
    ]);

    const segments = matcher.splitText("月光照在月上");

    expect(describeSegments(segments)).toEqual(["[moonlight:月光]", "照在", "[moon:月]", "上"]);
  });

  it("keeps latin words from matching inside longer words", () => {
    const matcher = createVocabularyMatcher([entry({ id: "cat" })]);

    const segments = matcher.splitText("A cat, a category, a bobcat and cats.");

    expect(describeSegments(segments)).toEqual([
      "A ",
      "[cat:cat]",
      ", a category, a bobcat and cats.",
    ]);
  });

  it("treats a latin word next to chinese text as having a boundary", () => {
    const matcher = createVocabularyMatcher([entry({ id: "ok", match: ["OK"] })]);

    const segments = matcher.splitText("這樣OK嗎");

    expect(describeSegments(segments)).toEqual(["這樣", "[ok:OK]", "嗎"]);
  });

  it("ignores case unless the entry is case sensitive, and keeps the original spelling", () => {
    const matcher = createVocabularyMatcher([
      entry({ id: "fox" }),
      entry({ id: "may", match: ["May"], caseSensitive: true }),
    ]);

    const segments = matcher.splitText("Fox may come in May.");

    expect(describeSegments(segments)).toEqual(["[fox:Fox]", " may come in ", "[may:May]", "."]);
  });

  it("skips disabled entries", () => {
    const matcher = createVocabularyMatcher([
      entry({ id: "moon", match: ["月亮"], enabled: false }),
    ]);

    const segments = matcher.splitText("月亮");

    expect(describeSegments(segments)).toEqual(["月亮"]);
  });

  it("uses the entry listed first when two entries share a form", () => {
    const matcher = createVocabularyMatcher([
      entry({ id: "first", match: ["河"] }),
      entry({ id: "second", match: ["河"] }),
    ]);

    const segments = matcher.splitText("河");

    expect(describeSegments(segments)).toEqual(["[first:河]"]);
  });

  it("steps over characters outside the basic plane without splitting them", () => {
    const matcher = createVocabularyMatcher([entry({ id: "moon", match: ["月"] })]);

    const segments = matcher.splitText("🌕月𠀋");

    expect(describeSegments(segments)).toEqual(["🌕", "[moon:月]", "𠀋"]);
  });
});
