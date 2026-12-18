import type { Block, StoryDocument } from "@ai-story/story-schema";

export type ImageResolver = (src: string) => string | undefined;

function resolveBlock(block: Block, resolve: ImageResolver): Block[] {
  switch (block.type) {
    case "image": {
      const src = resolve(block.src);
      return src === undefined ? [] : [{ ...block, src }];
    }
    case "blockquote":
      return [{ ...block, children: block.children.flatMap((child) => resolveBlock(child, resolve)) }];
    case "list":
      return [
        {
          ...block,
          items: block.items.map((item) => item.flatMap((child) => resolveBlock(child, resolve))),
        },
      ];
    default:
      return [block];
  }
}

export function resolveImages(document: StoryDocument, resolve: ImageResolver): StoryDocument {
  return {
    chapters: document.chapters.map((chapter) => ({
      ...chapter,
      blocks: chapter.blocks.flatMap((block) => resolveBlock(block, resolve)),
    })),
  };
}
