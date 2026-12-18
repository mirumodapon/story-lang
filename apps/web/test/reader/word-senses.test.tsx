import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import type { VocabularyInline } from "@ai-story/story-schema";

import { VocabularyToken } from "../../src/reader/vocabulary-token";
import { WordDetailsProvider } from "../../src/reader/word-details-context";
import { installMatchMedia } from "../support/fake-match-media";
import { vocabularyEntry } from "../support/story-fixtures";

afterEach(cleanup);

const lightNoun = vocabularyEntry({
  id: "light-noun",
  target: "light",
  partOfSpeech: "noun",
  meaning: "光；光線",
  otherSenses: [{ partOfSpeech: "verb", meaning: "點燃", examples: [] }],
});
const lightAdjective = vocabularyEntry({
  id: "light-adj",
  target: "light",
  partOfSpeech: "adjective",
  meaning: "輕的",
});

function tokenOf(entryId: string, original: string): VocabularyInline {
  return { type: "vocabulary", entryId, original, target: "light", partOfSpeech: "noun" };
}

describe("words with several meanings", () => {
  it("puts the meaning of the original text first and lists the other ones below", async () => {
    installMatchMedia([]);
    const user = userEvent.setup();
    render(
      <WordDetailsProvider
        entries={
          new Map([
            [lightNoun.id, lightNoun],
            [lightAdjective.id, lightAdjective],
          ])
        }
        targetLanguage="en"
      >
        <p>
          <VocabularyToken token={tokenOf("light-adj", "輕")} language="en" />
        </p>
      </WordDetailsProvider>,
    );

    await user.click(screen.getByRole("button", { name: "light" }));
    const dialog = within(document.querySelector("dialog") as HTMLElement);
    const text = document.querySelector("dialog")?.textContent ?? "";

    expect(text.indexOf("輕的")).toBeLessThan(text.indexOf("其他意思"));
    const others = dialog.getByRole("region", { name: "其他意思" });
    expect(others.textContent).toContain("名詞光；光線");
    expect(others.textContent).toContain("動詞點燃");
    expect(others.textContent).not.toContain("輕的");
  });
});
