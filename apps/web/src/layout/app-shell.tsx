import { Outlet, ScrollRestoration } from "react-router";

import { SessionKeeper } from "../session/session-keeper";
import { useDocumentTheme } from "../settings/use-document-theme";

export function AppShell() {
  useDocumentTheme();
  return (
    <>
      <Outlet />
      <ScrollRestoration />
      <SessionKeeper />
    </>
  );
}
