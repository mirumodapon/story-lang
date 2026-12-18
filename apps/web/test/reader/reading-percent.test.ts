import { describe, expect, it } from "vitest";

import { readingPercent, savedPercent } from "../../src/reader/reading-percent";

describe("readingPercent", () => {
  it("counts the blocks before the reader's spot across chapters", () => {
    expect(readingPercent([10, 30], 0)).toBe(0);
    expect(readingPercent([10, 30], 0, 5)).toBe(12);
    expect(readingPercent([10, 30], 1, 10)).toBe(50);
  });

  it("stays below 100 until the reader moves past the last chapter", () => {
    expect(readingPercent([10, 30], 1, 30)).toBe(99);
    expect(readingPercent([10, 30], 2)).toBe(100);
  });

  it("falls back to whole chapters when the chapters have no blocks", () => {
    expect(readingPercent([0, 0, 0, 0], 1)).toBe(25);
  });
});

describe("savedPercent", () => {
  it("uses the saved percent, or whole chapters for progress saved without one", () => {
    expect(savedPercent({ chapterIndex: 1, chapterCount: 4, percent: 37 })).toBe(37);
    expect(savedPercent({ chapterIndex: 1, chapterCount: 4 })).toBe(25);
    expect(savedPercent({ chapterIndex: 4, chapterCount: 4, percent: 80 })).toBe(100);
  });
});
