import type { ThemePreference } from "./settings";

export type ThemeName = Exclude<ThemePreference, "system">;

export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ThemeName {
  if (preference !== "system") return preference;
  return prefersDark ? "ayu-mirage" : "ayu-light";
}
