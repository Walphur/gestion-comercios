/**
 * Planos técnicos sedan para PHONE_PAGE (HTML SVG strings).
 * Misma geometría que src/components/workshop/bodySvgData.ts — viewBox 120×100.
 * Marcas relativas 0–1 siguen válidas.
 */

export type TallerBodyView = "front" | "rear" | "top" | "left" | "right";

type Layer = "glass" | "panel" | "stroke" | "soft" | "detail";

type PathSpec = {
  d?: string;
  layer: Layer;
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

type LabelSpec = { x: number; y: number; t: string };

type ViewDef = {
  paths: PathSpec[];
  labels: LabelSpec[];
  flipX?: boolean;
};

const ATTR: Record<Layer, string> = {
  glass: ' class="bm-glass" fill="#D9E4F2" stroke="none"',
  panel: ' fill="currentColor" opacity="0.04" stroke="none"',
  stroke:
    ' fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"',
  soft: ' fill="none" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round" opacity="0.5"',
  detail:
    ' fill="none" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round" opacity="0.38"',
};

const ZONE =
  ' fill="currentColor" opacity="0.42" font-size="5.2" font-weight="700" font-family="system-ui,sans-serif" text-anchor="middle"';

function el(p: PathSpec): string {
  const a = ATTR[p.layer];
  const shape = p.shape || "path";
  if (shape === "rect") {
    return (
      '<rect x="' +
      p.x +
      '" y="' +
      p.y +
      '" width="' +
      p.width +
      '" height="' +
      p.height +
      '"' +
      (p.rx != null ? ' rx="' + p.rx + '"' : "") +
      a +
      "/>"
    );
  }
  if (shape === "circle") {
    return '<circle cx="' + p.cx + '" cy="' + p.cy + '" r="' + p.r + '"' + a + "/>";
  }
  if (shape === "ellipse") {
    return (
      '<ellipse cx="' +
      p.cx +
      '" cy="' +
      p.cy +
      '" rx="' +
      p.rx +
      '" ry="' +
      p.ry +
      '"' +
      a +
      "/>"
    );
  }
  return '<path d="' + (p.d || "") + '"' + a + "/>";
}

function labelsHtml(labels: LabelSpec[]): string {
  return labels
    .map(function (l) {
      return '<text x="' + l.x + '" y="' + l.y + '"' + ZONE + ">" + l.t + "</text>";
    })
    .join("");
}

function viewHtml(def: ViewDef): string {
  const body = def.paths.map(el).join("");
  if (def.flipX) {
    return (
      '<g pointer-events="none"><g transform="translate(120,0) scale(-1,1)">' +
      body +
      "</g>" +
      labelsHtml(def.labels) +
      "</g>"
    );
  }
  return '<g pointer-events="none">' + body + labelsHtml(def.labels) + "</g>";
}

const FRONT: ViewDef = {
  paths: [
    { d: "M40 5 H80 L88 20 H32 Z", layer: "glass" },
    { d: "M40 5 H80 L88 20 H32 Z", layer: "soft" },
    { d: "M32 20 H88 L96 50 H24 Z", layer: "panel" },
    { d: "M32 20 H88 L96 50 H24 Z", layer: "stroke" },
    { d: "M48 24 V48 M72 24 V48 M60 22 V48", layer: "detail" },
    { d: "M24 48 L12 54 L16 66 L30 56 Z", layer: "panel" },
    { d: "M24 48 L12 54 L16 66 L30 56 Z", layer: "stroke" },
    { d: "M18 56 Q22 60 28 58", layer: "soft" },
    { d: "M96 48 L108 54 L104 66 L90 56 Z", layer: "panel" },
    { d: "M96 48 L108 54 L104 66 L90 56 Z", layer: "stroke" },
    { d: "M102 56 Q98 60 92 58", layer: "soft" },
    { d: "M22 66 H98 L102 84 H18 Z", layer: "panel" },
    { d: "M22 66 H98 L102 84 H18 Z", layer: "stroke" },
    { d: "M36 70 H84", layer: "detail" },
    { d: "M42 74 H78", layer: "detail" },
    { shape: "rect", x: 50, y: 76, width: 20, height: 5, rx: 1, layer: "soft" },
    { d: "M24 46 L8 40 L10 48 Z", layer: "stroke" },
    { d: "M96 46 L112 40 L110 48 Z", layer: "stroke" },
    { d: "M30 56 H90", layer: "soft" },
    { shape: "ellipse", cx: 36, cy: 92, rx: 13, ry: 6, layer: "stroke" },
    { shape: "ellipse", cx: 84, cy: 92, rx: 13, ry: 6, layer: "stroke" },
    { shape: "ellipse", cx: 36, cy: 92, rx: 5.5, ry: 2.5, layer: "soft" },
    { shape: "ellipse", cx: 84, cy: 92, rx: 5.5, ry: 2.5, layer: "soft" },
  ],
  labels: [
    { x: 60, y: 38, t: "C1" },
    { x: 22, y: 58, t: "F1" },
    { x: 98, y: 58, t: "F2" },
    { x: 60, y: 78, t: "F3" },
  ],
};

const TOP: ViewDef = {
  paths: [
    {
      d: "M30 10 H90 C100 10 108 18 108 30 V70 C108 82 100 90 90 90 H30 C20 90 12 82 12 70 V30 C12 18 20 10 30 10 Z",
      layer: "panel",
    },
    {
      d: "M30 10 H90 C100 10 108 18 108 30 V70 C108 82 100 90 90 90 H30 C20 90 12 82 12 70 V30 C12 18 20 10 30 10 Z",
      layer: "stroke",
    },
    { d: "M28 12 H92 V32 H28 Z", layer: "soft" },
    { d: "M34 32 H86 L90 42 H30 Z", layer: "glass" },
    { d: "M34 32 H86 L90 42 H30 Z", layer: "soft" },
    { d: "M32 42 H88 V62 H32 Z", layer: "stroke" },
    { d: "M42 46 H78 V58 H42 Z", layer: "glass" },
    { d: "M42 46 H78 V58 H42 Z", layer: "detail" },
    { d: "M34 62 H86 L90 72 H30 Z", layer: "glass" },
    { d: "M34 62 H86 L90 72 H30 Z", layer: "soft" },
    { d: "M28 72 H92 V88 H28 Z", layer: "soft" },
    { d: "M44 78 H76", layer: "detail" },
    { d: "M12 36 H5 V48 H12 Z", layer: "stroke" },
    { d: "M108 36 H115 V48 H108 Z", layer: "stroke" },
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

const REAR: ViewDef = {
  paths: [
    { d: "M38 4 H82 L90 26 H30 Z", layer: "glass" },
    { d: "M38 4 H82 L90 26 H30 Z", layer: "stroke" },
    { d: "M30 26 H90 L96 56 H24 Z", layer: "panel" },
    { d: "M30 26 H90 L96 56 H24 Z", layer: "stroke" },
    { shape: "rect", x: 46, y: 34, width: 28, height: 16, rx: 1.5, layer: "soft" },
    { d: "M50 38 H74 M54 44 H70", layer: "detail" },
    { shape: "rect", x: 22, y: 48, width: 16, height: 9, rx: 1.5, layer: "stroke" },
    { shape: "rect", x: 82, y: 48, width: 16, height: 9, rx: 1.5, layer: "stroke" },
    { d: "M24 56 H96 L100 80 H20 Z", layer: "panel" },
    { d: "M24 56 H96 L100 80 H20 Z", layer: "stroke" },
    { d: "M38 62 H82", layer: "detail" },
    { shape: "rect", x: 50, y: 66, width: 20, height: 5, rx: 1, layer: "soft" },
    { d: "M24 34 L8 28 L10 36 Z", layer: "stroke" },
    { d: "M96 34 L112 28 L110 36 Z", layer: "stroke" },
    { shape: "ellipse", cx: 36, cy: 92, rx: 13, ry: 6, layer: "stroke" },
    { shape: "ellipse", cx: 84, cy: 92, rx: 13, ry: 6, layer: "stroke" },
    { shape: "ellipse", cx: 36, cy: 92, rx: 5.5, ry: 2.5, layer: "soft" },
    { shape: "ellipse", cx: 84, cy: 92, rx: 5.5, ry: 2.5, layer: "soft" },
  ],
  labels: [
    { x: 60, y: 18, t: "T1" },
    { x: 60, y: 44, t: "T2" },
    { x: 60, y: 72, t: "T3" },
  ],
};

const SIDE_BASE: PathSpec[] = [
  {
    d: "M6 68 H16 L22 44 H34 L42 16 H78 L92 40 H112 V68 H104 C102 80 94 88 84 88 C74 88 68 80 66 68 H40 C38 80 30 88 20 88 C10 88 4 78 6 68 Z",
    layer: "panel",
  },
  {
    d: "M6 68 H16 L22 44 H34 L42 16 H78 L92 40 H112 V68 H104 C102 80 94 88 84 88 C74 88 68 80 66 68 H40 C38 80 30 88 20 88 C10 88 4 78 6 68 Z",
    layer: "stroke",
  },
  { d: "M16 68 L22 44 H34 L38 68 Z", layer: "soft" },
  { d: "M38 68 V42 L46 18 H64 V68 Z", layer: "soft" },
  { d: "M64 68 V18 H80 L88 40 V68 Z", layer: "soft" },
  { d: "M88 68 V40 L92 40 V68 Z", layer: "soft" },
  { d: "M44 20 L50 40 H76 L70 20 Z", layer: "glass" },
  { d: "M44 20 L50 40 H76 L70 20 Z", layer: "soft" },
  { d: "M58 20 V40", layer: "detail" },
  { d: "M50 42 V66 M66 42 V66 M80 40 V64", layer: "detail" },
  { d: "M54 52 H60 M72 52 H78", layer: "detail" },
  { d: "M22 46 H32", layer: "detail" },
  { d: "M100 46 L108 42", layer: "soft" },
  { d: "M6 64 H14 M106 64 H112", layer: "detail" },
  { shape: "circle", cx: 26, cy: 76, r: 11.5, layer: "stroke" },
  { shape: "circle", cx: 26, cy: 76, r: 5, layer: "soft" },
  { shape: "circle", cx: 26, cy: 76, r: 2, layer: "detail" },
  { shape: "circle", cx: 90, cy: 76, r: 11.5, layer: "stroke" },
  { shape: "circle", cx: 90, cy: 76, r: 5, layer: "soft" },
  { shape: "circle", cx: 90, cy: 76, r: 2, layer: "detail" },
];

const LEFT: ViewDef = {
  paths: SIDE_BASE,
  labels: [
    { x: 28, y: 56, t: "L1" },
    { x: 50, y: 46, t: "L2" },
    { x: 72, y: 46, t: "L3" },
    { x: 94, y: 56, t: "L4" },
  ],
};

const RIGHT: ViewDef = {
  flipX: true,
  paths: [
    ...SIDE_BASE,
    { shape: "circle", cx: 96, cy: 54, r: 3.2, layer: "stroke" },
    { shape: "circle", cx: 96, cy: 54, r: 1.4, layer: "detail" },
  ],
  labels: [
    { x: 92, y: 56, t: "R1" },
    { x: 70, y: 46, t: "R2" },
    { x: 48, y: 46, t: "R3" },
    { x: 26, y: 56, t: "R4" },
  ],
};

export const BODY_SVG_BY_VIEW: Record<TallerBodyView, string> = {
  front: viewHtml(FRONT),
  top: viewHtml(TOP),
  rear: viewHtml(REAR),
  left: viewHtml(LEFT),
  right: viewHtml(RIGHT),
};

/** Runtime JS (sin comillas escapadas en el source del template). */
export function buildTallerBodySvgsRuntime(): string {
  return "var TALLER_BODY_SVGS=" + JSON.stringify(BODY_SVG_BY_VIEW) + ";";
}
