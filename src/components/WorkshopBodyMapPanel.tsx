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
  const stroke = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
  const soft = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinejoin: "round" as const,
    opacity: 0.55,
  };

  if (view === "front") {
    return (
      <g pointerEvents="none">
        <path d="M28 78 H92 L88 58 L78 42 H42 L32 58 Z" {...stroke} />
        <path d="M42 42 L46 24 H74 L78 42" {...stroke} />
        <path d="M48 26 H72 L74 40 H46 Z" {...soft} />
        <path d="M34 58 H86" {...soft} />
        <rect x="50" y="62" width="20" height="8" rx="1.5" {...soft} />
        <rect x="34" y="60" width="12" height="7" rx="2" {...soft} />
        <rect x="74" y="60" width="12" height="7" rx="2" {...soft} />
        <path d="M28 66 L18 62 M92 66 L102 62" {...stroke} />
        <ellipse cx="38" cy="86" rx="9" ry="5" {...stroke} />
        <ellipse cx="82" cy="86" rx="9" ry="5" {...stroke} />
      </g>
    );
  }

  if (view === "rear") {
    return (
      <g pointerEvents="none">
        <path d="M28 78 H92 L88 56 L76 40 H44 L32 56 Z" {...stroke} />
        <path d="M44 40 L48 22 H72 L76 40" {...stroke} />
        <path d="M50 24 H70 L72 38 H48 Z" {...soft} />
        <path d="M34 56 H86" {...soft} />
        <rect x="52" y="58" width="16" height="10" rx="1.5" {...soft} />
        <rect x="34" y="60" width="14" height="6" rx="1.5" {...soft} />
        <rect x="72" y="60" width="14" height="6" rx="1.5" {...soft} />
        <path d="M28 66 L18 62 M92 66 L102 62" {...stroke} />
        <ellipse cx="38" cy="86" rx="9" ry="5" {...stroke} />
        <ellipse cx="82" cy="86" rx="9" ry="5" {...stroke} />
      </g>
    );
  }

  const flip = view === "right";
  return (
    <g
      pointerEvents="none"
      transform={flip ? "translate(120,0) scale(-1,1)" : undefined}
    >
      <path
        d="M14 72 H26 L34 48 H52 L58 30 H86 L98 48 H108 V72 H98 C96 82 88 88 80 88 C72 88 66 82 64 72 H40 C38 82 30 88 22 88 C14 88 10 80 14 72 Z"
        {...stroke}
      />
      <path d="M58 30 L64 48 H86 L80 30 Z" {...soft} />
      <path d="M52 48 L58 30" {...soft} />
      <path d="M70 48 V68 M86 48 V68" {...soft} />
      <circle cx="30" cy="78" r="10" {...stroke} />
      <circle cx="30" cy="78" r="4" {...soft} />
      <circle cx="88" cy="78" r="10" {...stroke} />
      <circle cx="88" cy="78" r="4" {...soft} />
      <path d="M50 42 H46" {...soft} />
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
                          ev.preventDefault();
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
                      pointerEvents="none"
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
                  onClick={(ev) => {
                    ev.preventDefault();
                    removeMark(m.id);
                  }}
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
