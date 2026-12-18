import type { ThemePreference } from "./settings";

export type ThemeName = Exclude<ThemePreference, "system">;

export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ThemeName {
  if (preference !== "system") return preference;
  return prefersDark ? "ayu-mirage" : "ayu-light";
}

export const THEME_BAR_COLORS: Readonly<Record<ThemeName, string>> = {
  "ayu-light": "#f8f9fa",
  "ayu-mirage": "#1f2430",
  "ayu-dark": "#0d1017",
};
