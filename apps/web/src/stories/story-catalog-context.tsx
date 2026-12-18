import { createContext, use, useSyncExternalStore, type ReactNode } from "react";

import type { StoryEntry, StoryFiles } from "./story-entry";

export interface StoryCatalog {
  readonly stories: readonly StoryEntry[];
  readonly isLoading: boolean;
  filesFor(story: StoryEntry): StoryFiles;
}

export interface StoryCatalogSource {
  getSnapshot(): StoryCatalog;
  subscribe(listener: () => void): () => void;
}

const StoryCatalogContext = createContext<StoryCatalogSource | null>(null);

export function staticCatalogSource(catalog: StoryCatalog): StoryCatalogSource {
  return { getSnapshot: () => catalog, subscribe: () => () => undefined };
}

export function StoryCatalogProvider({
  source,
  children,
}: {
  readonly source: StoryCatalogSource;
  readonly children: ReactNode;
}) {
  return <StoryCatalogContext value={source}>{children}</StoryCatalogContext>;
}

export function useStoryCatalog(): StoryCatalog {
  const source = use(StoryCatalogContext);
  if (source === null) throw new Error("useStoryCatalog must be used inside StoryCatalogProvider");
  return useSyncExternalStore(source.subscribe, source.getSnapshot);
}
