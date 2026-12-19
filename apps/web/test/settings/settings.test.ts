import { describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS, readSettings } from "../../src/settings/settings";

describe("readSettings", () => {
  it("returns defaults for anything that is not an object", () => {
    expect(readSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(readSettings("dark")).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps valid values and drops malformed or retired ones", () => {
    const raw = {
      theme: "ayu-dark",
      colorByPartOfSpeech: false,
      readingMode: "scroll",
      vocabularyOverrides: { fox: { moon: false } },
      archived: ["owl", 3, "", "owl", "fox"],
      lastRead: { fox: 1_700_000_000_000, owl: "yesterday", bad: -5 },
      librarySort: "lastRead",
      progress: {
        fox: {
          chapterIndex: 2,
          chapterCount: 3,
          position: { blockIndex: 4, offsetPx: -20 },
          percent: 81,
        },
        owl: {
          chapterIndex: 0,
          chapterCount: 3,
          position: { blockIndex: -1, offsetPx: 0 },
          percent: 140,
        },
        past: { chapterIndex: 5, chapterCount: 3 },
        bad: { chapterIndex: -1, chapterCount: 3 },
      },
    };

    const settings = readSettings(raw);

    expect(settings).toEqual({
      theme: "ayu-dark",
      colorByPartOfSpeech: false,
      readingMode: "scroll",
      archived: ["owl", "fox"],
      lastRead: { fox: 1_700_000_000_000 },
      librarySort: "lastRead",
      progress: {
        fox: {
          chapterIndex: 2,
          chapterCount: 3,
          position: { blockIndex: 4, offsetPx: -20 },
          percent: 81,
        },
        owl: { chapterIndex: 0, chapterCount: 3 },
      },
    });
  });

  it("sorts the library by publication date unless told otherwise", () => {
    expect(readSettings({}).librarySort).toBe("published");
    expect(readSettings({ librarySort: "title" }).librarySort).toBe("published");
  });

  it("falls back to the system theme for unknown theme names", () => {
    expect(readSettings({ theme: "solarized" }).theme).toBe("system");
  });

  it("turns pages unless scrolling was chosen", () => {
    expect(readSettings({}).readingMode).toBe("paged");
    expect(readSettings({ readingMode: "sideways" }).readingMode).toBe("paged");
  });
});
