import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import type { AppUpdates, UpdateCheckResult } from "../../src/pwa/app-updates";
import { createBackup } from "../../src/settings/backup";
import { DEFAULT_SETTINGS } from "../../src/settings/settings";
import { SettingsProvider } from "../../src/settings/settings-context";
import { createSettingsStore } from "../../src/settings/settings-store";
import { SettingsPage } from "../../src/settings-page/settings-page";
import { MemoryStoryRepository } from "../../src/stories/imported-story";
import { createStoryLibrary } from "../../src/stories/story-library";
import { StoryLibraryProvider } from "../../src/stories/story-library-context";
import { installMatchMedia } from "../support/fake-match-media";
import { MemoryStorage } from "../support/memory-storage";
import { memoryCatalog, memoryFiles, storyConfig } from "../support/story-fixtures";

const IMPORT_CONFIG = {
  title: "匯入的故事",
  sourceLanguage: "zh-TW",
  targetLanguage: "ja",
  source: "story.txt",
  vocabulary: [{ id: "neko", match: ["貓"], target: "猫", partOfSpeech: "noun", meaning: "貓" }],
};

class FakeUpdates implements AppUpdates {
  applied = 0;

  constructor(private readonly results: UpdateCheckResult[]) {}

  check(): Promise<UpdateCheckResult> {
    return Promise.resolve(this.results.shift() ?? "latest");
  }

  apply(): void {
    this.applied += 1;
  }
}

async function renderSettings({
  answer = true,
  updates = new FakeUpdates([]),
}: { answer?: boolean; updates?: AppUpdates } = {}) {
  installMatchMedia([]);
  const store = createSettingsStore(new MemoryStorage());
  const repository = new MemoryStoryRepository();
  const bundled = memoryCatalog([
    {
      entry: { id: "little-fox", origin: "bundled", config: storyConfig() },
      files: memoryFiles({}),
    },
  ]);
  const library = createStoryLibrary(bundled, repository, {
    create: () => "blob:x",
    revoke: () => undefined,
  });
  await library.load();
  const confirmations: string[] = [];
  render(
    <SettingsProvider store={store}>
      <StoryLibraryProvider library={library}>
        <MemoryRouter>
          <SettingsPage
            confirm={(message) => {
              confirmations.push(message);
              return answer;
            }}
            now={() => new Date("2026-12-18T00:00:00Z")}
            updates={updates}
            version="1.0.0"
            buildTime="2026.12.19 10:30"
          />
        </MemoryRouter>
      </StoryLibraryProvider>
    </SettingsProvider>,
  );
  return { store, library, repository, confirmations, user: userEvent.setup() };
}

afterEach(cleanup);

