/** SQLite settings key — commerce-scoped like other appearance prefs. */
export const CHRISTMAS_THEME_SETTING_KEY = "appearance_christmas_theme";

/** Optional auto-enable when the setting was never saved (December only). */
export function readChristmasThemeFromSettings(raw: string | undefined): boolean {
  if (raw === "1") return true;
  if (raw === "0") return false;
  return new Date().getMonth() === 11;
}

export const CHRISTMAS_LOGO_SRC = new URL("./assets/walqo-logo-christmas.png", import.meta.url).href;
export const CHRISTMAS_TREE_SRC = new URL("./assets/tree-gifts.png", import.meta.url).href;
export const CHRISTMAS_CORNER_GIFTS_SRC = new URL("./assets/corner-gifts.png", import.meta.url).href;
export const CHRISTMAS_CORNER_TOP_SRC = new URL("./assets/corner-top-right.png", import.meta.url).href;

export const CHRISTMAS_HTML_CLASS = "christmas-theme";