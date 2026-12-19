import type { LibrarySort } from "../settings/settings";
import type { StoryEntry } from "../stories/story-entry";

const titleCollator = new Intl.Collator("zh-TW");

/** Newest first; undated stories go last, then by title. */
function byPublished(a: StoryEntry, b: StoryEntry): number {
  const left = a.config.published;
  const right = b.config.published;
  if (left !== right) {
    if (left === undefined) return 1;
    if (right === undefined) return -1;
    return right.localeCompare(left);
  }
  return titleCollator.compare(a.config.title, b.config.title);
}

export function sortStories(
  stories: readonly StoryEntry[],
  sort: LibrarySort,
  lastRead: Readonly<Record<string, number>>,
): StoryEntry[] {
  if (sort === "published") return stories.toSorted(byPublished);
  return stories.toSorted((a, b) => {
    const left = lastRead[a.id];
    const right = lastRead[b.id];
    if (left !== right) {
      if (left === undefined) return 1;
      if (right === undefined) return -1;
      return right - left;
    }
    return byPublished(a, b);
  });
}
