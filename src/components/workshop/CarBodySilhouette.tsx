import {
  BODY_SVG_DEFS,
  type BodySvgPath,
  type BodySvgViewId,
} from "./bodySvgData";

const strokeBase = {
  fill: "none" as const,
  stroke: "currentColor",
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

function pathProps(p: BodySvgPath) {
  if (p.layer === "glass") {
    return { fill: "var(--wt-body-glass, #D9E4F2)", stroke: "none" as const };
  }
  if (p.layer === "panel") {
    return { fill: "currentColor" as const, opacity: 0.04, stroke: "none" as const };
  }
  if (p.layer === "stroke") {
    return { ...strokeBase, strokeWidth: 1.55 };
  }
  if (p.layer === "soft") {
    return { ...strokeBase, strokeWidth: 1.05, opacity: 0.5 };
  }
  return { ...strokeBase, strokeWidth: 0.85, opacity: 0.38 };
}

function Shape({ p }: { p: BodySvgPath }) {
  const props = pathProps(p);
  const shape = p.shape || "path";
  if (shape === "rect") {
    return (
      <rect
        x={p.x}
        y={p.y}
        width={p.width}
        height={p.height}
        rx={p.rx}
        {...props}
      />
    );
  }
  if (shape === "circle") {
    return <circle cx={p.cx} cy={p.cy} r={p.r} {...props} />;
  }
  if (shape === "ellipse") {
    return <ellipse cx={p.cx} cy={p.cy} rx={p.rx} ry={p.ry} {...props} />;
  }
  return <path d={p.d} {...props} />;
}

/** Plano técnico sedan — viewBox 120×100; marcas relativas 0–1. */
export default function CarBodySilhouette({ view }: { view: BodySvgViewId }) {
  const def = BODY_SVG_DEFS[view];
  const zone = {
    fill: "currentColor" as const,
    opacity: 0.42,
    fontSize: 5.2,
    fontWeight: 700 as const,
    fontFamily: "system-ui,sans-serif",
  };

  return (
    <g pointerEvents="none">
      {def.flipX ? (
        <g transform="translate(120,0) scale(-1,1)">
          {def.paths.map((p, i) => (
            <Shape key={i} p={p} />
          ))}
        </g>
      ) : (
        def.paths.map((p, i) => <Shape key={i} p={p} />)
      )}
      {def.labels.map((l) => (
        <text key={l.t} x={l.x} y={l.y} textAnchor="middle" {...zone}>
          {l.t}
        </text>
      ))}
    </g>
  );
}
