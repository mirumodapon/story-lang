import type { Chapter } from "@ai-story/story-schema";
import { describe, expect, it } from "vitest";

import { chapterTitle } from "../../src/reader/chapter-title";

function chapter(title: string): Chapter {
  return { title, blocks: [] };
}

describe("chapterTitle", () => {
  it("uses the chapter's own title when it has one", () => {
    expect(chapterTitle([chapter("河邊")], 0, "書名")).toBe("河邊");
  });

  it("uses the story title for a single untitled chapter", () => {
    expect(chapterTitle([chapter("")], 0, "麵包店的早晨")).toBe("麵包店的早晨");
  });

  it("numbers untitled chapters when there are several", () => {
    expect(chapterTitle([chapter("一"), chapter("")], 1, "書名")).toBe("第 2 章");
  });
});
