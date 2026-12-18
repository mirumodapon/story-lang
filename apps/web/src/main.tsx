import "@fontsource-variable/literata";
import "@fontsource-variable/literata/wght-italic.css";
import "./styles.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";

import { UpdatePrompt } from "./pwa/update-prompt";
import { createAppRouter } from "./router";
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
const router = createAppRouter(import.meta.env.BASE_URL);

createRoot(root).render(
  <StrictMode>
    <SettingsProvider store={settingsStore}>
      <StoryLibraryProvider library={library}>
        <RouterProvider router={router} />
        <UpdatePrompt />
      </StoryLibraryProvider>
    </SettingsProvider>
  </StrictMode>,
);
