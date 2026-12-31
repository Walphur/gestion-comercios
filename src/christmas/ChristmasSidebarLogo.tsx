import walqoMark from "../assets/branding/walqo-logo.png";
import { CHRISTMAS_LOGO_SRC, currentSeasonKind } from "./constants";
import { useAppearance } from "../context/AppearanceContext";

interface Props {
  expanded: boolean;
  fallbackInitial: string;
  commerceLogoUrl: string | null;
}

/** Seasonal mark when the theme is on; otherwise the commerce logo stays unchanged. */
export default function ChristmasSidebarLogo({
  expanded,
  fallbackInitial,
  commerceLogoUrl,
}: Props) {
  const { christmasTheme } = useAppearance();
  const season = currentSeasonKind();
  const sizeClass = expanded ? "h-10 w-10 shrink-0" : "h-9 w-9";

  if (christmasTheme && season === "christmas") {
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

  if (christmasTheme && season === "newyear") {
    return (
      <span className={`season-newyear-logo inline-flex shrink-0 items-center justify-center ${sizeClass}`}>
        <span className="season-newyear-logo__ring" aria-hidden />
        <img
          src={walqoMark}
          alt=""
          className="season-newyear-logo__mark h-[68%] w-[68%] bg-transparent object-contain"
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
