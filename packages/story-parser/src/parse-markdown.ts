import type { StoryDocument } from "@ai-story/story-schema";
import { Marked } from "marked";

import { htmlToBlocks } from "./html-to-blocks";
import { splitChapters } from "./split-chapters";

const markdown = new Marked({ gfm: true, async: false });

export function parseMarkdown(text: string): StoryDocument {
  const html = markdown.parse(text, { async: false });
  const page = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const blocks = htmlToBlocks(page.body, { resolveImage: (src) => src });
  return { chapters: splitChapters(blocks) };
}
