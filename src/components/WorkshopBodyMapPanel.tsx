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
import CarBodySilhouette from "./workshop/CarBodySilhouette";

interface Props {
  value: WorkshopChecklist;
  onChange?: (next: WorkshopChecklist) => void;
  readOnly?: boolean;
  className?: string;
}

function CarSilhouette({ view }: { view: BodyMarkView }) {
  return <CarBodySilhouette view={view} />;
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
            Elegí el tipo y tocá la vista para marcar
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
              <div className="relative min-w-0 overflow-hidden rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink shadow-[var(--shadow-sm)]">
                <svg
                  viewBox="0 0 120 100"
                  className={`block h-auto w-full ${editable ? "cursor-crosshair" : ""}`}
                  role="img"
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

      {marks.length ? (
        <ul className="min-w-0 space-y-1.5">
          {marks.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                disabled={!editable}
                onClick={() => setSelectedId(m.id)}
                className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs hover:bg-[var(--color-input-bg)] ${
                  selectedId === m.id
                    ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30"
                    : "border-[var(--color-panel-border)]"
                }`}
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
