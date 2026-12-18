import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import type { VocabularyInline } from "@ai-story/story-schema";

import type { Speech } from "../../src/reader/speech";
import { pickVoice } from "../../src/reader/speech";
import { SpeechProvider } from "../../src/reader/speech-context";
import { VocabularyToken } from "../../src/reader/vocabulary-token";
import { WordDetailsProvider } from "../../src/reader/word-details-context";
import { installMatchMedia } from "../support/fake-match-media";
import { vocabularyEntry } from "../support/story-fixtures";

const moon = vocabularyEntry({
  id: "moon",
  target: "moon",
  meaning: "月亮的意思",
  examples: [{ text: "The moon is round.", translation: "月亮是圓的。" }],
});

const token: VocabularyInline = {
  type: "vocabulary",
  entryId: "moon",
  original: "月亮",
  target: "moon",
  partOfSpeech: "noun",
};

class FakeSpeech implements Speech {
  readonly spoken: { text: string; language: string }[] = [];
  private finish: () => void = () => undefined;

  speak(text: string, language: string, onEnd: () => void): void {
    this.spoken.push({ text, language });
    this.finish = onEnd;
  }

  cancel(): void {}

  end(): void {
    this.finish();
  }
}

async function openWord(speech: Speech | undefined) {
  installMatchMedia([]);
  const user = userEvent.setup();
  render(
    <SpeechProvider speech={speech}>
      <WordDetailsProvider entries={new Map([["moon", moon]])} targetLanguage="en-US">
        <p>
          看 <VocabularyToken token={token} language="en-US" />
        </p>
      </WordDetailsProvider>
    </SpeechProvider>,
  );
  await user.click(screen.getByRole("button", { name: "moon" }));
  const dialog = document.querySelector("dialog");
  if (dialog === null) throw new Error("missing dialog");
  return { user, dialog: within(dialog) };
}

afterEach(cleanup);

describe("pronunciation in the word card", () => {
  it("reads the word aloud when it is tapped and marks it while speaking", async () => {
    const speech = new FakeSpeech();
    const { user, dialog } = await openWord(speech);
    const word = dialog.getByRole("button", { name: "朗讀 moon" });

    await user.click(word);

    expect(speech.spoken).toEqual([{ text: "moon", language: "en-US" }]);
    expect(word.dataset["speaking"]).toBe("true");

    act(() => speech.end());
    expect(word.dataset["speaking"]).toBe("false");
  });

  it("reads example sentences aloud", async () => {
    const speech = new FakeSpeech();
    const { user, dialog } = await openWord(speech);

    await user.click(dialog.getByRole("button", { name: "朗讀例句：The moon is round." }));

    expect(speech.spoken).toEqual([{ text: "The moon is round.", language: "en-US" }]);
  });

  it("shows the word and examples as plain text when the browser cannot speak", async () => {
    const { dialog } = await openWord(undefined);

    expect(dialog.queryByRole("button", { name: /朗讀/ })).toBeNull();
    expect(dialog.getByText("moon")).toBeTruthy();
    expect(dialog.getByText("The moon is round.")).toBeTruthy();
  });
});

function voice(lang: string): SpeechSynthesisVoice {
  return { lang } as SpeechSynthesisVoice;
}

describe("pickVoice", () => {
  it("prefers an exact language match, then the same language from another region", () => {
    const voices = [voice("en-GB"), voice("ja-JP"), voice("en-US")];

    expect(pickVoice(voices, "en-US")).toBe(voices[2]);
    expect(pickVoice(voices, "en")).toBe(voices[0]);
    expect(pickVoice(voices, "ja")).toBe(voices[1]);
    expect(pickVoice(voices, "ko")).toBeUndefined();
  });
});
