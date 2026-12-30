export const THEME_COOKIE_NAME = "eg_theme";

export type ThemeMode = "dark" | "light";

export function parseThemeMode(raw?: string | null): ThemeMode {
  return raw === "light" ? "light" : "dark";
}
