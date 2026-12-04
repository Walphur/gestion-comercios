/**
 * Plano técnico sedan — viewBox 120×100.
 * Coords de marcas siguen siendo relativas 0–1 sobre ese viewBox.
 * Estilo blueprint: stroke navy vía currentColor; glass pale blue.
 */

export type BodySvgViewId = "front" | "rear" | "top" | "left" | "right";

export type BodySvgLayer = "glass" | "panel" | "stroke" | "soft" | "detail";

export type BodySvgPath = {
  d: string;
  layer: BodySvgLayer;
  /** Solo para rect/circle/ellipse helpers en el renderer */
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
  /** Si true, el renderer aplica flip horizontal al grupo de paths (no a labels). */
  flipX?: boolean;
};

/** Frente — capó C1, ópticas F1/F2, paragolpes F3. */
const FRONT: BodySvgDef = {
  paths: [
    // Parabrisas
    { d: "M40 5 H80 L88 20 H32 Z", layer: "glass" },
    { d: "M40 5 H80 L88 20 H32 Z", layer: "soft" },
    // Capó C1
    { d: "M32 20 H88 L96 50 H24 Z", layer: "panel" },
    { d: "M32 20 H88 L96 50 H24 Z", layer: "stroke" },
    { d: "M48 24 V48 M72 24 V48 M60 22 V48", layer: "detail" },
    // Óptica izq F1
    { d: "M24 48 L12 54 L16 66 L30 56 Z", layer: "panel" },
    { d: "M24 48 L12 54 L16 66 L30 56 Z", layer: "stroke" },
    { d: "M18 56 Q22 60 28 58", layer: "soft" },
    // Óptica der F2
    { d: "M96 48 L108 54 L104 66 L90 56 Z", layer: "panel" },
    { d: "M96 48 L108 54 L104 66 L90 56 Z", layer: "stroke" },
    { d: "M102 56 Q98 60 92 58", layer: "soft" },
    // Paragolpes F3
    { d: "M22 66 H98 L102 84 H18 Z", layer: "panel" },
    { d: "M22 66 H98 L102 84 H18 Z", layer: "stroke" },
    { d: "M36 70 H84", layer: "detail" },
    { d: "M42 74 H78", layer: "detail" },
    { shape: "rect", x: 50, y: 76, width: 20, height: 5, rx: 1, layer: "soft", d: "" },
    // Espejos
    { d: "M24 46 L8 40 L10 48 Z", layer: "stroke" },
    { d: "M96 46 L112 40 L110 48 Z", layer: "stroke" },
    // Línea ópticas–paragolpes
    { d: "M30 56 H90", layer: "soft" },
    // Ruedas
    { shape: "ellipse", cx: 36, cy: 92, rx: 13, ry: 6, layer: "stroke", d: "" },
    { shape: "ellipse", cx: 84, cy: 92, rx: 13, ry: 6, layer: "stroke", d: "" },
    { shape: "ellipse", cx: 36, cy: 92, rx: 5.5, ry: 2.5, layer: "soft", d: "" },
    { shape: "ellipse", cx: 84, cy: 92, rx: 5.5, ry: 2.5, layer: "soft", d: "" },
  ],
  labels: [
    { x: 60, y: 38, t: "C1" },
    { x: 22, y: 58, t: "F1" },
    { x: 98, y: 58, t: "F2" },
    { x: 60, y: 78, t: "F3" },
  ],
};

