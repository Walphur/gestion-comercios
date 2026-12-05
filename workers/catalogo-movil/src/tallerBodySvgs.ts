/**
 * Croquis de carrocería — assets entregados por el usuario (JPG por vista).
 * viewBox 120×100; marcas relativas 0–1 siguen válidas.
 *
 * Fuente: src/assets/workshop/croquis/source-croquis-usuario.jpg
 * Recortes: view-{front,rear,top,left,right}.jpg
 * No regenerar con IA ni sustituir por planos inventados.
 */

import { TALLER_CROQUIS_DATA_URI, type TallerCroquisView } from "./tallerCroquisData";

export type TallerBodyView = TallerCroquisView;

const VIEW_SLOT_LABEL: Record<TallerBodyView, string> = {
  front: "Frente",
  rear: "Trasera",
  top: "Superior",
  left: "Lateral izquierdo",
  right: "Lateral derecho",
};

/** Imagen del croquis del usuario dentro del viewBox 120×100. */
function croquisHtml(view: TallerBodyView): string {
  const href = TALLER_CROQUIS_DATA_URI[view];
  const slot = VIEW_SLOT_LABEL[view];
  return (
    '<g pointer-events="none" class="bm-croquis" data-croquis-slot="' +
    view +
    '">' +
    '<image href="' +
    href +
    '" x="0" y="0" width="120" height="100" preserveAspectRatio="xMidYMid meet" aria-hidden="true"/>' +
    '<title>' +
    slot +
    "</title>" +
    "</g>"
  );
}

export const BODY_SVG_BY_VIEW: Record<TallerBodyView, string> = {
  front: croquisHtml("front"),
  rear: croquisHtml("rear"),
  top: croquisHtml("top"),
  left: croquisHtml("left"),
  right: croquisHtml("right"),
};

/** Runtime JS inyectado en PHONE_PAGE. */
export function buildTallerBodySvgsRuntime(): string {
  return "var TALLER_BODY_SVGS=" + JSON.stringify(BODY_SVG_BY_VIEW) + ";";
}
