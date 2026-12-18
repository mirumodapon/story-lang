import { Outlet, ScrollRestoration } from "react-router";

import { useDocumentTheme } from "../settings/use-document-theme";

export function AppShell() {
  useDocumentTheme();
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
