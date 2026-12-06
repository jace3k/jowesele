/**
 * Admin panel colour theme. The choice lives in a cookie so the server renders
 * the right palette on the first paint (no flash); "system" follows the OS via
 * `prefers-color-scheme` in CSS (see the `dark` variant in globals.css).
 */
export const ADMIN_THEMES = ["system", "light", "dark"] as const;
export type AdminTheme = (typeof ADMIN_THEMES)[number];

export const ADMIN_THEME_COOKIE = "admin_theme";

export function parseAdminTheme(value: string | undefined): AdminTheme {
  return ADMIN_THEMES.includes(value as AdminTheme)
    ? (value as AdminTheme)
    : "system";
}

/** Browser chrome colour (theme-color meta), matching the admin canvas. */
export const ADMIN_THEME_COLOR = { light: "#e1ede8", dark: "#0b1411" } as const;
