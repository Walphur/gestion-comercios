import { CHRISTMAS_LOGO_SRC, currentSeasonKind } from "./constants";
import { useAppearance } from "../context/AppearanceContext";

interface Props {
  expanded: boolean;
  fallbackInitial: string;
  commerceLogoUrl: string | null;
}

/** Seasonal Q+gorro when theme is on; otherwise commerce logo unchanged. */
export default function ChristmasSidebarLogo({
  expanded,
  fallbackInitial,
  commerceLogoUrl,
}: Props) {
  const { christmasTheme } = useAppearance();

  const sizeClass = expanded ? "h-10 w-10 shrink-0" : "h-9 w-9";

  if (christmasTheme && currentSeasonKind() === "christmas") {
    return (
      <span className="christmas-logo-float inline-flex shrink-0">
        <img
          src={CHRISTMAS_LOGO_SRC}
          alt=""
          className={`christmas-logo-spin bg-transparent object-contain drop-shadow-md ${sizeClass}`}
          decoding="async"
        />
      </span>
    );
  }

  if (commerceLogoUrl) {
    return (
      <img
        src={commerceLogoUrl}
        alt=""
        className={`bg-transparent object-contain drop-shadow-md ${sizeClass}`}
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white/90 ${sizeClass}`}
      aria-hidden
    >
      {fallbackInitial}
    </div>
  );
}