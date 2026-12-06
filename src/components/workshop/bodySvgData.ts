/**
 * Croquis de carrocería — assets entregados por el usuario.
 * viewBox 120×100; coords de marcas relativas 0–1.
 *
 * Fuente: src/assets/workshop/croquis/source-croquis-usuario.jpg
 * Recortes por vista: view-{front,rear,top,left,right}.jpg
 */

export type BodySvgViewId = "front" | "rear" | "top" | "left" | "right";

export type BodySvgLayer = "glass" | "panel" | "stroke" | "soft" | "detail";

export type BodySvgPath = {
  d: string;
  layer: BodySvgLayer;
  shape?: "path" | "rect" | "circle" | "ellipse";
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rx?: number;
  ry?: number;
  cx?: number;
  cy?: number;
  r?: number;
};

export type BodySvgLabel = { x: number; y: number; t: string };

export type BodySvgDef = {
  paths: BodySvgPath[];
  labels: BodySvgLabel[];
  flipX?: boolean;
  /** Título accesible de la vista. */
  title: string;
};

export const BODY_SVG_DEFS: Record<BodySvgViewId, BodySvgDef> = {
  front: { paths: [], labels: [], title: "Frente" },
  rear: { paths: [], labels: [], title: "Trasera" },
  top: { paths: [], labels: [], title: "Superior" },
  left: { paths: [], labels: [], title: "Lateral izquierdo" },
  right: { paths: [], labels: [], title: "Lateral derecho" },
};

export const BODY_SVG_VIEWBOX = "0 0 120 100";

/**
 * Croquis originales del usuario (PNG con fondo negro → transparente).
 * Phone usa JPG compacto vía tallerCroquisData; desktop/web usa PNG.
 */
export const BODY_CROQUIS_IMAGES: Record<BodySvgViewId, string> = {
  front: new URL("../../assets/workshop/croquis/view-front.png", import.meta.url).href,
  rear: new URL("../../assets/workshop/croquis/view-rear.png", import.meta.url).href,
  top: new URL("../../assets/workshop/croquis/view-top.png", import.meta.url).href,
  left: new URL("../../assets/workshop/croquis/view-left.png", import.meta.url).href,
  right: new URL("../../assets/workshop/croquis/view-right.png", import.meta.url).href,
};
