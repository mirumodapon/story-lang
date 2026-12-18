const displayNames = new Intl.DisplayNames(["zh-TW"], { type: "language", fallback: "code" });

export function languageName(tag: string): string {
  const [language = tag] = tag.split("-");
  return displayNames.of(language) ?? tag;
}
