import { createContext, use, type ReactNode } from "react";

import { StoryCatalogProvider } from "./story-catalog-context";
import type { StoryLibrary } from "./story-library";

const StoryLibraryContext = createContext<StoryLibrary | null>(null);

export function StoryLibraryProvider({
  library,
  children,
}: {
  readonly library: StoryLibrary;
  readonly children: ReactNode;
}) {
  return (
    <StoryLibraryContext value={library}>
      <StoryCatalogProvider source={library}>{children}</StoryCatalogProvider>
    </StoryLibraryContext>
  );
}

export function useStoryLibrary(): StoryLibrary {
  const library = use(StoryLibraryContext);
  if (library === null) throw new Error("useStoryLibrary must be used inside StoryLibraryProvider");
  return library;
}
