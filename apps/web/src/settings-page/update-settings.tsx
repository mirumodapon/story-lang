import { useState } from "react";

import { t } from "../i18n/messages";
import type { AppUpdates, UpdateCheckResult } from "../pwa/app-updates";
import { SettingsSection, StatusLine, type Status } from "./settings-section";

const RESULT_STATUS: Record<UpdateCheckResult, Status> = {
  latest: { tone: "success", text: t("settings.updateLatest") },
  available: { tone: "success", text: t("settings.updateAvailable") },
  offline: { tone: "error", text: t("settings.updateOffline") },
  unsupported: { tone: "error", text: t("settings.updateUnsupported") },
};

export function UpdateSettings({
  updates,
  buildTime,
}: {
  readonly updates: AppUpdates;
  readonly buildTime: string | undefined;
}) {
  const [result, setResult] = useState<UpdateCheckResult>();
  const [isChecking, setIsChecking] = useState(false);

  const check = async (): Promise<void> => {
    setIsChecking(true);
    setResult(undefined);
    try {
      setResult(await updates.check());
    } catch {
      setResult("offline");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <SettingsSection
      id="settings-updates"
      title={t("settings.updates")}
      {...(buildTime === undefined
        ? {}
        : { description: t("settings.version", { version: buildTime }) })}
    >
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" disabled={isChecking} onClick={() => void check()}>
          {isChecking ? (
            <span className="loading loading-spinner loading-sm" aria-hidden="true" />
          ) : null}
          {isChecking ? t("settings.updateChecking") : t("settings.checkUpdate")}
        </button>
        {result === "available" ? (
          <button type="button" className="btn btn-primary" onClick={() => updates.apply()}>
            {t("settings.applyUpdate")}
          </button>
        ) : null}
      </div>
      <StatusLine status={result === undefined ? undefined : RESULT_STATUS[result]} />
    </SettingsSection>
  );
}
