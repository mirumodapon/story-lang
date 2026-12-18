import { IconBooks, IconSettings, type Icon } from "@tabler/icons-react";
import { Link, NavLink, Outlet } from "react-router";

import { t } from "../i18n/messages";

interface Destination {
  readonly to: string;
  readonly label: string;
  readonly icon: Icon;
}

const DESTINATIONS: readonly Destination[] = [
  { to: "/", label: t("nav.library"), icon: IconBooks },
  { to: "/settings", label: t("nav.settings"), icon: IconSettings },
];

/** Library and settings: a header with the app name, and tabs that sit at the bottom on phones. */
export function MainLayout() {
  return (
    <div className="app-frame">
      <header className="mx-auto flex h-14 max-w-3xl items-center justify-between px-6">
        <Link to="/" className="font-serif text-lg">
          {t("appName")}
        </Link>
        <nav className="app-tabs" aria-label={t("nav.main")}>
          {DESTINATIONS.map(({ to, label, icon: TabIcon }) => (
            <NavLink key={to} to={to} end className="app-tab">
              <TabIcon className="app-tab-icon" stroke={1.75} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
