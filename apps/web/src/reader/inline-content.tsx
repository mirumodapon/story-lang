import type { Inline } from "@ai-story/story-schema";

import { VocabularyToken } from "./vocabulary-token";

export function InlineContent({
  inlines,
  targetLanguage,
}: {
  readonly inlines: readonly Inline[];
  readonly targetLanguage: string;
}) {
  return inlines.map((inline, index) => {
    const key = `${index}`;
    switch (inline.type) {
      case "text":
        return inline.value;
      case "emphasis":
        return (
          <em key={key}>
            <InlineContent inlines={inline.children} targetLanguage={targetLanguage} />
          </em>
        );
      case "strong":
        return (
          <strong key={key} className="font-semibold">
            <InlineContent inlines={inline.children} targetLanguage={targetLanguage} />
          </strong>
        );
      case "link":
        return (
          <a key={key} href={inline.href} target="_blank" rel="noreferrer" className="link">
            <InlineContent inlines={inline.children} targetLanguage={targetLanguage} />
          </a>
        );
      case "code":
        return (
          <code key={key} className="rounded bg-base-200 px-1 font-mono text-[0.85em]">
            {inline.value}
          </code>
        );
      case "break":
        return <br key={key} />;
      case "vocabulary":
        return <VocabularyToken key={key} token={inline} language={targetLanguage} />;
    }
  });
}
