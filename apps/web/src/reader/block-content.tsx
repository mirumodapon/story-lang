import type { Block } from "@ai-story/story-schema";

import { InlineContent } from "./inline-content";

const HEADING_CLASSES = {
  1: "text-[1.95rem] leading-tight font-semibold",
  2: "text-[1.56rem] leading-snug font-semibold",
  3: "text-[1.25rem] font-semibold",
  4: "text-[1.25rem] font-medium",
  5: "text-base font-semibold",
  6: "text-base font-medium",
} as const;

export function BlockContent({
  blocks,
  targetLanguage,
}: {
  readonly blocks: readonly Block[];
  readonly targetLanguage: string;
}) {
  return blocks.map((block, index) => {
    const key = `${index}`;
    switch (block.type) {
      case "heading": {
        const Tag = `h${Math.min(block.level + 1, 6)}` as "h2";
        return (
          <Tag key={key} className={`${HEADING_CLASSES[block.level]} pt-4`}>
            <InlineContent inlines={block.children} targetLanguage={targetLanguage} />
          </Tag>
        );
      }
      case "paragraph":
        return (
          <p key={key}>
            <InlineContent inlines={block.children} targetLanguage={targetLanguage} />
          </p>
        );
      case "blockquote":
        return (
          <blockquote
            key={key}
            className="border-s-2 border-base-content/20 ps-5 italic text-base-content/85"
          >
            <div className="space-y-[1em]">
              <BlockContent blocks={block.children} targetLanguage={targetLanguage} />
            </div>
          </blockquote>
        );
      case "list": {
        const List = block.ordered ? "ol" : "ul";
        return (
          <List
            key={key}
            className={`${block.ordered ? "list-decimal" : "list-disc"} space-y-2 ps-6`}
          >
            {block.items.map((item, itemIndex) => (
              <li key={`${itemIndex}`} className="space-y-2">
                <BlockContent blocks={item} targetLanguage={targetLanguage} />
              </li>
            ))}
          </List>
        );
      }
      case "image":
        return (
          <figure key={key} className="my-8">
            <img
              src={block.src}
              alt={block.alt}
              loading="lazy"
              className="mx-auto max-h-[70vh] rounded-box"
            />
          </figure>
        );
      case "code":
        return (
          <pre key={key} className="overflow-x-auto rounded-box bg-base-200 p-4 font-mono text-sm">
            {block.value}
          </pre>
        );
      case "rule":
        return <hr key={key} className="mx-auto my-10 w-16 border-base-content/20" />;
      case "pageBreak":
        return null;
    }
  });
}
