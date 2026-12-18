import { Link } from "react-router";

import { t } from "../i18n/messages";
import { AppearanceSettings } from "./appearance-settings";
import { BackupSettings } from "./backup-settings";
import { ImportedStoriesSettings } from "./imported-stories-settings";
import { VocabularySettings } from "./vocabulary-settings";

export interface SettingsPageProps {
  readonly confirm?: (message: string) => boolean;
  readonly now?: () => Date;
}

export function SettingsPage({
  confirm = (message) => window.confirm(message),
  now = () => new Date(),
}: SettingsPageProps) {
  return (
    <main className="mx-auto max-w-3xl px-6 pt-6 pb-24">
      <nav className="flex h-12 items-center">
        <Link to="/" className="btn btn-ghost btn-sm -ms-3">
          {t("nav.library")}
        </Link>
      </nav>
      <h1 className="mt-8 mb-10 font-serif text-[2.44rem] leading-tight">{t("settings.title")}</h1>
      <AppearanceSettings />
      <VocabularySettings />
      <ImportedStoriesSettings confirm={confirm} now={now} />
      <BackupSettings confirm={confirm} now={now} />
    </main>
  );
}
