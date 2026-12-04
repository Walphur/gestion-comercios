import { useState } from "react";
import { Trash2, X } from "lucide-react";
import {
  BODY_MARK_KIND_GLYPHS,
  BODY_MARK_KIND_LABELS,
  BODY_MARK_KINDS,
  BODY_MARK_VIEW_LABELS,
  BODY_MARK_VIEWS,
  bodyMarkCountsByKind,
  bodyMarkKindTone,
  newBodyMarkId,
  type BodyMarkKind,
  type BodyMarkView,
  type WorkshopBodyMark,
  type WorkshopChecklist,
} from "../lib/workshopChecklist";

interface Props {
  value: WorkshopChecklist;
  onChange?: (next: WorkshopChecklist) => void;
  readOnly?: boolean;
  className?: string;
}

/** Plano técnico sedan — viewBox 120×100; coords relativas 0–1; paneles claros. */
function CarSilhouette({ view }: { view: BodyMarkView }) {
  const stroke = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.55,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
  const soft = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.05,
    strokeLinejoin: "round" as const,
    opacity: 0.5,
  };
  const detail = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 0.85,
    strokeLinejoin: "round" as const,
    opacity: 0.38,
  };
  const panel = { fill: "currentColor" as const, opacity: 0.055, stroke: "none" as const };
  const glass = { fill: "currentColor" as const, opacity: 0.12, stroke: "none" as const };
  const zone = {
    fill: "currentColor" as const,
    opacity: 0.42,
    fontSize: 5.2,
    fontWeight: 700 as const,
    fontFamily: "system-ui,sans-serif",
  };

  if (view === "front") {
    return (
      <g pointerEvents="none">
        <path d="M38 18 H82 L90 48 H30 Z" {...panel} />
        <path d="M38 18 H82 L90 48 H30 Z" {...stroke} />
        <path d="M44 8 H76 L82 18 H38 Z" {...glass} />
        <path d="M44 8 H76 L82 18 H38 Z" {...soft} />
        <path d="M30 48 L18 58 L22 68 L36 58 Z" {...panel} />
        <path d="M30 48 L18 58 L22 68 L36 58 Z" {...stroke} />
        <path d="M90 48 L102 58 L98 68 L84 58 Z" {...panel} />
        <path d="M90 48 L102 58 L98 68 L84 58 Z" {...stroke} />
        <path d="M28 68 H92 L96 82 H24 Z" {...panel} />
        <path d="M28 68 H92 L96 82 H24 Z" {...stroke} />
        <path d="M42 72 H78" {...detail} />
        <rect x="52" y="74" width="16" height="5" rx="1" {...soft} />
        <path d="M30 48 L12 42 L14 50 Z" {...stroke} />
        <path d="M90 48 L108 42 L106 50 Z" {...stroke} />
        <path d="M36 58 H84" {...soft} />
        <path d="M48 22 V46 M72 22 V46" {...detail} />
        <path d="M60 20 V46" {...detail} />
        <ellipse cx="38" cy="90" rx="12" ry="6.5" {...stroke} />
        <ellipse cx="82" cy="90" rx="12" ry="6.5" {...stroke} />
        <ellipse cx="38" cy="90" rx="5" ry="2.6" {...soft} />
        <ellipse cx="82" cy="90" rx="5" ry="2.6" {...soft} />
        <text x="58" y="36" textAnchor="middle" {...zone}>
          C1
        </text>
        <text x="26" y="60" textAnchor="middle" {...zone}>
          F1
        </text>
        <text x="94" y="60" textAnchor="middle" {...zone}>
          F2
        </text>
        <text x="60" y="78" textAnchor="middle" {...zone}>
          F3
        </text>
      </g>
    );
  }

  if (view === "top") {
    return (
      <g pointerEvents="none">
        <path
          d="M28 14 H92 C102 14 108 22 108 32 V68 C108 78 102 86 92 86 H28 C18 86 12 78 12 68 V32 C12 22 18 14 28 14 Z"
          {...panel}
        />
        <path
          d="M28 14 H92 C102 14 108 22 108 32 V68 C108 78 102 86 92 86 H28 C18 86 12 78 12 68 V32 C12 22 18 14 28 14 Z"
          {...stroke}
        />
        <path d="M30 16 H90 V34 H30 Z" {...panel} />
        <path d="M30 16 H90 V34 H30 Z" {...soft} />
        <path d="M34 34 H86 V56 H34 Z" {...panel} />
        <path d="M34 34 H86 V56 H34 Z" {...stroke} />
        <path d="M36 56 H84 L88 68 H32 Z" {...glass} />
        <path d="M36 56 H84 L88 68 H32 Z" {...soft} />
        <path d="M30 68 H90 V84 H30 Z" {...panel} />
        <path d="M30 68 H90 V84 H30 Z" {...soft} />
        <path d="M12 38 H6 V48 H12 Z" {...stroke} />
        <path d="M108 38 H114 V48 H108 Z" {...stroke} />
        <path d="M34 38 H28 V52 H34" {...detail} />
        <path d="M86 38 H92 V52 H86" {...detail} />
        <path d="M60 18 V32 M60 36 V54 M60 70 V82" {...detail} />
        <path d="M40 20 H80 M42 72 H78" {...detail} />
        <text x="60" y="27" textAnchor="middle" {...zone}>
          S1
        </text>
        <text x="60" y="47" textAnchor="middle" {...zone}>
          S2
        </text>
        <text x="60" y="63" textAnchor="middle" {...zone}>
          S3
        </text>
        <text x="60" y="78" textAnchor="middle" {...zone}>
          S4
        </text>
      </g>
    );
  }

  if (view === "rear") {
    return (
      <g pointerEvents="none">
        <path d="M40 8 H80 L88 28 H32 Z" {...glass} />
        <path d="M40 8 H80 L88 28 H32 Z" {...stroke} />
        <path d="M32 28 H88 L94 58 H26 Z" {...panel} />
        <path d="M32 28 H88 L94 58 H26 Z" {...stroke} />
        <path d="M48 34 H72 V50 H48 Z" {...soft} />
        <path d="M52 38 H68 M55 44 H65" {...detail} />
        <rect x="24" y="50" width="16" height="8" rx="1.5" {...stroke} />
        <rect x="80" y="50" width="16" height="8" rx="1.5" {...stroke} />
        <path d="M26 58 H94 L98 78 H22 Z" {...panel} />
        <path d="M26 58 H94 L98 78 H22 Z" {...stroke} />
        <path d="M40 64 H80" {...detail} />
        <rect x="52" y="66" width="16" height="5" rx="1" {...soft} />
        <path d="M26 36 L10 30 L12 38 Z" {...stroke} />
        <path d="M94 36 L110 30 L108 38 Z" {...stroke} />
        <ellipse cx="38" cy="90" rx="12" ry="6.5" {...stroke} />
        <ellipse cx="82" cy="90" rx="12" ry="6.5" {...stroke} />
        <ellipse cx="38" cy="90" rx="5" ry="2.6" {...soft} />
        <ellipse cx="82" cy="90" rx="5" ry="2.6" {...soft} />
        <text x="60" y="20" textAnchor="middle" {...zone}>
          T1
        </text>
        <text x="60" y="46" textAnchor="middle" {...zone}>
          T2
        </text>
        <text x="60" y="72" textAnchor="middle" {...zone}>
          T3
        </text>
      </g>
    );
  }

  const flip = view === "right";
  const z = flip
    ? [
        { x: 90, y: 58, t: "R1" },
        { x: 68, y: 48, t: "R2" },
        { x: 50, y: 48, t: "R3" },
        { x: 28, y: 56, t: "R4" },
      ]
    : [
        { x: 30, y: 58, t: "L1" },
        { x: 52, y: 48, t: "L2" },
        { x: 70, y: 48, t: "L3" },
        { x: 92, y: 56, t: "L4" },
      ];
  return (
    <g pointerEvents="none">
      <g transform={flip ? "translate(120,0) scale(-1,1)" : undefined}>
        <path
          d="M8 70 H18 L24 46 H36 L44 20 H86 L98 42 H112 V70 H102 C100 82 92 90 82 90 C72 90 66 82 64 70 H40 C38 82 30 90 20 90 C10 90 6 80 8 70 Z"
          {...panel}
        />
        <path
          d="M8 70 H18 L24 46 H36 L44 20 H86 L98 42 H112 V70 H102 C100 82 92 90 82 90 C72 90 66 82 64 70 H40 C38 82 30 90 20 90 C10 90 6 80 8 70 Z"
          {...stroke}
        />
        <path d="M18 70 L24 46 H36 L40 70 Z" {...soft} />
        <path d="M40 70 V46 L48 22 H62 V70 Z" {...soft} />
        <path d="M62 70 V22 H78 L84 42 V70 Z" {...soft} />
        <path d="M84 70 V42 L98 42 V70 Z" {...soft} />
        <path d="M46 24 L52 44 H74 L68 24 Z" {...glass} />
        <path d="M46 24 L52 44 H74 L68 24 Z" {...soft} />
        <path d="M52 44 V68 M66 44 V68 M78 42 V66" {...detail} />
        <path d="M56 54 H62 M72 54 H78" {...detail} />
        <path d="M50 56 H56 M70 56 H76" {...detail} />
        <path d="M24 48 H34" {...detail} />
        <path d="M98 48 L106 44" {...soft} />
        <path d="M8 66 H16 M106 66 H112" {...detail} />
        <circle cx="28" cy="78" r="11.5" {...stroke} />
        <circle cx="28" cy="78" r="5" {...soft} />
        <circle cx="28" cy="78" r="2" {...detail} />
        <circle cx="90" cy="78" r="11.5" {...stroke} />
        <circle cx="90" cy="78" r="5" {...soft} />
        <circle cx="90" cy="78" r="2" {...detail} />
      </g>
      {z.map((p) => (
        <text key={p.t} x={p.x} y={p.y} textAnchor="middle" {...zone}>
          {p.t}
        </text>
      ))}
    </g>
  );
}

