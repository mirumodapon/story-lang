import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { APP_ROUTES } from "../../src/router";
import type { ReadingMode } from "../../src/settings/settings";
import { withReadingMode } from "../../src/settings/settings-actions";
import { SettingsProvider } from "../../src/settings/settings-context";
import { createSettingsStore, type SettingsStore } from "../../src/settings/settings-store";
import { StoryCatalogProvider, staticCatalogSource } from "../../src/stories/story-catalog-context";
import { installMatchMedia } from "../support/fake-match-media";
import { MemoryStorage } from "../support/memory-storage";
import { memoryCatalog, memoryFiles, storyConfig } from "../support/story-fixtures";

const STORY_MARKDOWN = [
  "# 小狐狸與月亮",
  "",
  "## 第一章",
  "",
  "小狐狸看著月亮，走到河邊。",
  "",
  "## 第二章",
  "",
  "月亮跟著牠回家。",
].join("\n");

function storeWith(readingMode: ReadingMode): SettingsStore {
  const store = createSettingsStore(new MemoryStorage());
  store.update(withReadingMode(readingMode));
  return store;
}

function renderApp(path: string, store: SettingsStore = storeWith("scroll")) {
  installMatchMedia([]);
  const catalog = memoryCatalog([
    {
      entry: { id: "little-fox", origin: "bundled", config: storyConfig() },
      files: memoryFiles({ "story.md": STORY_MARKDOWN }),
    },
  ]);
  const router = createMemoryRouter(APP_ROUTES, { initialEntries: [path] });
  render(
    <SettingsProvider store={store}>
      <StoryCatalogProvider source={staticCatalogSource(catalog)}>
        <RouterProvider router={router} />
      </StoryCatalogProvider>
    </SettingsProvider>,
  );
  return { router, store };
}

afterEach(cleanup);

function toolbarVisibility() {
  return [
    screen.getByRole("banner", { hidden: true }),
    screen.getByRole("navigation", { name: "章節", hidden: true }),
  ].map((bar) => bar.dataset["visible"]);
}

function toolbar() {
  return within(screen.getByRole("navigation", { name: "章節" }));
}

