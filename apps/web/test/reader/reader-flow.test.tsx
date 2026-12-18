import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { APP_ROUTES } from "../../src/router";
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

function renderApp(path: string, store: SettingsStore = createSettingsStore(new MemoryStorage())) {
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

  it("walks through the chapters to the word list and saves progress", async () => {
    const user = userEvent.setup();
    const { store } = renderApp("/read/little-fox/1");

    await user.click(await screen.findByRole("link", { name: "下一章" }));
    await screen.findByRole("heading", { level: 1, name: "第二章" });
    await user.click(screen.getByRole("link", { name: "單字整理" }));

    const wordList = await screen.findByRole("heading", { level: 1, name: "單字整理" });
    const section = wordList.closest("section");
    expect(section?.textContent).toContain("這本故事裡出現了 1 個單字。");
    expect(section?.textContent).toContain("月亮的意思");
    expect(section?.textContent).toContain("2 次");
    expect(section?.textContent).toContain("名詞前常加 the。");
    expect(store.getSnapshot().progress["little-fox"]).toEqual({
      chapterIndex: 2,
      chapterCount: 2,
    });
  });

  it("hides meanings in the word list until each one is revealed", async () => {
    const user = userEvent.setup();
    renderApp("/read/little-fox/words");

    await user.click(await screen.findByRole("checkbox", { name: "遮住意思" }));

    expect(screen.queryByText("月亮的意思")).toBeNull();
    await user.click(screen.getByRole("button", { name: "顯示意思" }));
    expect(screen.getByText("月亮的意思")).toBeTruthy();
  });

  it("resumes at the saved chapter", async () => {
    const store = createSettingsStore(new MemoryStorage());
    store.update((settings) => ({
      ...settings,
      progress: { "little-fox": { chapterIndex: 1, chapterCount: 2 } },
    }));

    renderApp("/read/little-fox", store);

    expect(await screen.findByRole("heading", { level: 1, name: "第二章" })).toBeTruthy();
  });

  it("scrolls back to the paragraph where the reader stopped", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const store = createSettingsStore(new MemoryStorage());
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
      position: { blockIndex: 0, offsetPx: -40 },
    });
  });

  it("explains when the story does not exist", async () => {
    renderApp("/read/missing/1");

    expect(await screen.findByText(/找不到這本故事/)).toBeTruthy();
  });
});