function markToneClass(kind: BodyMarkKind): string {
  const tone = bodyMarkKindTone(kind);
  if (tone === "warning") return "text-[var(--color-warning)]";
  if (tone === "danger") return "text-[var(--color-danger)]";
  if (tone === "info") return "text-brand-600 dark:text-brand-300";
  return "text-ink-muted";
}

function MarkGlyph({ kind }: { kind: BodyMarkKind }) {
  if (kind === "rayon") {
    return (
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="15"
        fontWeight="800"
        fill="currentColor"
        pointerEvents="none"
      >
        ×
      </text>
    );
  }
  if (kind === "golpe") {
    return (
      <circle r="5.5" fill="none" stroke="currentColor" strokeWidth="2.2" pointerEvents="none" />
    );
  }
  if (kind === "abolladura") {
    return (
      <polygon
        points="0,-7 7,0 0,7 -7,0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        pointerEvents="none"
      />
    );
  }
  if (kind === "faltante") {
    return (
      <polygon
        points="0,-7 6.5,5.5 -6.5,5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        pointerEvents="none"
      />
    );
  }
  if (kind === "rotura") {
    return (
      <g pointerEvents="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M-5.5 0 H5.5" />
        <path d="M0 -5.5 V5.5" />
      </g>
    );
  }
  return (
    <rect
      x={-5}
      y={-5}
      width={10}
      height={10}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      pointerEvents="none"
    />
  );
}

