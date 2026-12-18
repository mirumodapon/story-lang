import type { StoryDocument } from "@ai-story/story-schema";
import { useEffect, useState } from "react";

import { browserObjectUrls, loadStoryDocument } from "./load-story-document";
import { useStoryCatalog } from "./story-catalog-context";
import type { StoryEntry } from "./story-entry";

export type StoryDocumentState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly document: StoryDocument }
  | { readonly status: "failed"; readonly reason: string };

const LOADING: StoryDocumentState = { status: "loading" };

export function useStoryDocument(story: StoryEntry): StoryDocumentState {
  const catalog = useStoryCatalog();
  const [loaded, setLoaded] = useState<{
    readonly story: StoryEntry;
    readonly state: StoryDocumentState;
  }>();

  useEffect(() => {
    let isCurrent = true;
    let release: (() => void) | undefined;
    loadStoryDocument(story.config, catalog.filesFor(story), browserObjectUrls).then(
      (result) => {
        if (!isCurrent) {
          result.release();
          return;
        }
        release = result.release;
        setLoaded({ story, state: { status: "ready", document: result.document } });
      },
      (error: unknown) => {
        if (isCurrent) setLoaded({ story, state: { status: "failed", reason: error instanceof Error ? error.message : String(error) } });
      },
    );
    return () => {
      isCurrent = false;
      release?.();
    };
  }, [catalog, story]);

  return loaded?.story === story ? loaded.state : LOADING;
}
