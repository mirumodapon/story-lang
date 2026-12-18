import type { Chapter } from "@ai-story/story-schema";

import { t } from "../i18n/messages";

export function chapterTitle(
  chapters: readonly Chapter[],
  index: number,
  storyTitle: string,
): string {
  const title = chapters[index]?.title ?? "";
  if (title !== "") return title;
  return chapters.length === 1 ? storyTitle : t("reader.untitledChapter", { number: index + 1 });
}
