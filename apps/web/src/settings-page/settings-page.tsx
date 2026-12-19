import { t } from "../i18n/messages";
import { AboutSettings } from "./about-settings";
import { AppearanceSettings } from "./appearance-settings";
import { BackupSettings } from "./backup-settings";
import { browserAppUpdates, type AppUpdates } from "../pwa/app-updates";
import { ImportedStoriesSettings } from "./imported-stories-settings";
import { UpdateSettings } from "./update-settings";

export interface SettingsPageProps {
  readonly confirm?: (message: string) => boolean;
  readonly now?: () => Date;
  readonly updates?: AppUpdates;
  readonly version?: string | undefined;
  readonly buildTime?: string | undefined;
}

export function SettingsPage({
  confirm = (message) => window.confirm(message),
  now = () => new Date(),
  updates = browserAppUpdates(),
  version = import.meta.env.APP_VERSION,
  buildTime = import.meta.env.APP_BUILD_TIME,
}: SettingsPageProps) {
  return (
    <main className="mx-auto max-w-3xl px-6 pb-24">
      <h1 className="mt-8 mb-10 font-serif text-display leading-tight">{t("settings.title")}</h1>
      <AppearanceSettings />
      <ImportedStoriesSettings confirm={confirm} now={now} />
      <BackupSettings confirm={confirm} now={now} />
      <UpdateSettings updates={updates} />
      <AboutSettings version={version} buildTime={buildTime} />
    </main>
  );
}
