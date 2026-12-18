import { bundledStories } from "virtual:bundled-stories";

import type { StoryCatalog } from "./story-catalog-context";
import { bundledStoryFiles, type Fetcher } from "./bundled-story-files";
import type { StoryEntry } from "./story-entry";

export function createBundledCatalog(baseUrl: string, fetcher: Fetcher): StoryCatalog {
  const stories: StoryEntry[] = bundledStories.map(({ id, config }) => ({
    id,
    config,
    origin: "bundled",
  }));
  return {
    stories,
    isLoading: false,
    filesFor: (story) => bundledStoryFiles(baseUrl, story.id, fetcher),
  };
}
