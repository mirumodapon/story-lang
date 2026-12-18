declare module "virtual:bundled-stories" {
  import type { StoryConfig } from "@ai-story/story-schema";

  export const bundledStories: readonly { readonly id: string; readonly config: StoryConfig }[];
}
