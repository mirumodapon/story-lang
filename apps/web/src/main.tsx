import "@fontsource-variable/literata";
import "@fontsource-variable/literata/wght-italic.css";
import "./styles.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";

import { createAppRouter } from "./router";
import { SettingsProvider } from "./settings/settings-context";
import { createSettingsStore } from "./settings/settings-store";
import { createBundledCatalog } from "./stories/bundled-catalog";
import { StoryCatalogProvider } from "./stories/story-catalog-context";

const root = document.getElementById("root");
if (root === null) throw new Error("missing #root element");

const settingsStore = createSettingsStore(window.localStorage);
const catalog = createBundledCatalog(import.meta.env.BASE_URL, (url) => fetch(url));
const router = createAppRouter(import.meta.env.BASE_URL);

createRoot(root).render(
  <StrictMode>
    <SettingsProvider store={settingsStore}>
      <StoryCatalogProvider catalog={catalog}>
        <RouterProvider router={router} />
      </StoryCatalogProvider>
    </SettingsProvider>
  </StrictMode>,
);
