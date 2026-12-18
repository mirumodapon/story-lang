import { describe, expect, it } from "vitest";

import {
  keyDirection,
  pageCountFromOffset,
  pageLabelNumbers,
  pageOfOffset,
  sectionOfBlock,
  splitSections,
  stepPage,
  swipeDirection,
  tapZone,
} from "../../src/reader/pagination";

const paragraph = (value: string) =>
  ({ type: "paragraph", children: [{ type: "text", value }] }) as const;
const pageBreak = { type: "pageBreak" } as const;

describe("splitSections", () => {
  it("splits at page breaks, drops empty pages and numbers blocks as the DOM does", () => {
    const sections = splitSections([
      pageBreak,
      paragraph("a"),
      paragraph("b"),
      pageBreak,
      pageBreak,
      paragraph("c"),
      pageBreak,
    ]);

    expect(sections).toEqual([
      { start: 0, blocks: [paragraph("a"), paragraph("b")] },
      { start: 2, blocks: [paragraph("c")] },
    ]);
    expect(sectionOfBlock(sections, 1)).toBe(0);
    expect(sectionOfBlock(sections, 2)).toBe(1);
    expect(sectionOfBlock(sections, 9)).toBe(0);
  });

  it("keeps one empty section for an empty chapter", () => {
    expect(splitSections([])).toEqual([{ start: 0, blocks: [] }]);
  });
});

describe("column measurements", () => {
  it("counts pages from where the end of the text landed", () => {
    expect(pageCountFromOffset(0, 400)).toBe(1);
    expect(pageCountFromOffset(399, 400)).toBe(1);
    expect(pageCountFromOffset(800, 400)).toBe(3);
    expect(pageCountFromOffset(799.9, 400)).toBe(3);
    expect(pageCountFromOffset(100, 0)).toBe(1);
  });

  it("finds the page of an offset", () => {
    expect(pageOfOffset(0, 400)).toBe(0);
    expect(pageOfOffset(1210, 400)).toBe(3);
    expect(pageOfOffset(-5, 400)).toBe(0);
  });
});

describe("gestures", () => {
  it("turns back on the left third, forward on the right third and toggles in the middle", () => {
    expect(tapZone(50, 400)).toBe("previous");
    expect(tapZone(200, 400)).toBe("toggle");
    expect(tapZone(350, 400)).toBe("next");
  });

  it("treats a clear horizontal swipe as a page turn", () => {
    expect(swipeDirection(-80, 10)).toBe("next");
    expect(swipeDirection(80, -10)).toBe("previous");
    expect(swipeDirection(-30, 0)).toBeUndefined();
    expect(swipeDirection(-80, 70)).toBeUndefined();
  });

  it("maps arrow, page and space keys, but not while typing or on a focused button", () => {
    const input = document.createElement("input");
    const button = document.createElement("button");

    expect(keyDirection("ArrowRight", false, document.body)).toBe("next");
    expect(keyDirection("PageUp", false, document.body)).toBe("previous");
    expect(keyDirection(" ", false, document.body)).toBe("next");
    expect(keyDirection(" ", true, document.body)).toBe("previous");
    expect(keyDirection(" ", false, button)).toBeUndefined();
    expect(keyDirection("ArrowRight", false, input)).toBeUndefined();
    expect(keyDirection("a", false, document.body)).toBeUndefined();
  });
});

describe("stepPage", () => {
  it("moves within a section, then across sections, then out of the chapter", () => {
    expect(stepPage({ section: 0, page: 0 }, "next", 2, 3)).toEqual({ section: 0, page: 1 });
    expect(stepPage({ section: 0, page: 2 }, "next", 2, 3)).toEqual({ section: 1, page: 0 });
    expect(stepPage({ section: 1, page: 0 }, "next", 2, 1)).toBe("nextChapter");
    expect(stepPage({ section: 1, page: 0 }, "previous", 2, 1)).toEqual({
      section: 0,
      page: "last",
    });
    expect(stepPage({ section: 0, page: 0 }, "previous", 2, 3)).toBe("previousChapter");
  });
});

describe("pageLabelNumbers", () => {
  it("adds up measured sections and counts the rest as one page", () => {
    const counts = new Map([
      [0, 3],
      [1, 2],
    ]);

    expect(pageLabelNumbers({ section: 1, page: 1 }, counts, 3)).toEqual({ current: 5, total: 6 });
  });
});
