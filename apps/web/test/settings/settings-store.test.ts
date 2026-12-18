import { describe, expect, it } from "vitest";

import {
  withProgress,
  withReadingPosition,
  withTheme,
  withVocabularyEnabled,
  withoutStory,
  withoutVocabularyOverrides,
} from "../../src/settings/settings-actions";
import { SETTINGS_STORAGE_KEY, createSettingsStore } from "../../src/settings/settings-store";
import { MemoryStorage } from "../support/memory-storage";

describe("createSettingsStore", () => {
  it("persists updates and notifies subscribers", () => {
    const storage = new MemoryStorage();
    const store = createSettingsStore(storage);
    let notifications = 0;
    store.subscribe(() => {
      notifications += 1;
    });

    store.update(withTheme("ayu-mirage"));

    expect(store.getSnapshot().theme).toBe("ayu-mirage");
    expect(JSON.parse(storage.getItem(SETTINGS_STORAGE_KEY) ?? "{}").theme).toBe("ayu-mirage");
    expect(notifications).toBe(1);
  });

  it("restores saved settings and ignores corrupted storage", () => {
    const saved = new MemoryStorage();
    saved.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ theme: "ayu-dark" }));
    const corrupted = new MemoryStorage();
    corrupted.setItem(SETTINGS_STORAGE_KEY, "{not json");

    expect(createSettingsStore(saved).getSnapshot().theme).toBe("ayu-dark");
    expect(createSettingsStore(corrupted).getSnapshot().theme).toBe("system");
  });

  it("skips writing when an update changes nothing", () => {
    const storage = new MemoryStorage();
    const store = createSettingsStore(storage);
    store.update(withProgress("fox", 1, 3));
    let notifications = 0;
    store.subscribe(() => {
      notifications += 1;
    });

    store.update(withProgress("fox", 1, 3));

    expect(notifications).toBe(0);
  });

  it("merges vocabulary flags per story", () => {
    const store = createSettingsStore(new MemoryStorage());

    store.update(withVocabularyEnabled("fox", { moon: false }));
    store.update(withVocabularyEnabled("fox", { river: true }));
    store.update(withVocabularyEnabled("cat", { neko: false }));

    expect(store.getSnapshot().vocabularyOverrides).toEqual({
      fox: { moon: false, river: true },
      cat: { neko: false },
    });
  });
});

describe("story cleanup actions", () => {
  it("resets one story's vocabulary switches and leaves others alone", () => {
    const store = createSettingsStore(new MemoryStorage());
    store.update(withVocabularyEnabled("fox", { moon: false }));
    store.update(withVocabularyEnabled("cat", { neko: false }));

    store.update(withoutVocabularyOverrides("fox"));

    expect(store.getSnapshot().vocabularyOverrides).toEqual({ cat: { neko: false } });
  });

  it("forgets a deleted story's switches and progress", () => {
    const store = createSettingsStore(new MemoryStorage());
    store.update(withVocabularyEnabled("fox", { moon: false }));
    store.update(withProgress("fox", 1, 2));

    store.update(withoutStory("fox"));

    expect(store.getSnapshot().vocabularyOverrides).toEqual({});
    expect(store.getSnapshot().progress).toEqual({});
  });

  it("keeps the paragraph position only for the chapter being read", () => {
    const store = createSettingsStore(new MemoryStorage());
    store.update(withProgress("fox", 1, 3));

    store.update(withReadingPosition("fox", 1, { blockIndex: 5, offsetPx: -30 }));
    store.update(withReadingPosition("fox", 0, { blockIndex: 9, offsetPx: 0 }));

    expect(store.getSnapshot().progress["fox"]).toEqual({
      chapterIndex: 1,
      chapterCount: 3,
      position: { blockIndex: 5, offsetPx: -30 },
    });

    store.update(withProgress("fox", 2, 3));

    expect(store.getSnapshot().progress["fox"]).toEqual({ chapterIndex: 2, chapterCount: 3 });
  });
});
