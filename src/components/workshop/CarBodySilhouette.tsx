import { BODY_CROQUIS_IMAGES, BODY_SVG_DEFS, type BodySvgViewId } from "./bodySvgData";

/**
 * Croquis del usuario por vista (JPG).
 * Marcas se dibujan encima en WorkshopBodyMapPanel; este grupo es solo el plano.
 */
export default function CarBodySilhouette({ view }: { view: BodySvgViewId }) {
  const def = BODY_SVG_DEFS[view];
  const href = BODY_CROQUIS_IMAGES[view];

  return (
    <g pointerEvents="none" className="bm-croquis" data-croquis-slot={view}>
      <image
        href={href}
        x={0}
        y={0}
        width={120}
        height={100}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
      />
      <title>{def.title}</title>
    </g>
  );
}
