import { useState } from "react";

import { languageName } from "../i18n/language-name";
import { PART_OF_SPEECH_LABELS, t } from "../i18n/messages";
import { downloadText } from "../settings/download";
import { effectiveVocabulary } from "../settings/effective-vocabulary";
import { storyConfigJson } from "../settings/export-story-config";
import { withVocabularyEnabled, withoutVocabularyOverrides } from "../settings/settings-actions";
import { useSettings, useSettingsStore } from "../settings/settings-context";
import { useStoryCatalog } from "../stories/story-catalog-context";
import { SettingsSection } from "./settings-section";

export function VocabularySettings() {
  const { stories } = useStoryCatalog();
  const { vocabularyOverrides } = useSettings();
  const store = useSettingsStore();
  const [selectedId, setSelectedId] = useState<string>();
  const story = stories.find((candidate) => candidate.id === selectedId) ?? stories[0];

  if (story === undefined) {
    return (
      <SettingsSection id="settings-vocabulary" title={t("settings.vocabulary")}>
        <p className="text-base-content/75">{t("settings.noStories")}</p>
      </SettingsSection>
    );
  }

  const { config } = story;
  const entries = effectiveVocabulary(config.vocabulary, vocabularyOverrides[story.id]);
  const enabledCount = entries.filter((entry) => entry.enabled).length;
  const setAll = (isEnabled: boolean): void => {
    store.update(
      withVocabularyEnabled(
        story.id,
        Object.fromEntries(entries.map((entry) => [entry.id, isEnabled])),
      ),
    );
  };

  return (
    <SettingsSection
      id="settings-vocabulary"
      title={t("settings.vocabulary")}
      description={t("settings.vocabularyHint", { language: languageName(config.targetLanguage) })}
    >
      {stories.length > 1 ? (
        <label className="mb-6 block max-w-md">
          <span className="mb-2 block text-sm font-semibold">{t("settings.story")}</span>
          <select
            className="select w-full"
            value={story.id}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {stories.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.config.title}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <p className="me-auto text-sm text-base-content/75">
          {t("settings.enabledCount", { enabled: enabledCount, total: entries.length })}
        </p>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setAll(true)}>
          {t("settings.enableAll")}
        </button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setAll(false)}>
          {t("settings.disableAll")}
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => store.update(withoutVocabularyOverrides(story.id))}
        >
          {t("settings.resetVocabulary")}
        </button>
      </div>

      <ul className="mt-3 divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]">
        {entries.map((entry) => (
          <li key={entry.id}>
            <label className="flex cursor-pointer items-center gap-4 py-3">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary"
                checked={entry.enabled}
                onChange={(event) =>
                  store.update(
                    withVocabularyEnabled(story.id, { [entry.id]: event.target.checked }),
                  )
                }
              />
              <span lang={config.targetLanguage} className="min-w-28 font-serif text-lg">
                {entry.target}
              </span>
              <span className="flex-1 text-base-content/75">{entry.match.join("、")}</span>
              <span className="hidden items-center gap-2 text-sm text-base-content/65 sm:flex">
                <span className="pos-swatch" data-pos={entry.partOfSpeech} aria-hidden="true" />
                {PART_OF_SPEECH_LABELS[entry.partOfSpeech]}
              </span>
            </label>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            downloadText("story.json", storyConfigJson(config, entries), "application/json")
          }
        >
          {t("settings.exportConfig")}
        </button>
        <p className="max-w-md text-sm text-base-content/65">{t("settings.exportConfigHint")}</p>
      </div>
    </SettingsSection>
  );
}
