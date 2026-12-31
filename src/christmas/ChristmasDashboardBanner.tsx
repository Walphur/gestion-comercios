import { CHRISTMAS_TREE_SRC, currentSeasonKind, seasonYearLabel } from "./constants";
import { useAppearance } from "../context/AppearanceContext";

interface Props {
  businessName: string;
}

export default function ChristmasDashboardBanner({ businessName }: Props) {
  const { christmasTheme } = useAppearance();
  if (!christmasTheme) return null;

  const name = businessName.trim() || "tu comercio";
  const season = currentSeasonKind();

  if (season === "newyear") {
    const year = seasonYearLabel();
    return (
      <section className="christmas-dashboard-banner season-newyear-banner" aria-label="Saludo de año nuevo">
        <span className="season-newyear-banner__burst season-newyear-banner__burst--a" aria-hidden />
        <span className="season-newyear-banner__burst season-newyear-banner__burst--b" aria-hidden />
        <p className="season-newyear-banner__year" aria-hidden>
          {year}
        </p>
        <div className="relative z-10 min-w-0 flex-1">
          <p className="christmas-dashboard-banner__title">¡Feliz año, {name}!</p>
          <p className="christmas-dashboard-banner__sub">
            Que el {year} arranque con el mostrador en orden. Tus números y el día a día siguen igual.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="christmas-dashboard-banner" aria-label="Saludo navideño">
      <img
        src={CHRISTMAS_TREE_SRC}
        alt=""
        className="christmas-dashboard-banner__tree"
        width={120}
        height={172}
        decoding="async"
      />
      <div className="relative z-10 min-w-0 flex-1">
        <p className="christmas-dashboard-banner__title">¡Buenas fiestas, {name}!</p>
        <p className="christmas-dashboard-banner__sub">
          Gracias por confiar en WalQo este año. Tus números y el día a día siguen igual —
          solo sumamos un toque de temporada.
        </p>
      </div>
    </section>
  );
}
