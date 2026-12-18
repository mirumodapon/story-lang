import { useEffect } from "react";

import { DARK_SCHEME_QUERY, THEME_BAR_COLORS, resolveTheme } from "./theme";
import { useSettings } from "./settings-context";

export function useDocumentTheme(): void {
  const { theme, colorByPartOfSpeech } = useSettings();

  useEffect(() => {
    const query = window.matchMedia(DARK_SCHEME_QUERY);
    const apply = (): void => {
      const resolved = resolveTheme(theme, query.matches);
      document.documentElement.dataset["theme"] = resolved;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", THEME_BAR_COLORS[resolved]);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset["colorByPos"] = String(colorByPartOfSpeech);
  }, [colorByPartOfSpeech]);
}
