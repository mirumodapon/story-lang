import { describe, expect, it } from "vitest";

import { findReadingAnchor, scrollYForAnchor } from "../../src/session/reading-anchor";

describe("findReadingAnchor", () => {
  it("picks the first block still visible below the header and remembers its offset", () => {
    const rects = [
      { top: -400, bottom: -100 },
      { top: -80, bottom: 90 },
      { top: 110, bottom: 300 },
    ];

    expect(findReadingAnchor(rects, 64)).toEqual({ index: 1, offsetPx: -80 });
  });

  it("returns nothing when every block has scrolled past", () => {
    expect(findReadingAnchor([{ top: -200, bottom: -10 }], 64)).toBeUndefined();
    expect(findReadingAnchor([], 64)).toBeUndefined();
  });
});

describe("scrollYForAnchor", () => {
  it("scrolls so the block sits at the same offset as before", () => {
    expect(scrollYForAnchor(900, 100, -80)).toBe(1080);
  });

  it("never scrolls above the top of the page", () => {
    expect(scrollYForAnchor(10, 0, 200)).toBe(0);
  });
});
