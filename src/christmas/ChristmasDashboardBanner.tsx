import { CHRISTMAS_TREE_SRC } from "./constants";
import { useAppearance } from "../context/AppearanceContext";

interface Props {
  businessName: string;
}

export default function ChristmasDashboardBanner({ businessName }: Props) {
  const { christmasTheme } = useAppearance();
  if (!christmasTheme) return null;

  const name = businessName.trim() || "tu comercio";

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