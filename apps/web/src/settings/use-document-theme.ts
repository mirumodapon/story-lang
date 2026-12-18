import { useEffect } from "react";

import { DARK_SCHEME_QUERY, resolveTheme } from "./theme";
import { useSettings } from "./settings-context";

export function useDocumentTheme(): void {
  const { theme, colorByPartOfSpeech } = useSettings();

  useEffect(() => {
    const query = window.matchMedia(DARK_SCHEME_QUERY);
    const apply = (): void => {
      document.documentElement.dataset["theme"] = resolveTheme(theme, query.matches);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset["colorByPos"] = String(colorByPartOfSpeech);
  }, [colorByPartOfSpeech]);
}
