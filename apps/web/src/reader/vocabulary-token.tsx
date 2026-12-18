import type { VocabularyInline } from "@ai-story/story-schema";
import { useState } from "react";

import { useShowOriginal } from "./show-original-context";
import { useWordDetails } from "./word-details-context";

export function VocabularyToken({
  token,
  language,
}: {
  readonly token: VocabularyInline;
  readonly language: string;
}) {
  const details = useWordDetails();
  const [element, setElement] = useState<HTMLButtonElement | null>(null);
  const isActive = element !== null && details.activeAnchor === element;
  const showOriginal = useShowOriginal();

  return (
    <button
      ref={setElement}
      type="button"
      lang={showOriginal ? undefined : language}
      className="vocabulary-token"
      data-original={showOriginal ? "" : undefined}
      data-pos={token.partOfSpeech}
      aria-haspopup="dialog"
      aria-expanded={isActive}
      aria-controls={isActive ? details.popoverId : undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") details.hoverStart(token, event.currentTarget);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") details.hoverEnd();
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) {
          details.hoverStart(token, event.currentTarget);
        }
      }}
      onBlur={(event) => details.focusLeave(event.relatedTarget as Element | null)}
      onClick={(event) => details.activate(token, event.currentTarget)}
    >
      {showOriginal ? token.original : token.target}
    </button>
  );
}
