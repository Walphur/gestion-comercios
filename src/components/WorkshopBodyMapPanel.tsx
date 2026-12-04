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

/** Croquis técnico sedan — viewBox 120×100; coords relativas 0–1. */
function CarSilhouette({ view }: { view: BodyMarkView }) {
  const stroke = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
  const soft = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.1,
    strokeLinejoin: "round" as const,
    opacity: 0.45,
  };
  const detail = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 0.9,
    strokeLinejoin: "round" as const,
    opacity: 0.35,
  };

  if (view === "front") {
    return (
      <g pointerEvents="none">
        {/* Capó / parabrisas */}
        <path d="M30 80 H90 L86 58 L76 40 H44 L34 58 Z" {...stroke} />
        <path d="M44 40 L48 20 H72 L76 40" {...stroke} />
        <path d="M50 22 H70 L72 38 H48 Z" {...soft} />
        {/* Parachoques / grill */}
        <path d="M36 58 H84" {...soft} />
        <path d="M40 64 H80" {...detail} />
        <rect x="52" y="62" width="16" height="7" rx="1.2" {...soft} />
        {/* Ópticas */}
        <rect x="34" y="58" width="13" height="6.5" rx="2" {...stroke} />
        <rect x="73" y="58" width="13" height="6.5" rx="2" {...stroke} />
        {/* Espejos */}
        <path d="M30 66 L18 60 M90 66 L102 60" {...stroke} />
        {/* Ruedas */}
        <ellipse cx="40" cy="88" rx="10" ry="5.5" {...stroke} />
        <ellipse cx="80" cy="88" rx="10" ry="5.5" {...stroke} />
        <ellipse cx="40" cy="88" rx="4" ry="2.2" {...detail} />
        <ellipse cx="80" cy="88" rx="4" ry="2.2" {...detail} />
        {/* Placa */}
        <rect x="52" y="72" width="16" height="5" rx="1" {...detail} />
      </g>
    );
  }

  if (view === "rear") {
    return (
      <g pointerEvents="none">
        <path d="M30 80 H90 L86 56 L74 38 H46 L34 56 Z" {...stroke} />
        <path d="M46 38 L50 18 H70 L74 38" {...stroke} />
        <path d="M52 20 H68 L70 36 H50 Z" {...soft} />
        <path d="M36 56 H84" {...soft} />
        {/* Baúl / luneta */}
        <rect x="50" y="56" width="20" height="12" rx="1.5" {...soft} />
        {/* Stop */}
        <rect x="34" y="58" width="14" height="5.5" rx="1.5" {...stroke} />
        <rect x="72" y="58" width="14" height="5.5" rx="1.5" {...stroke} />
        <path d="M30 66 L18 60 M90 66 L102 60" {...stroke} />
        <ellipse cx="40" cy="88" rx="10" ry="5.5" {...stroke} />
        <ellipse cx="80" cy="88" rx="10" ry="5.5" {...stroke} />
        <ellipse cx="40" cy="88" rx="4" ry="2.2" {...detail} />
        <ellipse cx="80" cy="88" rx="4" ry="2.2" {...detail} />
        <rect x="52" y="72" width="16" height="5" rx="1" {...detail} />
        {/* Escape hint */}
        <path d="M78 78 H86" {...detail} />
      </g>
    );
  }

  const flip = view === "right";
  return (
    <g pointerEvents="none" transform={flip ? "translate(120,0) scale(-1,1)" : undefined}>
      {/* Silueta lateral */}
      <path
        d="M10 74 H22 L28 52 H42 L48 28 H84 L96 48 H110 V74 H98 C96 84 88 90 80 90 C72 90 66 84 64 74 H40 C38 84 30 90 22 90 C14 90 8 82 10 74 Z"
        {...stroke}
      />
      {/* Ventanas */}
      <path d="M48 28 L54 48 H82 L76 28 Z" {...soft} />
      <path d="M42 52 L48 28" {...soft} />
      <path d="M54 48 V70 M70 48 V70 M82 48 V68" {...detail} />
      {/* Puertas */}
      <path d="M54 48 V72 M70 48 V72" {...soft} />
      {/* Manijas */}
      <path d="M58 58 H62 M74 58 H78" {...detail} />
      {/* Ruedas */}
      <circle cx="30" cy="80" r="11" {...stroke} />
      <circle cx="30" cy="80" r="4.5" {...soft} />
      <circle cx="90" cy="80" r="11" {...stroke} />
      <circle cx="90" cy="80" r="4.5" {...soft} />
      {/* Espejo / paragolpes */}
      <path d="M48 40 H42" {...soft} />
      <path d="M10 70 H16 M104 70 H110" {...detail} />
      {/* Óptica delantera / trasera */}
      <path d="M22 56 H28" {...detail} />
      <path d="M100 56 H106" {...detail} />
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

      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4">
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
