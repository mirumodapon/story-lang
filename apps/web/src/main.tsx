import "@fontsource-variable/literata";
import "@fontsource-variable/literata/wght-italic.css";
import "./styles.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";

import { bundledStories } from "virtual:bundled-stories";

import { DownloadProvider } from "./offline/download-context";
import { createDownloadManager, type DownloadManager } from "./offline/download-manager";
import { createStoryDownloads } from "./offline/story-downloads";
import { UpdatePrompt } from "./pwa/update-prompt";
import { createAppRouter } from "./router";
import { isStandaloneDisplay, restoredLaunchPath } from "./session/launch-path";
import { SessionProvider } from "./session/session-context";
import { loadSession } from "./session/session-state";
import { SettingsProvider } from "./settings/settings-context";
import { createSettingsStore } from "./settings/settings-store";
import { createBundledCatalog } from "./stories/bundled-catalog";
import { IndexedDbStoryRepository } from "./stories/indexed-db-story-repository";
import { browserObjectUrls } from "./stories/load-story-document";
import { createStoryLibrary } from "./stories/story-library";
import { StoryLibraryProvider } from "./stories/story-library-context";

const root = document.getElementById("root");
if (root === null) throw new Error("missing #root element");

const settingsStore = createSettingsStore(window.localStorage);
const bundled = createBundledCatalog(import.meta.env.BASE_URL, (url) => fetch(url));
const library = createStoryLibrary(
  bundled,
  new IndexedDbStoryRepository(window.indexedDB),
  browserObjectUrls,
);
void library.load();
const session = loadSession(window.localStorage);
const launchPath = restoredLaunchPath(
  {
    basename: import.meta.env.BASE_URL,
    currentPath: window.location.pathname,
    isStandalone: isStandaloneDisplay(),
  },
  session?.path,
);
if (launchPath !== undefined) window.history.replaceState(null, "", launchPath);
const downloads: DownloadManager | undefined =
  "caches" in window
    ? createDownloadManager(
        createStoryDownloads(window.caches, import.meta.env.BASE_URL, (url) =>
          fetch(url, { cache: "no-cache" }),
        ),
        bundledStories,
        () => void navigator.storage?.persist?.(),
      )
    : undefined;
void downloads?.refresh();
const router = createAppRouter(import.meta.env.BASE_URL);

createRoot(root).render(
  <StrictMode>
    <SettingsProvider store={settingsStore}>
      <StoryLibraryProvider library={library}>
        <SessionProvider options={{ storage: window.localStorage, restored: session }}>
          {downloads === undefined ? (
            <RouterProvider router={router} />
          ) : (
            <DownloadProvider manager={downloads}>
              <RouterProvider router={router} />
            </DownloadProvider>
          )}
        </SessionProvider>
        <UpdatePrompt />
      </StoryLibraryProvider>
    </SettingsProvider>
  </StrictMode>,
);
