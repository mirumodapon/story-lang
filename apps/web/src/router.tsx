import { createHashRouter, type RouteObject } from "react-router";

import { AppShell } from "./layout/app-shell";
import { MainLayout } from "./layout/main-layout";
import { LibraryPage } from "./library/library-page";
import { ReaderPage } from "./reader/reader-page";
import { SettingsPage } from "./settings-page/settings-page";

export const APP_ROUTES: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { index: true, element: <LibraryPage /> },
          { path: "archive", element: <LibraryPage shelf="archived" /> },
          { path: "settings", element: <SettingsPage /> },
        ],
      },
      { path: "read/:storyId/:chapter?", element: <ReaderPage /> },
    ],
  },
];

/** Routes live in the URL hash, so any static host serves every page without rewrite rules. */
export function createAppRouter() {
  return createHashRouter(APP_ROUTES);
}
