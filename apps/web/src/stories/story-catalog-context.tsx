import { createContext, use, type ReactNode } from "react";

import type { StoryEntry, StoryFiles } from "./story-entry";

export interface StoryCatalog {
  readonly stories: readonly StoryEntry[];
  filesFor(story: StoryEntry): StoryFiles;
}

const StoryCatalogContext = createContext<StoryCatalog | null>(null);

export function StoryCatalogProvider({
  catalog,
  children,
}: {
  readonly catalog: StoryCatalog;
  readonly children: ReactNode;
}) {
  return <StoryCatalogContext value={catalog}>{children}</StoryCatalogContext>;
}

export function useStoryCatalog(): StoryCatalog {
  const catalog = use(StoryCatalogContext);
  if (catalog === null) throw new Error("useStoryCatalog must be used inside StoryCatalogProvider");
  return catalog;
}
