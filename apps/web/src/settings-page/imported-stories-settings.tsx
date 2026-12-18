import { useState, type ChangeEvent } from "react";

import { t } from "../i18n/messages";
import { withoutStory } from "../settings/settings-actions";
import { useSettingsStore } from "../settings/settings-context";
import { prepareImport, readPickedFiles } from "../stories/import-story";
import { useStoryCatalog } from "../stories/story-catalog-context";
import { useStoryLibrary } from "../stories/story-library-context";
import { problemMessage } from "./problem-message";
import { SettingsSection, StatusLine, type Status } from "./settings-section";

export interface ImportedStoriesSettingsProps {
  readonly confirm: (message: string) => boolean;
  readonly now: () => Date;
}

export function ImportedStoriesSettings({ confirm, now }: ImportedStoriesSettingsProps) {
  const library = useStoryLibrary();
  const { stories } = useStoryCatalog();
  const store = useSettingsStore();
  const [status, setStatus] = useState<Status>();
  const [isImporting, setIsImporting] = useState(false);
  const imported = stories.filter((story) => story.origin === "imported");

  const onPick = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.currentTarget;
    const files = input.files === null ? [] : Array.from(input.files);
    input.value = "";
    if (files.length === 0) return;
    setIsImporting(true);
    try {
      const picked = await readPickedFiles(files);
      const result = prepareImport(picked, new Set(stories.map((story) => story.id)), now());
      if (!result.ok) {
        setStatus({ tone: "error", text: problemMessage(result.problem) });
        return;
      }
      await library.save(result.story);
      setStatus({
        tone: "success",
        text: t("settings.importSuccess", { title: result.story.config.title }),
      });
    } catch {
      setStatus({ tone: "error", text: t("settings.importFailed.read") });
    } finally {
      setIsImporting(false);
    }
  };

  const onDelete = async (id: string, title: string): Promise<void> => {
    if (!confirm(t("settings.deleteConfirm", { title }))) return;
    await library.remove(id);
    store.update(withoutStory(id));
    setStatus({ tone: "success", text: t("settings.deleted", { title }) });
  };

  return (
    <SettingsSection
      id="settings-imported"
      title={t("settings.imported")}
      description={t("settings.importHint")}
    >
      <label className={`btn btn-primary ${isImporting ? "btn-disabled" : ""}`}>
        {isImporting ? t("settings.importing") : t("settings.importFolder")}
        <input
          type="file"
          className="sr-only"
          multiple
          disabled={isImporting}
          {...{ webkitdirectory: "" }}
          onChange={(event) => void onPick(event)}
        />
      </label>
      <StatusLine status={status} />

      {imported.length === 0 ? (
        <p className="text-base-content/75">{t("settings.noImported")}</p>
      ) : (
        <ul className="divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]">
          {imported.map((story) => (
            <li key={story.id} className="flex items-center gap-4 py-3">
              <span className="flex-1 font-serif text-lg">{story.config.title}</span>
              <button
                type="button"
                className="btn btn-sm btn-ghost text-error"
                aria-label={t("settings.deleteLabel", { title: story.config.title })}
                onClick={() => void onDelete(story.id, story.config.title)}
              >
                {t("settings.delete")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
