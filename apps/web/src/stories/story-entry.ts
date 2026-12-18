import type { StoryConfig } from "@ai-story/story-schema";

export type StoryOrigin = "bundled" | "imported";

export interface StoryEntry {
  readonly id: string;
  readonly origin: StoryOrigin;
  readonly config: StoryConfig;
}

export interface StoryFiles {
  readFile(path: string): Promise<Uint8Array | undefined>;
  fileUrl(path: string): string | undefined;
}