/** Superior — S1 capó, S2 techo, S3 luneta, S4 baúl. */
const TOP: BodySvgDef = {
  paths: [
    // Silueta
    {
      d: "M30 10 H90 C100 10 108 18 108 30 V70 C108 82 100 90 90 90 H30 C20 90 12 82 12 70 V30 C12 18 20 10 30 10 Z",
      layer: "panel",
    },
    {
      d: "M30 10 H90 C100 10 108 18 108 30 V70 C108 82 100 90 90 90 H30 C20 90 12 82 12 70 V30 C12 18 20 10 30 10 Z",
      layer: "stroke",
    },
    // Capó S1
    { d: "M28 12 H92 V32 H28 Z", layer: "soft" },
    // Parabrisas
    { d: "M34 32 H86 L90 42 H30 Z", layer: "glass" },
    { d: "M34 32 H86 L90 42 H30 Z", layer: "soft" },
    // Techo S2 + techo corredizo
    { d: "M32 42 H88 V62 H32 Z", layer: "stroke" },
    { d: "M42 46 H78 V58 H42 Z", layer: "glass" },
    { d: "M42 46 H78 V58 H42 Z", layer: "detail" },
    // Luneta S3
    { d: "M34 62 H86 L90 72 H30 Z", layer: "glass" },
    { d: "M34 62 H86 L90 72 H30 Z", layer: "soft" },
    // Baúl S4
    { d: "M28 72 H92 V88 H28 Z", layer: "soft" },
    { d: "M44 78 H76", layer: "detail" },
    // Espejos
    { d: "M12 36 H5 V48 H12 Z", layer: "stroke" },
    { d: "M108 36 H115 V48 H108 Z", layer: "stroke" },
    // Divisiones
    { d: "M60 14 V30 M60 44 V60 M60 74 V86", layer: "detail" },
    { d: "M38 16 H82 M40 80 H80", layer: "detail" },
  ],
  labels: [
    { x: 60, y: 24, t: "S1" },
    { x: 60, y: 54, t: "S2" },
    { x: 60, y: 68, t: "S3" },
    { x: 60, y: 82, t: "S4" },
  ],
};

/** Trasera — T1 luneta, T2 baúl, T3 paragolpes. */
const REAR: BodySvgDef = {
  paths: [
    // Luneta T1
    { d: "M38 4 H82 L90 26 H30 Z", layer: "glass" },
    { d: "M38 4 H82 L90 26 H30 Z", layer: "stroke" },
    // Baúl T2
    { d: "M30 26 H90 L96 56 H24 Z", layer: "panel" },
    { d: "M30 26 H90 L96 56 H24 Z", layer: "stroke" },
    { shape: "rect", x: 46, y: 34, width: 28, height: 16, rx: 1.5, layer: "soft", d: "" },
    { d: "M50 38 H74 M54 44 H70", layer: "detail" },
    // Faros traseros
    { shape: "rect", x: 22, y: 48, width: 16, height: 9, rx: 1.5, layer: "stroke", d: "" },
    { shape: "rect", x: 82, y: 48, width: 16, height: 9, rx: 1.5, layer: "stroke", d: "" },
    // Paragolpes T3
    { d: "M24 56 H96 L100 80 H20 Z", layer: "panel" },
    { d: "M24 56 H96 L100 80 H20 Z", layer: "stroke" },
    { d: "M38 62 H82", layer: "detail" },
    { shape: "rect", x: 50, y: 66, width: 20, height: 5, rx: 1, layer: "soft", d: "" },
    // Espejos / esquinas
    { d: "M24 34 L8 28 L10 36 Z", layer: "stroke" },
    { d: "M96 34 L112 28 L110 36 Z", layer: "stroke" },
    // Ruedas
    { shape: "ellipse", cx: 36, cy: 92, rx: 13, ry: 6, layer: "stroke", d: "" },
    { shape: "ellipse", cx: 84, cy: 92, rx: 13, ry: 6, layer: "stroke", d: "" },
    { shape: "ellipse", cx: 36, cy: 92, rx: 5.5, ry: 2.5, layer: "soft", d: "" },
    { shape: "ellipse", cx: 84, cy: 92, rx: 5.5, ry: 2.5, layer: "soft", d: "" },
  ],
  labels: [
    { x: 60, y: 18, t: "T1" },
    { x: 60, y: 44, t: "T2" },
    { x: 60, y: 72, t: "T3" },
  ],
};

/**
 * Perfil base (nariz a la izquierda). left usa tal cual; right hace flipX
 * y agrega tapa de combustible en el renderer.
 */