describe("settings page", () => {
  it("changes the theme and part-of-speech coloring", async () => {
    const { store, user } = await renderSettings();

    await user.click(screen.getByRole("radio", { name: /ayu Dark/ }));
    await user.click(screen.getByRole("checkbox", { name: /依詞性為單字上色/ }));

    expect(store.getSnapshot().theme).toBe("ayu-dark");
    expect(store.getSnapshot().colorByPartOfSpeech).toBe(false);
  });

  it("switches between turning pages and scrolling", async () => {
    const { store, user } = await renderSettings();

    expect(screen.getByRole("radio", { name: /翻頁/ })).toHaveProperty("checked", true);
    await user.click(screen.getByRole("radio", { name: /捲動/ }));

    expect(store.getSnapshot().readingMode).toBe("scroll");
  });

  it("no longer offers per-word switches", async () => {
    await renderSettings();

    expect(screen.queryByRole("heading", { name: "抽換詞" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: /moon/ })).toBeNull();
  });

  it("imports a story folder and lists it for deletion", async () => {
    const { library, user } = await renderSettings();
    const files = [
      new File([JSON.stringify(IMPORT_CONFIG)], "story.json", { type: "application/json" }),
      new File(["一隻貓"], "story.txt", { type: "text/plain" }),
    ];

    await user.upload(screen.getByLabelText("匯入故事資料夾"), files);

    expect(await screen.findByText("已匯入《匯入的故事》。")).toBeTruthy();
    const section = screen.getByRole("region", { name: "匯入的故事" });
    expect(within(section).getByText("匯入的故事", { selector: "span" })).toBeTruthy();
    expect(library.importedStories().map((story) => story.id)).toEqual(["story"]);
  });

  it("explains why a folder cannot be imported", async () => {
    const { user } = await renderSettings();

    await user.upload(screen.getByLabelText("匯入故事資料夾"), [new File(["x"], "notes.txt")]);

    expect(await screen.findByText("資料夾裡找不到 story.json。")).toBeTruthy();
  });

  it("deletes an imported story only after confirmation, with its settings", async () => {
    const { library, store, confirmations, user } = await renderSettings();
    await library.save({
      id: "mine",
      importedAt: "2026-01-01",
      config: storyConfig({ title: "我的故事" }),
      files: { "story.md": new Uint8Array() },
    });
    store.update((settings) => ({
      ...settings,
      progress: { mine: { chapterIndex: 0, chapterCount: 1 } },
    }));

    await user.click(await screen.findByRole("button", { name: "刪除《我的故事》" }));

    expect(confirmations).toHaveLength(1);
    expect(library.importedStories()).toEqual([]);
    expect(store.getSnapshot().progress).toEqual({});
  });

  it("restores a backup file", async () => {
    const { library, store, user } = await renderSettings();
    const backup = createBackup(
      {
        settings: { ...DEFAULT_SETTINGS, theme: "ayu-mirage" },
        stories: [
          {
            id: "restored",
            importedAt: "2026-01-01",
            config: storyConfig({ title: "還原的故事" }),
            files: { "story.md": new TextEncoder().encode("# 一") },
          },
        ],
      },
      new Date("2026-12-01T00:00:00Z"),
    );

    await user.upload(screen.getByLabelText("從備份還原"), new File([backup], "backup.json"));

    expect(await screen.findByText("已從備份還原，加入了 1 本故事。")).toBeTruthy();
    expect(store.getSnapshot().theme).toBe("ayu-mirage");
    expect(library.importedStories().map((story) => story.id)).toEqual(["restored"]);
  });

  it("keeps everything as it was when a restore is cancelled or the file is not a backup", async () => {
    const { store, user } = await renderSettings({ answer: false });
    const backup = createBackup(
      { settings: { ...DEFAULT_SETTINGS, theme: "ayu-mirage" }, stories: [] },
      new Date(),
    );

    await user.upload(screen.getByLabelText("從備份還原"), new File([backup], "backup.json"));
    expect(store.getSnapshot().theme).toBe("system");

    await user.upload(screen.getByLabelText("從備份還原"), new File(["{}"], "other.json"));
    expect(await screen.findByText(/這不是有效的備份檔/)).toBeTruthy();
  });

  it("checks for a new version and offers to switch to it", async () => {
    const updates = new FakeUpdates(["latest", "available"]);
    const { user } = await renderSettings({ updates });
    const section = within(screen.getByRole("region", { name: "更新" }));

    await user.click(section.getByRole("button", { name: "檢查更新" }));
    expect(await section.findByText("已經是最新版本。")).toBeTruthy();
    expect(section.queryByRole("button", { name: "更新並重新載入" })).toBeNull();

    await user.click(section.getByRole("button", { name: "檢查更新" }));
    await user.click(await section.findByRole("button", { name: "更新並重新載入" }));
    expect(updates.applied).toBe(1);
  });

  it("shows the version and when it was built", async () => {
    await renderSettings();

    const about = screen.getByRole("region", { name: "關於" });
    expect(within(about).getByText("版本").nextElementSibling?.textContent).toBe("1.0.0");
    expect(within(about).getByText("建置時間").nextElementSibling?.textContent).toBe(
      "2026.12.19 10:30",
    );
  });

  it("links to the source code on GitHub", async () => {
    await renderSettings();

    const link = screen.getByRole("link", { name: "在 GitHub 上查看" });
    expect(link.getAttribute("href")).toBe("https://github.com/mirumodapon/story-lang/");
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it("says when the check cannot reach the server", async () => {
    const { user } = await renderSettings({ updates: new FakeUpdates(["offline"]) });

    await user.click(screen.getByRole("button", { name: "檢查更新" }));

    expect(await screen.findByText(/無法連線/)).toBeTruthy();
  });
});
