import { t, type MessageKey } from "../i18n/messages";
import { READING_MODES, THEME_PREFERENCES, type ThemePreference } from "../settings/settings";
import { withColorByPartOfSpeech, withReadingMode, withTheme } from "../settings/settings-actions";
import { useSettings, useSettingsStore } from "../settings/settings-context";
import { SettingsSection } from "./settings-section";

const THEME_SWATCHES: Readonly<Record<ThemePreference, readonly string[]>> = {
  system: ["#fcfcfc", "#f29718", "#242936", "#ffcc66"],
  "ayu-light": ["#fcfcfc", "#5c6166", "#f29718"],
  "ayu-mirage": ["#242936", "#cccac2", "#ffcc66"],
  "ayu-dark": ["#10141c", "#bfbdb6", "#e6b450"],
};

export function AppearanceSettings() {
  const { theme, colorByPartOfSpeech, readingMode } = useSettings();
  const store = useSettingsStore();

  return (
    <SettingsSection id="settings-appearance" title={t("settings.appearance")}>
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">{t("settings.theme")}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {THEME_PREFERENCES.map((option) => (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-3 rounded-box border border-[var(--color-line)] px-4 py-3 has-[:checked]:border-primary"
            >
              <input
                type="radio"
                name="theme"
                className="radio radio-sm radio-primary"
                checked={theme === option}
                onChange={() => store.update(withTheme(option))}
              />
              <span className="flex-1">
                <span className="block">{t(`settings.theme.${option}` as MessageKey)}</span>
                {option === "system" ? (
                  <span className="block text-sm text-base-content/65">
                    {t("settings.theme.systemHint")}
                  </span>
                ) : null}
              </span>
              <span className="flex" aria-hidden="true">
                {THEME_SWATCHES[option].map((color) => (
                  <span
                    key={color}
                    className="-ms-1 size-4 rounded-full border border-base-content/20"
                    style={{ background: color }}
                  />
                ))}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-8">
        <legend className="mb-3 text-sm font-semibold">{t("settings.readingMode")}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {READING_MODES.map((option) => (
            <label
              key={option}
              className="flex cursor-pointer items-start gap-3 rounded-box border border-[var(--color-line)] px-4 py-3 has-[:checked]:border-primary"
            >
              <input
                type="radio"
                name="reading-mode"
                className="radio radio-sm radio-primary mt-0.5"
                checked={readingMode === option}
                onChange={() => store.update(withReadingMode(option))}
              />
              <span>
                <span className="block">{t(`settings.readingMode.${option}`)}</span>
                <span className="block text-sm text-base-content/65">
                  {t(`settings.readingMode.${option}Hint`)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-8 flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="toggle toggle-primary mt-0.5"
          checked={colorByPartOfSpeech}
          onChange={(event) => store.update(withColorByPartOfSpeech(event.target.checked))}
        />
        <span>
          <span className="block">{t("settings.colorByPos")}</span>
          <span className="block text-sm text-base-content/65">{t("settings.colorByPosHint")}</span>
        </span>
      </label>
    </SettingsSection>
  );
}
