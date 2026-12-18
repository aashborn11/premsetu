export type Theme = "auto" | "light" | "dark";

/**
 * The theme cookie ("theme", set by ThemeToggle / ThemePicker) → what the site shows.
 * Light is the default: a visitor who never chose sees Light, whatever their phone's dark setting.
 * Dark only when they picked Dark; "auto" (account page) follows the phone or computer.
 */
export function themeFromCookie(value: string | undefined): Theme {
  return value === "dark" || value === "auto" ? value : "light";
}

/** The data-theme attribute for <html>: none for Auto, so the CSS media query decides. */
export function themeAttr(theme: Theme): "light" | "dark" | undefined {
  return theme === "auto" ? undefined : theme;
}