const SIDE_BASE_PATHS: BodySvgPath[] = [
  // Silueta sedan moderna
  {
    d: "M6 68 H16 L22 44 H34 L42 16 H78 L92 40 H112 V68 H104 C102 80 94 88 84 88 C74 88 68 80 66 68 H40 C38 80 30 88 20 88 C10 88 4 78 6 68 Z",
    layer: "panel",
  },
  {
    d: "M6 68 H16 L22 44 H34 L42 16 H78 L92 40 H112 V68 H104 C102 80 94 88 84 88 C74 88 68 80 66 68 H40 C38 80 30 88 20 88 C10 88 4 78 6 68 Z",
    layer: "stroke",
  },
  // Guardabarros delantero L1/R1
  { d: "M16 68 L22 44 H34 L38 68 Z", layer: "soft" },
  // Puerta delantera L2/R2
  { d: "M38 68 V42 L46 18 H64 V68 Z", layer: "soft" },
  // Puerta trasera L3/R3
  { d: "M64 68 V18 H80 L88 40 V68 Z", layer: "soft" },
  // Guardabarros trasero L4/R4
  { d: "M88 68 V40 L92 40 V68 Z", layer: "soft" },
  // Cristales
  { d: "M44 20 L50 40 H76 L70 20 Z", layer: "glass" },
  { d: "M44 20 L50 40 H76 L70 20 Z", layer: "soft" },
  // División ventanas + pilar
  { d: "M58 20 V40", layer: "detail" },
  // Líneas de puerta / manijas
  { d: "M50 42 V66 M66 42 V66 M80 40 V64", layer: "detail" },
  { d: "M54 52 H60 M72 52 H78", layer: "detail" },
  // Óptica delantera
  { d: "M22 46 H32", layer: "detail" },
  // Óptica trasera
  { d: "M100 46 L108 42", layer: "soft" },
  // Bajo carrocería
  { d: "M6 64 H14 M106 64 H112", layer: "detail" },
  // Rueda delantera
  { shape: "circle", cx: 26, cy: 76, r: 11.5, layer: "stroke", d: "" },
  { shape: "circle", cx: 26, cy: 76, r: 5, layer: "soft", d: "" },
  { shape: "circle", cx: 26, cy: 76, r: 2, layer: "detail", d: "" },
  // Rueda trasera
  { shape: "circle", cx: 90, cy: 76, r: 11.5, layer: "stroke", d: "" },
  { shape: "circle", cx: 90, cy: 76, r: 5, layer: "soft", d: "" },
  { shape: "circle", cx: 90, cy: 76, r: 2, layer: "detail", d: "" },
];

const LEFT: BodySvgDef = {
  paths: SIDE_BASE_PATHS,
  labels: [
    { x: 28, y: 56, t: "L1" },
    { x: 50, y: 46, t: "L2" },
    { x: 72, y: 46, t: "L3" },
    { x: 94, y: 56, t: "L4" },
  ],
};

const RIGHT: BodySvgDef = {
  flipX: true,
  paths: [
    ...SIDE_BASE_PATHS,
    // Tapa combustible (en coords pre-flip = zona trasera del perfil base → R4 tras flip)
    { shape: "circle", cx: 96, cy: 54, r: 3.2, layer: "stroke", d: "" },
    { shape: "circle", cx: 96, cy: 54, r: 1.4, layer: "detail", d: "" },
  ],
  labels: [
    { x: 92, y: 56, t: "R1" },
    { x: 70, y: 46, t: "R2" },
    { x: 48, y: 46, t: "R3" },
    { x: 26, y: 56, t: "R4" },
  ],
};

export const BODY_SVG_DEFS: Record<BodySvgViewId, BodySvgDef> = {
  front: FRONT,
  top: TOP,
  rear: REAR,
  left: LEFT,
  right: RIGHT,
};

export const BODY_SVG_VIEWBOX = "0 0 120 100";
