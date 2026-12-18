import { validateStoryConfig } from "@ai-story/story-schema";
import { describe, expect, it } from "vitest";

import { effectiveVocabulary } from "../../src/settings/effective-vocabulary";
import { storyConfigJson } from "../../src/settings/export-story-config";
import { storyConfig } from "../support/story-fixtures";

describe("storyConfigJson", () => {
  it("writes the current switches into a config that validates again", () => {
    const config = storyConfig();
    const entries = effectiveVocabulary(config.vocabulary, { moon: false, river: true });

    const json = storyConfigJson(config, entries);
    const validation = validateStoryConfig(JSON.parse(json));

    expect(validation.ok).toBe(true);
    if (!validation.ok) return;
    expect(validation.config.vocabulary.map((entry) => [entry.id, entry.enabled])).toEqual([
      ["moon", false],
      ["river", true],
    ]);
    expect(validation.config.notes).toEqual(config.notes);
  });

  it("leaves out default values so the file stays as short as a hand-written one", () => {
    const config = storyConfig({ notes: [] });

    const parsed = JSON.parse(storyConfigJson(config, config.vocabulary.slice(0, 1)));

    expect(parsed).not.toHaveProperty("notes");
    expect(parsed.vocabulary[0]).not.toHaveProperty("enabled");
    expect(parsed.vocabulary[0]).not.toHaveProperty("caseSensitive");
  });
});