export default function WorkshopBodyMapPanel({
  value,
  onChange,
  readOnly = false,
  className = "",
}: Props) {
  const editable = !readOnly && Boolean(onChange);
  const marks = value.body_marks ?? [];
  const [kind, setKind] = useState<BodyMarkKind>("rayon");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = marks.find((m) => m.id === selectedId) ?? null;
  const counts = bodyMarkCountsByKind(marks);

  function setMarks(next: WorkshopBodyMark[]) {
    if (!onChange) return;
    onChange({
      ...value,
      body_marks: next.length ? next : undefined,
    });
  }

  function addMark(view: BodyMarkView, x: number, y: number) {
    const id = newBodyMarkId();
    setMarks([
      ...marks,
      {
        id,
        view,
        x: Math.max(0, Math.min(1, x)),
        y: Math.max(0, Math.min(1, y)),
        kind,
      },
    ]);
    setSelectedId(id);
  }

  function updateMark(id: string, patch: Partial<WorkshopBodyMark>) {
    setMarks(marks.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }

  function removeMark(id: string) {
    setMarks(marks.filter((m) => m.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  if (readOnly && !marks.length) {
    return (
      <div className={`min-w-0 ${className}`}>
        <p className="text-sm text-ink-muted">Sin marcas en el croquis de carrocería.</p>
      </div>
    );
  }

  return (
    <div className={`min-w-0 space-y-3 ${className}`}>
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-display text-sm font-semibold text-ink">Croquis de carrocería</h4>
          <p className="text-xs text-ink-muted">
            Elegí el tipo y tocá el dibujo
            {marks.length ? ` · ${marks.length} marca${marks.length === 1 ? "" : "s"}` : ""}
          </p>
        </div>
      </div>

      {marks.length > 0 ? (
        <div className="flex min-w-0 flex-wrap gap-1.5" aria-label="Resumen de marcas">
          {BODY_MARK_KINDS.filter((k) => counts[k]).map((k) => (
            <span
              key={k}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[0.7rem] font-semibold tabular-nums ${markToneClass(k)} border-current/25 bg-[var(--color-input-bg)]`}
            >
              <span aria-hidden>{BODY_MARK_KIND_GLYPHS[k]}</span>
              {counts[k]} {BODY_MARK_KIND_LABELS[k].toLowerCase()}
              {(counts[k] ?? 0) > 1 ? "s" : ""}
            </span>
          ))}
        </div>
      ) : null}

      {editable ? (
        <div
          className="grid min-w-0 grid-cols-3 gap-1.5 sm:grid-cols-6"
          role="group"
          aria-label="Tipo de marca"
        >
          {BODY_MARK_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={`flex min-h-10 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-[0.65rem] font-semibold leading-tight ${
                kind === k
                  ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100"
                  : "border-[var(--color-panel-border)] text-ink-muted hover:text-ink"
              }`}
            >
              <span className={`text-sm ${markToneClass(k)}`} aria-hidden>
                {BODY_MARK_KIND_GLYPHS[k]}
              </span>
              {BODY_MARK_KIND_LABELS[k]}
            </button>
          ))}
        </div>
      ) : null}

      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
        {BODY_MARK_VIEWS.map((view) => {
          const viewMarks = marks.filter((m) => m.view === view);
          return (
            <div key={view} className="min-w-0">
              <p className="mb-1 text-center text-xs font-semibold text-ink-muted">
                {BODY_MARK_VIEW_LABELS[view]}
              </p>
              <div className="relative min-w-0 overflow-hidden rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] text-ink shadow-[var(--shadow-sm)]">
                <svg
                  viewBox="0 0 120 100"
                  className={`block h-auto w-full ${editable ? "cursor-crosshair" : ""}`}
                  role={editable ? "img" : "img"}
                  aria-label={`Croquis ${BODY_MARK_VIEW_LABELS[view]}`}
                  onClick={
                    editable
                      ? (ev) => {
                          ev.preventDefault();
                          const target = ev.target as SVGElement;
                          const markEl = target.closest?.("[data-mark-id]");
                          if (markEl) {
                            const mid = markEl.getAttribute("data-mark-id");
                            if (mid) {
                              setSelectedId(mid);
                              return;
                            }
                          }
                          const svg = ev.currentTarget;
                          const rect = svg.getBoundingClientRect();
                          const x = (ev.clientX - rect.left) / rect.width;
                          const y = (ev.clientY - rect.top) / rect.height;
                          addMark(view, x, y);
                        }
                      : undefined
                  }
                >
                  <CarSilhouette view={view} />
                  {viewMarks.map((m) => (
                    <g
                      key={m.id}
                      data-mark-id={m.id}
                      transform={`translate(${m.x * 120}, ${m.y * 100})`}
                      className={`${markToneClass(m.kind)} ${selectedId === m.id ? "opacity-100" : ""}`}
                      style={{ pointerEvents: editable ? "auto" : "none", cursor: editable ? "pointer" : undefined }}
                    >
                      {selectedId === m.id ? (
                        <circle r="9" fill="currentColor" opacity={0.15} pointerEvents="none" />
                      ) : null}
                      <MarkGlyph kind={m.kind} />
                      {/* hit area */}
                      <circle r="10" fill="transparent" />
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          );
        })}
      </div>

      {selected && editable ? (
        <div className="min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="min-w-0 text-sm font-semibold text-ink">
              {BODY_MARK_VIEW_LABELS[selected.view]} · {BODY_MARK_KIND_LABELS[selected.kind]}
            </p>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => removeMark(selected.id)}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]"
                aria-label="Eliminar marca"
              >
                <Trash2 size={16} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-[var(--color-panel)]"
                aria-label="Cerrar detalle"
              >
                <X size={16} aria-hidden />
              </button>
            </div>
          </div>
          <label htmlFor={`bm-note-${selected.id}`} className="text-xs font-medium text-ink-muted">
            Nota (opcional)
          </label>
          <input
            id={`bm-note-${selected.id}`}
            type="text"
            value={selected.note ?? ""}
            onChange={(e) => {
              const note = e.target.value;
              updateMark(selected.id, { note: note.trim() ? note : undefined });
            }}
            placeholder="Detalle del daño…"
            className="wt-field mt-1 w-full min-w-0 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] px-3 py-2 text-sm"
          />
          <div className="mt-2 flex min-w-0 flex-wrap gap-1.5" role="group" aria-label="Cambiar tipo">
            {BODY_MARK_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => updateMark(selected.id, { kind: k })}
                aria-pressed={selected.kind === k}
                className={`min-h-9 rounded-lg border px-2.5 text-xs font-medium ${
                  selected.kind === k
                    ? selectedChipForKind(k)
                    : "border-[var(--color-panel-border)] text-ink-muted"
                }`}
              >
                {BODY_MARK_KIND_GLYPHS[k]} {BODY_MARK_KIND_LABELS[k]}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {marks.length && !selected ? (
        <ul className="min-w-0 space-y-1.5">
          {marks.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                disabled={!editable}
                onClick={() => setSelectedId(m.id)}
                className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[var(--color-panel-border)] px-2.5 py-2 text-left text-xs hover:bg-[var(--color-input-bg)]"
              >
                <span className="min-w-0 truncate text-ink">
                  <span className={`mr-1 font-bold ${markToneClass(m.kind)}`} aria-hidden>
                    {BODY_MARK_KIND_GLYPHS[m.kind]}
                  </span>
                  {BODY_MARK_VIEW_LABELS[m.view]} · {BODY_MARK_KIND_LABELS[m.kind]}
                  {m.note ? ` — ${m.note}` : ""}
                </span>
                {editable ? (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(ev) => {
                      ev.preventDefault();
                      ev.stopPropagation();
                      removeMark(m.id);
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        ev.stopPropagation();
                        removeMark(m.id);
                      }
                    }}
                    className="shrink-0 text-[var(--color-danger)] hover:underline"
                    aria-label="Quitar marca"
                  >
                    Quitar
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function selectedChipForKind(k: BodyMarkKind): string {
  const tone = bodyMarkKindTone(k);
  if (tone === "warning") {
    return "border-[var(--color-warning)]/45 bg-[var(--color-warning-bg)] text-[var(--color-warning)]";
  }
  if (tone === "danger") {
    return "border-[var(--color-danger)]/45 bg-[var(--color-danger-bg)] text-[var(--color-danger)]";
  }
  if (tone === "info") {
    return "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100";
  }
  return "border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink-muted";
}
