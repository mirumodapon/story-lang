import { t, type MessageKey } from "../i18n/messages";
import type { StoryFolderProblem } from "../stories/read-story-folder";

export function problemMessage(problem: StoryFolderProblem): string {
  switch (problem.code) {
    case "missing-config":
    case "invalid-json":
      return t(`settings.importFailed.${problem.code}`);
    case "invalid-config":
      return t("settings.importFailed.invalid-config", {
        details: problem.issues
          .map((issue) => `${issue.path} ${t(`issue.${issue.code}` as MessageKey)}`)
          .join("、"),
      });
    case "missing-source":
    case "unsupported-source":
      return t(`settings.importFailed.${problem.code}`, { source: problem.source });
  }
}
