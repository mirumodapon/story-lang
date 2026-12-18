import { describe, expect, it } from "vitest";

import { directoryOf, resolveArchivePath } from "../src/archive-path";

describe("resolveArchivePath", () => {
  it.each([
    ["OEBPS/", "text/ch1.xhtml", "OEBPS/text/ch1.xhtml"],
    ["OEBPS/text/", "../images/a%20b.png", "OEBPS/images/a b.png"],
    ["OEBPS/text/", "ch2.xhtml#part", "OEBPS/text/ch2.xhtml"],
    ["OEBPS/", "/cover.jpg", "cover.jpg"],
    ["", "./a/./b.xhtml", "a/b.xhtml"],
  ])("resolves %s + %s", (base, reference, expected) => {
    expect(resolveArchivePath(base, reference)).toBe(expected);
  });

  it("ignores absolute urls and bare fragments", () => {
    expect(resolveArchivePath("OEBPS/", "https://example.com/a.png")).toBeUndefined();
    expect(resolveArchivePath("OEBPS/", "#top")).toBeUndefined();
  });
});

describe("directoryOf", () => {
  it("keeps the trailing slash and returns empty for top-level files", () => {
    expect(directoryOf("OEBPS/content.opf")).toBe("OEBPS/");
    expect(directoryOf("content.opf")).toBe("");
  });
});
