import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { DownloadProvider } from "../../src/offline/download-context";
import { createDownloadManager } from "../../src/offline/download-manager";
import { createStoryDownloads } from "../../src/offline/story-downloads";
import { APP_ROUTES } from "../../src/router";
import { SettingsProvider } from "../../src/settings/settings-context";
import { createSettingsStore } from "../../src/settings/settings-store";
import { bundledStoryFiles } from "../../src/stories/bundled-story-files";
import { StoryCatalogProvider, staticCatalogSource } from "../../src/stories/story-catalog-context";
import { installMatchMedia } from "../support/fake-match-media";
import { MemoryCacheStorage, fakeFetcher } from "../support/memory-cache-storage";
import { MemoryStorage } from "../support/memory-storage";
import { memoryCatalog, memoryFiles, storyConfig } from "../support/story-fixtures";

let confirmAnswer = true;
const originalConfirm = window.confirm;

afterEach(() => {
  cleanup();
  window.confirm = originalConfirm;
});

describe("downloading stories for offline reading", () => {
  it("downloads a bundled story from the library and offers to remove it", async () => {
    installMatchMedia([]);
    window.confirm = () => confirmAnswer;
    const user = userEvent.setup();
    const manager = createDownloadManager(
      createStoryDownloads(
        new MemoryCacheStorage().asCacheStorage(),
        "/",
        fakeFetcher({ "/stories/little-fox/story.md": "# 小狐狸" }),
      ),
      [{ id: "little-fox", files: ["story.md"], revision: "r1" }],
    );
    const catalog = memoryCatalog([
      {
        entry: { id: "little-fox", origin: "bundled", config: storyConfig() },
        files: memoryFiles({}),
      },
    ]);
    render(
      <SettingsProvider store={createSettingsStore(new MemoryStorage())}>
        <StoryCatalogProvider source={staticCatalogSource(catalog)}>
          <DownloadProvider manager={manager}>
            <RouterProvider router={createMemoryRouter(APP_ROUTES, { initialEntries: ["/"] })} />
          </DownloadProvider>
        </StoryCatalogProvider>
      </SettingsProvider>,
    );

    const choose = async (item: string): Promise<void> => {
      await user.click(await screen.findByRole("button", { name: "小狐狸與月亮 的選項" }));
      await user.click(await screen.findByRole("menuitem", { name: item }));
    };

    await choose("下載到這台裝置");
    await waitFor(() =>
      expect(screen.getByRole("link", { name: /小狐狸與月亮/ }).textContent).toContain("已下載"),
    );

    confirmAnswer = false;
    await choose("移除下載");
    expect(screen.getByRole("link", { name: /小狐狸與月亮/ }).textContent).toContain("已下載");

    confirmAnswer = true;
    await choose("移除下載");
    await waitFor(() =>
      expect(screen.getByRole("link", { name: /小狐狸與月亮/ }).textContent).not.toContain(
        "已下載",
      ),
    );
    await user.click(screen.getByRole("button", { name: "小狐狸與月亮 的選項" }));
    expect(screen.getByRole("menuitem", { name: "下載到這台裝置" })).toBeTruthy();
  });

  it("explains that a story must be downloaded when it cannot be fetched offline", async () => {
    const files = bundledStoryFiles("/", "little-fox", fakeFetcher({}, { value: false }));

    await expect(files.readFile("story.md")).rejects.toThrow("這本故事還沒下載到這台裝置");
  });
});
