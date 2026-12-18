import { describe, expect, it } from "vitest";

import { isToggleTap, nextChromeVisibility } from "../../src/reader/chrome-visibility";

describe("nextChromeVisibility", () => {
  it("hides the toolbars while scrolling down through the text", () => {
    expect(nextChromeVisibility(true, { previousY: 300, y: 340, maxY: 2000 })).toBe(false);
  });

  it("brings them back when scrolling up", () => {
    expect(nextChromeVisibility(false, { previousY: 340, y: 300, maxY: 2000 })).toBe(true);
  });

  it("ignores small movements", () => {
    expect(nextChromeVisibility(false, { previousY: 300, y: 305, maxY: 2000 })).toBe(false);
    expect(nextChromeVisibility(true, { previousY: 305, y: 300, maxY: 2000 })).toBe(true);
  });

  it("always shows them at the top and at the end of the chapter", () => {
    expect(nextChromeVisibility(false, { previousY: 20, y: 40, maxY: 2000 })).toBe(true);
    expect(nextChromeVisibility(false, { previousY: 1950, y: 1995, maxY: 2000 })).toBe(true);
  });
});

describe("isToggleTap", () => {
  it("toggles on plain text but not on words, links or selected text", () => {
    const paragraph = document.createElement("p");
    paragraph.innerHTML = '正文 <button type="button">moon</button> <a href="#">連結</a>';
    const [word, link] = [paragraph.querySelector("button"), paragraph.querySelector("a")];

    expect(isToggleTap(paragraph, "")).toBe(true);
    expect(isToggleTap(word, "")).toBe(false);
    expect(isToggleTap(link, "")).toBe(false);
    expect(isToggleTap(paragraph, "正文")).toBe(false);
  });
});
