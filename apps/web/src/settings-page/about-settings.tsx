import { IconBrandGithub } from "@tabler/icons-react";

import { t } from "../i18n/messages";
import { SettingsSection } from "./settings-section";

export const REPOSITORY_URL = "https://github.com/mirumodapon/story-lang/";

export function AboutSettings() {
  return (
    <SettingsSection
      id="settings-about"
      title={t("settings.about")}
      description={t("settings.aboutHint")}
    >
      <a className="btn" href={REPOSITORY_URL} target="_blank" rel="noreferrer">
        <IconBrandGithub size={20} aria-hidden="true" />
        {t("settings.github")}
      </a>
    </SettingsSection>
  );
}
