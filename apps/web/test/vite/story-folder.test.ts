import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { scanStoryFolders } from "../../vite/story-folder";

const VALID_CONFIG = {
  title: "小狐狸",
  sourceLanguage: "zh-TW",
  targetLanguage: "en",
  source: "story.md",
  vocabulary: [
    { id: "moon", match: ["月亮"], target: "moon", partOfSpeech: "noun", meaning: "月亮" },
  ],
};

let root: string;

async function writeStory(id: string, files: Readonly<Record<string, string>>): Promise<void> {
  for (const [name, content] of Object.entries(files)) {
    const filePath = path.join(root, id, name);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, content);
  }
}

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "ai-story-stories-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("scanStoryFolders", () => {
  it("returns valid stories with every file in their folder, sorted by id", async () => {
    await writeStory("b-story", { "story.json": JSON.stringify(VALID_CONFIG), "story.md": "# b" });
    await writeStory("a-story", {
      "story.json": JSON.stringify(VALID_CONFIG),
      "story.md": "# a",
      "images/fox.svg": "<svg/>",
      ".DS_Store": "",
    });

    const scan = await scanStoryFolders(root);

    expect(scan.problems).toEqual([]);
    expect(scan.stories.map((story) => [story.id, [...story.files].toSorted()])).toEqual([
      ["a-story", ["images/fox.svg", "story.json", "story.md"]],
      ["b-story", ["story.json", "story.md"]],
    ]);
    expect(scan.stories[0]?.config.vocabulary[0]?.enabled).toBe(true);
  });

  it("skips broken folders and explains why", async () => {
    await writeStory("Bad Name", { "story.json": "{}" });
    await writeStory("no-config", { "story.md": "" });
    await writeStory("bad-json", { "story.json": "{" });
    await writeStory("invalid", { "story.json": JSON.stringify({ ...VALID_CONFIG, title: "" }) });
    await writeStory("no-source", { "story.json": JSON.stringify(VALID_CONFIG) });
    await writeStory("pdf", {
      "story.json": JSON.stringify({ ...VALID_CONFIG, source: "story.pdf" }),
      "story.pdf": "",
    });

    const scan = await scanStoryFolders(root);

    expect(scan.stories).toEqual([]);
    expect(scan.problems).toEqual([
      "Bad Name: folder name must be kebab-case",
      "bad-json: story.json is not valid JSON",
      "invalid: title empty",
      "no-config: missing story.json",
      "no-source: source file story.md not found",
      "pdf: unsupported source story.pdf",
    ]);
  });

  it("treats a missing stories folder as empty", async () => {
    const scan = await scanStoryFolders(path.join(root, "nothing-here"));

    expect(scan).toEqual({ stories: [], problems: [] });
  });
});
