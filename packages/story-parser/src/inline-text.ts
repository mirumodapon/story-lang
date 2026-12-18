import type { Inline } from "@ai-story/story-schema";

export function inlinesToText(inlines: readonly Inline[]): string {
  return inlines
    .map((inline) => {
      switch (inline.type) {
        case "text":
        case "code":
          return inline.value;
        case "emphasis":
        case "strong":
        case "link":
          return inlinesToText(inline.children);
        case "break":
          return " ";
        case "vocabulary":
          return inline.original;
      }
    })
    .join("")
    .trim();
}
