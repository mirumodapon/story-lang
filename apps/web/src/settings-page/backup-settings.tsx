import { useState, type ChangeEvent } from "react";

import { t } from "../i18n/messages";
import { createBackup, readBackup } from "../settings/backup";
import { downloadText } from "../settings/download";
import { useSettingsStore } from "../settings/settings-context";
import { useStoryLibrary } from "../stories/story-library-context";
import { SettingsSection, StatusLine, type Status } from "./settings-section";

export interface BackupSettingsProps {
  readonly confirm: (message: string) => boolean;
  readonly now: () => Date;
}

function backupFileName(date: Date): string {
  return `ai-story-backup-${date.toISOString().slice(0, 10)}.json`;
}

export function BackupSettings({ confirm, now }: BackupSettingsProps) {
  const library = useStoryLibrary();
  const store = useSettingsStore();
  const [status, setStatus] = useState<Status>();

  const onDownload = (): void => {
    const date = now();
    const backup = createBackup(
      { settings: store.getSnapshot(), stories: library.importedStories() },
      date,
    );
    downloadText(backupFileName(date), backup, "application/json");
  };

  const onRestore = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (file === undefined) return;
    const backup = readBackup(await file.text());
    if (backup === undefined) {
      setStatus({ tone: "error", text: t("settings.restoreFailed") });
      return;
    }
    if (!confirm(t("settings.restoreConfirm"))) return;
    for (const story of backup.stories) await library.save(story);
    store.update(() => backup.settings);
    setStatus({ tone: "success", text: t("settings.restored", { count: backup.stories.length }) });
  };

  return (
    <SettingsSection
      id="settings-backup"
      title={t("settings.backup")}
      description={t("settings.backupHint")}
    >
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" onClick={onDownload}>
          {t("settings.downloadBackup")}
        </button>
        <label className="btn btn-ghost border border-[var(--color-line)]">
          {t("settings.restoreBackup")}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void onRestore(event)}
          />
        </label>
      </div>
      <StatusLine status={status} />
    </SettingsSection>
  );
}
