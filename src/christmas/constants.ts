/** SQLite settings key — commerce-scoped like other appearance prefs. */
export const CHRISTMAS_THEME_SETTING_KEY = "appearance_christmas_theme";

export type SeasonKind = "christmas" | "newyear";

/** Del 26 de diciembre al 6 de enero la temporada es Año Nuevo; el resto de diciembre, Navidad. */
export function currentSeasonKind(now = new Date()): SeasonKind {
  const month = now.getMonth();
  const day = now.getDate();
  if ((month === 11 && day >= 26) || (month === 0 && day <= 6)) return "newyear";
  return "christmas";
}

export function seasonYearLabel(now = new Date()): number {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

export function seasonToggleCopy(kind: SeasonKind = currentSeasonKind()) {
  if (kind === "newyear") {
    return {
      enable: "Activar temática de año nuevo",
      disable: "Desactivar temática de año nuevo",
      titleOn: "Temática de año nuevo activada (clic para apagar)",
      titleOff: "Activar temática de año nuevo",
      settingTitle: "Temática de año nuevo",
      settingHint:
        "Saludo dorado de año nuevo, fuegos artificiales suaves y el logo Q sin gorro. No cambia tus cinco colores de marca. Del 26 de diciembre al 6 de enero se activa sola hasta que la desactives.",
    };
  }
  return {
    enable: "Activar temática navideña",
    disable: "Desactivar temática navideña",
    titleOn: "Temática navideña activada (clic para apagar)",
    titleOff: "Activar temática navideña",
    settingTitle: "Temática navideña",
    settingHint:
      "Luces suaves, nieve ligera y logo de temporada en la barra. No cambia tus cinco colores de marca. En diciembre se activa sola hasta que la desactives.",
  };
}

/** Optional auto-enable when the setting was never saved (December and early January). */
export function readChristmasThemeFromSettings(raw: string | undefined): boolean {
  if (raw === "1") return true;
  if (raw === "0") return false;
  const now = new Date();
  const month = now.getMonth();
  return month === 11 || (month === 0 && now.getDate() <= 6);
}

export const CHRISTMAS_LOGO_SRC = new URL("./assets/walqo-logo-christmas.png", import.meta.url).href;
export const CHRISTMAS_TREE_SRC = new URL("./assets/tree-gifts.png", import.meta.url).href;
export const CHRISTMAS_CORNER_GIFTS_SRC = new URL("./assets/corner-gifts.png", import.meta.url).href;
export const CHRISTMAS_CORNER_TOP_SRC = new URL("./assets/corner-top-right.png", import.meta.url).href;

export const CHRISTMAS_HTML_CLASS = "christmas-theme";
export const NEW_YEAR_HTML_CLASS = "season-newyear";