import { IconBooks, IconSettings, type Icon } from "@tabler/icons-react";
import { Link, Outlet, useLocation } from "react-router";

import { t } from "../i18n/messages";

interface Destination {
  readonly to: string;
  readonly label: string;
  readonly icon: Icon;
  readonly paths: readonly string[];
}

const DESTINATIONS: readonly Destination[] = [
  { to: "/", label: t("nav.library"), icon: IconBooks, paths: ["/", "/archive"] },
  { to: "/settings", label: t("nav.settings"), icon: IconSettings, paths: ["/settings"] },
];

/** Library and settings: a header with the app name, and tabs that sit at the bottom on phones. */
export function MainLayout() {
  const { pathname } = useLocation();
  return (
    <div className="app-frame">
      <header className="mx-auto flex h-14 max-w-3xl items-center justify-between px-6">
        <Link to="/" className="font-serif text-lg">
          {t("appName")}
        </Link>
        <nav className="app-tabs" aria-label={t("nav.main")}>
          {DESTINATIONS.map(({ to, label, icon: TabIcon, paths }) => (
            <Link
              key={to}
              to={to}
              className="app-tab"
              aria-current={paths.includes(pathname) ? "page" : undefined}
            >
              <TabIcon className="app-tab-icon" stroke={1.75} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
