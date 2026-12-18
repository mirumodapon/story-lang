import { createBrowserRouter, type RouteObject } from "react-router";

import { AppShell } from "./layout/app-shell";
import { LibraryPage } from "./library/library-page";
import { ReaderPage } from "./reader/reader-page";

export const APP_ROUTES: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <LibraryPage /> },
      { path: "read/:storyId/:chapter?", element: <ReaderPage /> },
    ],
  },
];

export function createAppRouter(basename: string) {
  return createBrowserRouter(APP_ROUTES, { basename });
}
