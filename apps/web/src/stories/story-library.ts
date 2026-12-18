import type { ObjectUrls } from "./load-story-document";
import type { ImportedStory, ImportedStoryRepository } from "./imported-story";
import { mediaTypeOf } from "./media-type";
import type { StoryCatalog, StoryCatalogSource } from "./story-catalog-context";
import type { StoryEntry, StoryFiles } from "./story-entry";

export interface StoryLibrary extends StoryCatalogSource {
  /** Resolves to false when the imported stories could not be read, so the list is incomplete. */
  load(): Promise<boolean>;
  importedStories(): readonly ImportedStory[];
  save(story: ImportedStory): Promise<void>;
  remove(id: string): Promise<void>;
}

function importedFiles(story: ImportedStory, objectUrls: ObjectUrls): StoryFiles {
  const urls = new Map<string, string>();
  return {
    readFile: async (path) => story.files[path],
    fileUrl: (path) => {
      const cached = urls.get(path);
      if (cached !== undefined) return cached;
      const bytes = story.files[path];
      if (bytes === undefined) return undefined;
      const url = objectUrls.create(bytes, mediaTypeOf(path));
      urls.set(path, url);
      return url;
    },
  };
}

export function createStoryLibrary(
  bundled: StoryCatalog,
  repository: ImportedStoryRepository,
  objectUrls: ObjectUrls,
): StoryLibrary {
  const listeners = new Set<() => void>();
  let imported: ImportedStory[] = [];
  const filesById = new Map<string, StoryFiles>();

  const build = (isLoading: boolean): StoryCatalog => {
    const importedEntries: StoryEntry[] = imported.map((story) => ({
      id: story.id,
      config: story.config,
      origin: "imported",
    }));
    return {
      stories: [...bundled.stories, ...importedEntries],
      isLoading,
      filesFor: (entry) => {
        if (entry.origin === "bundled") return bundled.filesFor(entry);
        const cached = filesById.get(entry.id);
        if (cached !== undefined) return cached;
        const story = imported.find((candidate) => candidate.id === entry.id);
        if (story === undefined) throw new Error(`unknown imported story ${entry.id}`);
        const files = importedFiles(story, objectUrls);
        filesById.set(entry.id, files);
        return files;
      },
    };
  };

  let snapshot = build(true);
  const publish = (next: ImportedStory[]): void => {
    imported = next.toSorted((a, b) => a.importedAt.localeCompare(b.importedAt));
    snapshot = build(false);
    for (const listener of listeners) listener();
  };

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    importedStories: () => imported,
    async load() {
      try {
        publish(await repository.list());
        return true;
      } catch {
        publish([]);
        return false;
      }
    },
    async save(story) {
      await repository.put(story);
      filesById.delete(story.id);
      publish([...imported.filter((candidate) => candidate.id !== story.id), story]);
    },
    async remove(id) {
      await repository.remove(id);
      filesById.delete(id);
      publish(imported.filter((candidate) => candidate.id !== id));
    },
  };
}
