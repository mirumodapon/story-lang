import { cleanup, render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { VocabularyInline } from "@ai-story/story-schema";

import { CAN_HOVER_QUERY } from "../../src/reader/use-media-query";
import { VocabularyToken } from "../../src/reader/vocabulary-token";
import { WordDetailsProvider } from "../../src/reader/word-details-context";
import { installMatchMedia } from "../support/fake-match-media";
import { vocabularyEntry } from "../support/story-fixtures";

const moon = vocabularyEntry({
  id: "moon",
  target: "moon",
  reading: "/muːn/",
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

function renderToken() {
  return render(
    <WordDetailsProvider entries={new Map([["moon", moon]])} targetLanguage="en">
      <p>
        看 <VocabularyToken token={token} language="en" />
      </p>
    </WordDetailsProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("word details on a device that can hover", () => {
  it("shows the word card on hover and hides it after the pointer leaves", async () => {
    installMatchMedia([CAN_HOVER_QUERY]);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderToken();
    const word = screen.getByRole("button", { name: "moon" });

    await user.hover(word);

    const card = screen.getByRole("dialog");
    expect(card.textContent).toContain("月亮的意思");
    expect(card.textContent).toContain("原文：月亮");
    expect(card.textContent).toContain("The moon is round.");
    expect(word.getAttribute("aria-expanded")).toBe("true");

    await user.unhover(word);
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the card open while the pointer moves onto it", async () => {
    installMatchMedia([CAN_HOVER_QUERY]);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderToken();
    const word = screen.getByRole("button", { name: "moon" });

    await user.hover(word);
    await user.unhover(word);
    await user.hover(screen.getByRole("dialog"));
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("closes the card with Escape", async () => {
    installMatchMedia([CAN_HOVER_QUERY]);
    const user = userEvent.setup();
    renderToken();

    await user.hover(screen.getByRole("button", { name: "moon" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("word details on a touch device", () => {
  it("ignores hover and opens a modal when the word is tapped", async () => {
    installMatchMedia([]);
    const user = userEvent.setup();
    renderToken();
    const word = screen.getByRole("button", { name: "moon" });

    await user.hover(word);
    expect(document.querySelector("dialog")).toBeNull();

    await user.click(word);

    const dialog = document.querySelector("dialog");
    expect(dialog?.open).toBe(true);
    expect(dialog?.textContent).toContain("月亮的意思");
  });
});
