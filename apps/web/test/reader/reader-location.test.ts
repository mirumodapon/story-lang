import { describe, expect, it } from "vitest";

import {
  locationFromProgress,
  parseReaderLocation,
  progressIndex,
  readerPath,
} from "../../src/reader/reader-location";

describe("parseReaderLocation", () => {
  it("reads one-based chapter numbers and the word list segment", () => {
    expect(parseReaderLocation("1", 3)).toEqual({ kind: "chapter", index: 0 });
    expect(parseReaderLocation("3", 3)).toEqual({ kind: "chapter", index: 2 });
    expect(parseReaderLocation("words", 3)).toEqual({ kind: "words" });
    expect(parseReaderLocation("end", 3)).toEqual({ kind: "end" });
  });

  it.each([undefined, "0", "4", "-1", "1.5", "abc"])("rejects %j", (segment) => {
    expect(parseReaderLocation(segment, 3)).toBeUndefined();
  });
});

describe("progress", () => {
  it("stores the word list as the position after the last chapter", () => {
    expect(progressIndex({ kind: "words" }, 3)).toBe(3);
    expect(progressIndex({ kind: "end" }, 3)).toBe(3);
    expect(progressIndex({ kind: "chapter", index: 1 }, 3)).toBe(1);
  });

  it("turns saved progress back into a route segment", () => {
    expect(locationFromProgress(undefined, 3)).toBe("1");
    expect(locationFromProgress(1, 3)).toBe("2");
    expect(locationFromProgress(3, 3)).toBe("end");
    expect(locationFromProgress(7, 3)).toBe("end");
  });

  it("builds reader paths with and without a segment", () => {
    expect(readerPath("fox")).toBe("/read/fox");
    expect(readerPath("fox", "2")).toBe("/read/fox/2");
  });
});
