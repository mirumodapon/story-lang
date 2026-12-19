import { IconBrandGithub } from "@tabler/icons-react";

import { t } from "../i18n/messages";
import { SettingsSection } from "./settings-section";

export const REPOSITORY_URL = "https://github.com/mirumodapon/story-lang/";

export function AboutSettings({
  version,
  buildTime,
}: {
  readonly version: string | undefined;
  readonly buildTime: string | undefined;
}) {
  const details = [
    { label: t("settings.version"), value: version },
    { label: t("settings.buildTime"), value: buildTime },
  ].filter((detail) => detail.value !== undefined);

  return (
    <SettingsSection
      id="settings-about"
      title={t("settings.about")}
      description={t("settings.aboutHint")}
    >
      {details.length === 0 ? null : (
        <dl className="mb-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          {details.map(({ label, value }) => (
            <div key={label} className="contents">
              <dt className="text-base-content/75">{label}</dt>
              <dd className="tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <a className="btn" href={REPOSITORY_URL} target="_blank" rel="noreferrer">
        <IconBrandGithub size={20} aria-hidden="true" />
        {t("settings.github")}
      </a>
    </SettingsSection>
  );
}
