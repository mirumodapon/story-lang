import { createBrowserRouter, type RouteObject } from "react-router";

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
          { path: "settings", element: <SettingsPage /> },
        ],
      },
      { path: "read/:storyId/:chapter?", element: <ReaderPage /> },
    ],
  },
];

export function createAppRouter(basename: string) {
  return createBrowserRouter(APP_ROUTES, { basename });
}
