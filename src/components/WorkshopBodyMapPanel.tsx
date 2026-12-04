import { useState } from "react";
import {
  BODY_MARK_KIND_LABELS,
  BODY_MARK_KINDS,
  BODY_MARK_VIEW_LABELS,
  BODY_MARK_VIEWS,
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

function CarSilhouette({ view }: { view: BodyMarkView }) {
  if (view === "front" || view === "rear") {
    return (
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
        <rect x="28" y="38" width="64" height="44" rx="8" />
        <path d="M36 38 L42 22 H78 L84 38" />
        <rect x="40" y="26" width="40" height="12" rx="2" opacity="0.55" />
        <circle cx="40" cy="86" r="7" />
        <circle cx="80" cy="86" r="7" />
        {view === "front" ? (
          <>
            <rect x="34" y="48" width="14" height="8" rx="2" opacity="0.7" />
            <rect x="72" y="48" width="14" height="8" rx="2" opacity="0.7" />
          </>
        ) : (
          <>
            <rect x="48" y="52" width="24" height="10" rx="2" opacity="0.55" />
          </>
        )}
      </g>
    );
  }
  const flip = view === "right";
  return (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
      transform={flip ? "translate(120,0) scale(-1,1)" : undefined}
    >
      <path d="M18 70 H28 L38 42 H78 L92 58 H104 V78 H18 Z" />
      <path d="M40 42 L46 28 H70 L78 42" opacity="0.85" />
      <circle cx="40" cy="80" r="8" />
      <circle cx="88" cy="80" r="8" />
    </g>
  );
}

function MarkGlyph({ kind }: { kind: BodyMarkKind }) {
  if (kind === "rayon") {
    return (
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="14"
        fontWeight="800"
        fill="currentColor"
      >
        ×
      </text>
    );
  }
  if (kind === "golpe") {
    return <circle r="5.5" fill="none" stroke="currentColor" strokeWidth="2.2" />;
  }
  return (
    <polygon
      points="0,-7 6.5,5.5 -6.5,5.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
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

  function setMarks(next: WorkshopBodyMark[]) {
    if (!onChange) return;
    onChange({
      ...value,
      body_marks: next.length ? next : undefined,
    });
  }

  function addMark(view: BodyMarkView, x: number, y: number) {
    setMarks([
      ...marks,
      {
        id: newBodyMarkId(),
        view,
        x: Math.max(0, Math.min(1, x)),
        y: Math.max(0, Math.min(1, y)),
        kind,
      },
    ]);
  }

  function removeMark(id: string) {
    setMarks(marks.filter((m) => m.id !== id));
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
            × rayón · ○ golpe · △ faltante
            {marks.length ? ` · ${marks.length} marca${marks.length === 1 ? "" : "s"}` : ""}
          </p>
        </div>
        {editable ? (
          <div className="flex min-w-0 flex-wrap gap-1.5" role="group" aria-label="Tipo de marca">
            {BODY_MARK_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                aria-pressed={kind === k}
                className={`min-h-9 rounded-full border px-3 text-xs font-medium ${
                  kind === k
                    ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100"
                    : "border-[var(--color-panel-border)] text-ink-muted hover:text-ink"
                }`}
              >
                {k === "rayon" ? "× " : k === "golpe" ? "○ " : "△ "}
                {BODY_MARK_KIND_LABELS[k]}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4">
        {BODY_MARK_VIEWS.map((view) => {
          const viewMarks = marks.filter((m) => m.view === view);
          return (
            <div key={view} className="min-w-0">
              <p className="mb-1 text-center text-xs font-semibold text-ink-muted">
                {BODY_MARK_VIEW_LABELS[view]}
              </p>
              <div className="relative min-w-0 overflow-hidden rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink">
                <svg
                  viewBox="0 0 120 100"
                  className={`block h-auto w-full ${editable ? "cursor-crosshair" : ""}`}
                  role={editable ? "button" : "img"}
                  aria-label={`Croquis ${BODY_MARK_VIEW_LABELS[view]}`}
                  onClick={
                    editable
                      ? (ev) => {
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
                      transform={`translate(${m.x * 120}, ${m.y * 100})`}
                      className={
                        m.kind === "rayon"
                          ? "text-[var(--color-warning)]"
                          : m.kind === "golpe"
                            ? "text-[var(--color-danger)]"
                            : "text-ink"
                      }
                    >
                      <MarkGlyph kind={m.kind} />
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          );
        })}
      </div>

      {marks.length ? (
        <ul className="min-w-0 space-y-1.5">
          {marks.map((m) => (
            <li
              key={m.id}
              className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-[var(--color-panel-border)] px-2.5 py-2 text-xs"
            >
              <span className="min-w-0 truncate text-ink">
                {BODY_MARK_VIEW_LABELS[m.view]} · {BODY_MARK_KIND_LABELS[m.kind]}
                {m.note ? ` — ${m.note}` : ""}
              </span>
              {editable ? (
                <button
                  type="button"
                  onClick={() => removeMark(m.id)}
                  className="shrink-0 text-[var(--color-danger)] hover:underline"
                  aria-label="Quitar marca"
                >
                  Quitar
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
