import type { StoryConfig } from "@ai-story/story-schema";

export interface ImportedStory {
  readonly id: string;
  readonly config: StoryConfig;
  readonly files: Readonly<Record<string, Uint8Array>>;
  readonly importedAt: string;
}

export interface ImportedStoryRepository {
  list(): Promise<ImportedStory[]>;
  put(story: ImportedStory): Promise<void>;
  remove(id: string): Promise<void>;
}

export class MemoryStoryRepository implements ImportedStoryRepository {
  private readonly stories = new Map<string, ImportedStory>();

  async list(): Promise<ImportedStory[]> {
    return [...this.stories.values()];
  }

  async put(story: ImportedStory): Promise<void> {
    this.stories.set(story.id, story);
  }

  async remove(id: string): Promise<void> {
    this.stories.delete(id);
  }
}
