import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { CAN_HOVER_QUERY } from "../../src/reader/use-media-query";
import { APP_ROUTES } from "../../src/router";
import { SettingsProvider } from "../../src/settings/settings-context";
import { createSettingsStore } from "../../src/settings/settings-store";
import { StoryCatalogProvider, staticCatalogSource } from "../../src/stories/story-catalog-context";
import { installMatchMedia } from "../support/fake-match-media";
import { MemoryStorage } from "../support/memory-storage";
import { memoryCatalog, memoryFiles, storyConfig } from "../support/story-fixtures";

const STORY_MARKDOWN = [
  "# 小狐狸與月亮",
  "",
  "## 第一章",
  "",
  "第一頁，小狐狸醒了。",
  "",
  "<!-- pagebreak -->",
  "",
  "第二頁，牠看見月亮。",
  "",
  "## 第二章",
  "",
  "第三頁，牠回家了。",
].join("\n");

function renderApp(
  path: string,
  { canHover = false, store = createSettingsStore(new MemoryStorage()) } = {},
) {
  installMatchMedia(canHover ? [CAN_HOVER_QUERY] : []);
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
  return { router, store, user: userEvent.setup() };
}

function pageText(): string {
  return document.querySelector(".paged-columns")?.textContent ?? "";
}

async function positionButton(name: string) {
  const bar = await screen.findByRole("navigation", { name: "章節", hidden: true });
  return within(bar).findByRole("button", { name, hidden: true });
}

function toolbar(): HTMLElement {
  return screen.getByRole("navigation", { name: "章節", hidden: true });
}

afterEach(cleanup);

describe("turning pages", () => {
  it("shows one page at a time and moves through the author's pages with the arrow keys", async () => {
    const { user } = renderApp("/read/little-fox/1");

    await screen.findByRole("heading", { level: 1, name: "第一章" });
    expect(await positionButton("第 1 章　1 / 2")).toBeTruthy();
    expect(pageText()).toContain("第一頁");
    expect(pageText()).not.toContain("第二頁");

    await user.keyboard("{ArrowRight}");

    expect(await positionButton("第 1 章　2 / 2")).toBeTruthy();
    expect(pageText()).toContain("第二頁");
    expect(screen.queryByRole("heading", { level: 1, name: "第一章" })).toBeNull();
  });

  it("continues into the next chapter and back to the end of the previous one", async () => {
    const { user, router } = renderApp("/read/little-fox/1");
    await positionButton("第 1 章　1 / 2");

    await user.keyboard("{ArrowRight}");
    await positionButton("第 1 章　2 / 2");
    await user.keyboard("{ArrowRight}");

    expect(await screen.findByRole("heading", { level: 1, name: "第二章" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/read/little-fox/2");

    await user.keyboard("{ArrowLeft}");

    expect(await positionButton("第 1 章　2 / 2")).toBeTruthy();
    expect(pageText()).toContain("第二頁");
  });

  it("reopens the story on the page where reading stopped", async () => {
    const first = renderApp("/read/little-fox/1");
    await positionButton("第 1 章　1 / 2");
    await first.user.keyboard("{ArrowRight}");
    await positionButton("第 1 章　2 / 2");

    expect(first.store.getSnapshot().progress["little-fox"]?.position).toEqual({
      blockIndex: 1,
      offsetPx: 0,
    });
    cleanup();

    renderApp("/read/little-fox", { store: first.store });

    expect(await positionButton("第 1 章　2 / 2")).toBeTruthy();
    expect(pageText()).toContain("第二頁");
  });

  it("offers page buttons with a mouse", async () => {
    const { user } = renderApp("/read/little-fox/1", { canHover: true });
    await positionButton("第 1 章　1 / 2");

    await user.click(screen.getByRole("button", { name: "下一頁" }));
    expect(await positionButton("第 1 章　2 / 2")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "上一頁" }));
    expect(await positionButton("第 1 章　1 / 2")).toBeTruthy();
  });

  it("shows and hides the toolbars with a tap in the middle of the page on touch screens", async () => {
    const { user } = renderApp("/read/little-fox/1");
    await positionButton("第 1 章　1 / 2");

    await user.click(screen.getByText("第一頁，小狐狸醒了。"));
    expect(toolbar().dataset["visible"]).toBe("false");

    await user.click(screen.getByText("第一頁，小狐狸醒了。"));
    expect(toolbar().dataset["visible"]).toBe("true");
  });
});
