import { describe, expect, it } from "vitest";

import { placePopover } from "../../src/reader/popover-position";

const viewport = { width: 1000, height: 800 };
const popover = { width: 320, height: 200 };

describe("placePopover", () => {
  it("opens below the word when there is room", () => {
    expect(placePopover({ top: 100, bottom: 124, left: 300 }, popover, viewport)).toEqual({
      left: 300,
      top: 132,
    });
  });

  it("opens above the word near the bottom of the screen", () => {
    expect(placePopover({ top: 700, bottom: 724, left: 300 }, popover, viewport)).toEqual({
      left: 300,
      bottom: 108,
    });
  });

  it("stays inside the left and right edges", () => {
    expect(placePopover({ top: 100, bottom: 124, left: 900 }, popover, viewport).left).toBe(668);
    expect(placePopover({ top: 100, bottom: 124, left: 2 }, popover, viewport).left).toBe(12);
  });
});
