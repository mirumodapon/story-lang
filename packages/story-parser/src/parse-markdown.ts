import type { StoryDocument } from "@ai-story/story-schema";
import MarkdownIt from "markdown-it";

import { htmlToBlocks } from "./html-to-blocks";
import { splitChapters } from "./split-chapters";

// Raw HTML is allowed through because htmlToBlocks rebuilds the document from a safe subset;
// escaping it instead would show the tags to the reader as text.
const markdown = new MarkdownIt({ html: true, linkify: true });

export function parseMarkdown(text: string): StoryDocument {
  const html = markdown.render(text);
  const page = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const blocks = htmlToBlocks(page.body, { resolveImage: (src) => src });
  return { chapters: splitChapters(blocks) };
}
