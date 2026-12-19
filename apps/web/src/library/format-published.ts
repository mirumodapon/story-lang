import { t } from "../i18n/messages";

/** Formats a `YYYY`, `YYYY-MM` or `YYYY-MM-DD` date in Chinese, keeping only the parts given. */
export function formatPublished(published: string): string {
  const [year = "", month, day] = published.split("-");
  if (month === undefined) return t("library.publishedYear", { year });
  if (day === undefined) return t("library.publishedMonth", { year, month: Number(month) });
  return t("library.publishedDay", { year, month: Number(month), day: Number(day) });
}
