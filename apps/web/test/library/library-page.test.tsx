import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { APP_ROUTES } from "../../src/router";
import { withLastRead } from "../../src/settings/settings-actions";
import { SettingsProvider } from "../../src/settings/settings-context";
import { createSettingsStore } from "../../src/settings/settings-store";
import { StoryCatalogProvider, staticCatalogSource } from "../../src/stories/story-catalog-context";
import { installMatchMedia } from "../support/fake-match-media";
import { MemoryStorage } from "../support/memory-storage";
import { memoryCatalog, memoryFiles, storyConfig } from "../support/story-fixtures";

const MARKDOWN = "# 書\n\n## 第一章\n\n小狐狸看著月亮。";

function renderLibrary(path = "/") {
  installMatchMedia([]);
  const store = createSettingsStore(new MemoryStorage());
  const catalog = memoryCatalog([
    {
      entry: {
        id: "fox",
        origin: "bundled",
        config: storyConfig({ title: "小狐狸", author: "阿明", published: "2025-03-08" }),
      },
      files: memoryFiles({ "story.md": MARKDOWN }),
    },
    {
      entry: {
        id: "owl",
        origin: "bundled",
        config: storyConfig({ title: "貓頭鷹", published: "2026-12" }),
      },
      files: memoryFiles({ "story.md": MARKDOWN }),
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
  return { store, router, user: userEvent.setup() };
}

async function shelfTitles(): Promise<string[]> {
  const links = await screen.findAllByRole("link", { name: /小狐狸|貓頭鷹/ });
  return links.map((link) => (link.textContent?.startsWith("小狐狸") ? "小狐狸" : "貓頭鷹"));
}

afterEach(cleanup);

describe("library shelf", () => {
  it("shows a story's details from its menu", async () => {
    const { user } = renderLibrary();

    await user.click(await screen.findByRole("button", { name: "小狐狸 的選項" }));
    await user.click(screen.getByRole("menuitem", { name: "資訊" }));

    const dialog = screen.getByRole("dialog", { name: "小狐狸" });
    const value = (label: string) =>
      within(dialog).getByText(label).nextElementSibling?.textContent;
    expect(value("作者")).toBe("阿明");
    expect(value("出版")).toBe("2025 年 3 月 8 日");
    expect(value("語言")).toBe("中文故事，學英文");
    expect(value("單字")).toBe("2 個");
    expect(value("來源")).toBe("內建");
    expect(value("閱讀進度")).toBe("還沒開始");
    expect(within(dialog).queryByText("上次閱讀")).toBeNull();
  });

  it("sorts by publication date, or by the story read most recently", async () => {
    const { store, user } = renderLibrary();
    expect(await shelfTitles()).toEqual(["貓頭鷹", "小狐狸"]);

    store.update(withLastRead("fox", 5_000));
    await user.selectOptions(screen.getByRole("combobox", { name: "排序" }), "上次閱讀");

    expect(store.getSnapshot().librarySort).toBe("lastRead");
    expect(await shelfTitles()).toEqual(["小狐狸", "貓頭鷹"]);
  });

  it("records when a story was last opened", async () => {
    const before = Date.now();
    const { store } = renderLibrary("/read/fox");

    await waitFor(() => {
      expect(store.getSnapshot().lastRead["fox"]).toBeGreaterThanOrEqual(before);
    });
    expect(store.getSnapshot().lastRead["owl"]).toBeUndefined();
  });
});