describe("reading a story", () => {
  it("lists stories in the library with their languages and word count", async () => {
    renderApp("/");

    const link = await screen.findByRole("link", { name: /小狐狸與月亮/ });

    expect(link.textContent).toContain("中文故事，學英文");
    expect(link.textContent).toContain("2 個單字");
    expect(link.textContent).toContain("還沒開始");
  });

  it("opens the first chapter and replaces only enabled words", async () => {
    renderApp("/read/little-fox");

    const heading = await screen.findByRole("heading", { level: 1, name: "第一章" });
    const article = heading.closest("article");

    expect(screen.getByRole("button", { name: "moon" })).toBeTruthy();
    expect(article?.textContent).toContain("走到河邊");
    expect(article?.textContent).not.toContain("river");
  });

  it("walks through the chapters to the end page and on to the word list", async () => {
    const user = userEvent.setup();
    const { store } = renderApp("/read/little-fox/1");

    await screen.findByRole("heading", { level: 1, name: "第一章" });
    await user.click(toolbar().getByRole("link", { name: "下一章" }));
    await screen.findByRole("heading", { level: 1, name: "第二章" });
    expect(toolbar().getByRole("button", { name: "第 2 章，共 2 章" })).toBeTruthy();
    await user.click(toolbar().getByRole("link", { name: "讀完了" }));

    const end = await screen.findByRole("heading", { level: 1, name: "小狐狸與月亮" });
    expect(end.closest("section")?.textContent).toContain("一路上遇到 1 個單字");
    expect(screen.queryByRole("heading", { name: "單字整理" })).toBeNull();
    await user.click(screen.getByRole("link", { name: "看單字整理" }));

    const wordList = await screen.findByRole("heading", { level: 1, name: "單字整理" });
    const section = wordList.closest("section");
    expect(section?.textContent).toContain("這本故事裡出現了 1 個單字。");
    expect(section?.textContent).toContain("月亮的意思");
    expect(section?.textContent).not.toContain("2 次");
    expect(section?.textContent).not.toContain("第一次出現");
    expect(section?.textContent).toContain("名詞前常加 the。");
    expect(store.getSnapshot().progress["little-fox"]).toEqual({
      chapterIndex: 2,
      chapterCount: 2,
      percent: 100,
    });
  });

  it("shows the original words while the original-text button is pressed", async () => {
    const user = userEvent.setup();
    renderApp("/read/little-fox/1");
    const heading = await screen.findByRole("heading", { level: 1, name: "第一章" });
    const article = heading.closest("article");
    const toggle = screen.getByRole("button", { name: "顯示原文" });

    await user.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(article?.textContent).toContain("小狐狸看著月亮");
    expect(screen.queryByRole("button", { name: "moon" })).toBeNull();
    expect(screen.getByRole("button", { name: "月亮" })).toBeTruthy();

    await user.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: "moon" })).toBeTruthy();
  });

  it("offers to archive the book on the end page, with a way back", async () => {
    const user = userEvent.setup();
    const { store } = renderApp("/read/little-fox/end");

    await user.click(await screen.findByRole("button", { name: "封存這本書" }));
    expect(store.getSnapshot().archived).toEqual(["little-fox"]);
    expect(screen.getByText(/已封存/)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "移回書櫃" }));
    expect(store.getSnapshot().archived).toEqual([]);
    expect(screen.getByRole("button", { name: "封存這本書" })).toBeTruthy();
  });

  it("reopens a finished book at its end page", async () => {
    const store = storeWith("scroll");
    store.update((settings) => ({
      ...settings,
      progress: { "little-fox": { chapterIndex: 2, chapterCount: 2 } },
    }));
    renderApp("/read/little-fox", store);

    expect(await screen.findByRole("button", { name: "封存這本書" })).toBeTruthy();
  });

  it("hides meanings in the word list until each one is revealed", async () => {
    const user = userEvent.setup();
    renderApp("/read/little-fox/words");

    await user.click(await screen.findByRole("checkbox", { name: "遮住意思" }));

    expect(screen.queryByText("月亮的意思")).toBeNull();
    await user.click(screen.getByRole("button", { name: "顯示意思" }));
    expect(screen.getByText("月亮的意思")).toBeTruthy();
  });

  it("opens the word card from the word list", async () => {
    const user = userEvent.setup();
    renderApp("/read/little-fox/words");

    await user.click(await screen.findByRole("button", { name: "moon" }));

    const dialog = document.querySelector("dialog[open]");
    expect(dialog?.textContent).toContain("月亮的意思");
    expect(dialog?.textContent).toContain("原文：月亮");
  });

  it("resumes at the saved chapter", async () => {
    const store = storeWith("scroll");
    store.update((settings) => ({
      ...settings,
      progress: { "little-fox": { chapterIndex: 1, chapterCount: 2 } },
    }));

    renderApp("/read/little-fox", store);

    expect(await screen.findByRole("heading", { level: 1, name: "第二章" })).toBeTruthy();
  });

  it("scrolls back to the paragraph where the reader stopped", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const store = storeWith("scroll");
    store.update((settings) => ({
      ...settings,
      progress: {
        "little-fox": {
          chapterIndex: 1,
          chapterCount: 2,
          position: { blockIndex: 0, offsetPx: -120 },
        },
      },
    }));

    renderApp("/read/little-fox", store);

    await screen.findByRole("heading", { level: 1, name: "第二章" });
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 120));
    scrollTo.mockRestore();
  });

  it("remembers the paragraph at the top of the screen when the app is hidden", async () => {
    const { store } = renderApp("/read/little-fox/1");
    const heading = await screen.findByRole("heading", { level: 1, name: "第一章" });
    const paragraph = heading.closest("article")?.querySelector("p");
    if (paragraph === null || paragraph === undefined) throw new Error("missing paragraph");
    paragraph.getBoundingClientRect = () => ({ top: -40, bottom: 200 }) as DOMRect;

    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });

    expect(store.getSnapshot().progress["little-fox"]).toEqual({
      chapterIndex: 0,
      chapterCount: 2,
      percent: 0,
      position: { blockIndex: 0, offsetPx: -40 },
    });
  });

  it("hides the toolbars on a tap on the text and brings them back on the next one", async () => {
    const user = userEvent.setup();
    renderApp("/read/little-fox/1");
    const heading = await screen.findByRole("heading", { level: 1, name: "第一章" });
    const paragraph = heading.closest("article")?.querySelector("p");
    if (paragraph === null || paragraph === undefined) throw new Error("missing paragraph");

    await user.click(paragraph);
    expect(toolbarVisibility()).toEqual(["false", "false"]);

    await user.click(screen.getByRole("button", { name: "moon" }));
    await user.keyboard("{Escape}");
    expect(toolbarVisibility()).toEqual(["false", "false"]);

    await user.click(paragraph);
    expect(toolbarVisibility()).toEqual(["true", "true"]);
  });

  it("explains when the story does not exist", async () => {
    renderApp("/read/missing/1");

    expect(await screen.findByText(/找不到這本故事/)).toBeTruthy();
  });
});
