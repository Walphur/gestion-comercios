import {
  Children,
  forwardRef,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type ElementType,
} from "react";
import { createPortal } from "react-dom";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  MouseEvent,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { ChevronDown, Loader2, Search, X } from "lucide-react";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 active:scale-[0.98] shadow-sm shadow-brand-600/15",
  secondary:
    "bg-[var(--color-input-bg)] text-ink border border-[var(--color-panel-border)] hover:bg-brand-50 dark:hover:bg-brand-950/40 hover:border-brand-300 active:scale-[0.98]",
  danger:
    "bg-[var(--color-danger)] text-white hover:opacity-90 active:opacity-80 active:scale-[0.98]",
  ghost:
    "text-ink-muted hover:bg-brand-50 dark:hover:bg-brand-950/40 hover:text-brand-800 dark:hover:text-brand-200 active:scale-[0.98]",
};

const SIZES: Record<Size, string> = {
  sm: "rounded-lg px-3 py-1.5 text-xs",
  md: "rounded-xl px-4 py-2 text-sm",
};

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    value != null &&
    (typeof value === "object" || typeof value === "function") &&
    typeof (value as PromiseLike<unknown>).then === "function"
  );
}

/**
 * Si el onClick devuelve una promesa, el botón se traba en el mismo instante (ref, no estado:
 * un segundo clic o Enter en el mismo tick no entra) y se libera recién cuando la promesa termina.
 */
function useAutoLock(onClick: ButtonHTMLAttributes<HTMLButtonElement>["onClick"], blocked: boolean) {
  const lockRef = useRef(false);
  const mountedRef = useRef(true);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    if (lockRef.current || blocked) {
      e.preventDefault();
      return;
    }
    const result: unknown = onClick?.(e);
    if (!isThenable(result)) return;
    lockRef.current = true;
    setPending(true);
    const release = () => {
      lockRef.current = false;
      if (mountedRef.current) setPending(false);
    };
    Promise.resolve(result).then(release, (err: unknown) => {
      release();
      console.error(err);
    });
  }

  return { pending, handleClick: onClick ? handleClick : undefined };
}

const BUSY_ICON_CLASS = "wt-btn-spin shrink-0 animate-spin";

/** Primer ícono de los hijos (para cambiarlo por la ruedita sin que el botón cambie de ancho). */
function leadingIconIndex(items: ReturnType<typeof Children.toArray>): number {
  const first = items.findIndex((c) => !(typeof c === "string" && c.trim() === ""));
  const el = items[first];
  return isValidElement(el) && typeof el.type !== "string" ? first : -1;
}

function busyContent(children: ReactNode, fallbackSize: number): { content: ReactNode; overlay: boolean } {
  const items = Children.toArray(children);
  const idx = leadingIconIndex(items);
  if (idx < 0) return { content: children, overlay: true };
  const icon = items[idx] as ReactElement<{ size?: number | string }>;
  const size = Number(icon.props.size) || fallbackSize;
  const next = [...items];
  next[idx] = <Loader2 key="wt-busy" size={size} className={BUSY_ICON_CLASS} aria-hidden />;
  return { content: next, overlay: false };
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  loading = false,
  disabled,
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /** Traba el botón y muestra la ruedita. Si onClick devuelve una promesa, pasa solo. */
  loading?: boolean;
}) {
  const { pending, handleClick } = useAutoLock(onClick, Boolean(disabled || loading));
  const busy = loading || pending;
  const iconSize = size === "sm" ? 14 : 16;
  const { content, overlay } = busy ? busyContent(children, iconSize) : { content: children, overlay: false };
  const stateClass = busy
    ? "cursor-wait opacity-60 active:scale-100"
    : "disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 disabled:shadow-none";
  const positioned = /(^|\s)(absolute|fixed|sticky)(\s|$)/.test(className);
  const overlayAnchor = overlay && !positioned ? "relative" : "";
  return (
    <button
      className={`${overlayAnchor} inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 ${stateClass} ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      onClick={handleClick}
      {...props}
    >
      {overlay ? (
        <>
          <span className="invisible inline-flex min-w-0 items-center justify-center gap-2">
            {content}
          </span>
          <span className="absolute inset-0 flex items-center justify-center">
            <Loader2 size={iconSize} className={BUSY_ICON_CLASS} aria-hidden />
          </span>
        </>
      ) : (
        content
      )}
    </button>
  );
}

export const fieldClass =
  "wt-field w-full rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-3.5 py-3 text-sm text-ink shadow-sm shadow-black/[0.02] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-ink-muted/55 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:focus:ring-brand-500/25";

/** Inputs compactos en celdas de tabla. */
export const tableCellInputClass =
  "wt-field min-w-0 rounded-lg border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-2.5 py-2 text-sm text-ink tabular-nums outline-none transition-[border-color,box-shadow] duration-150 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:focus:ring-brand-500/25";

/** Flechas de 1 en 1 y seleccionar todo al enfocar (decimales solo si se escriben a mano). */
export function numberFieldFocusProps(
  onFocus?: InputHTMLAttributes<HTMLInputElement>["onFocus"],
): Pick<InputHTMLAttributes<HTMLInputElement>, "step" | "onFocus"> {
  return {
    step: 1,
    onFocus: (e) => {
      e.currentTarget.select();
      onFocus?.(e);
    },
  };
}

/** Input numérico compacto para celdas de tabla (flechas ±1, seleccionar al enfocar). */
export const TableNumberInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TableNumberInput({ className = "", onFocus, step: _step, ...props }, ref) {
    const focusProps = numberFieldFocusProps(onFocus);
    return (
      <input
        ref={ref}
        type="number"
        className={`${tableCellInputClass} wt-field--number ${className}`.trim()}
        {...focusProps}
        {...props}
      />
    );
  },
);

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & {
    label?: string;
    hint?: string;
    error?: string;
    startAdornment?: ReactNode;
    endAdornment?: ReactNode;
  }
>(function Input(
  { label, hint, error, className = "", id, startAdornment, endAdornment, type, step: _step, onFocus, ...props },
  ref,
) {
  const inputId = id ?? (label ? `field-${label.replace(/\s+/g, "-").toLowerCase()}` : undefined);
  const hasAdornment = Boolean(startAdornment || endAdornment);
  const isNumber = type === "number";
  const numberClass = isNumber ? "wt-field--number" : "";
  const numberProps = isNumber ? numberFieldFocusProps(onFocus) : { onFocus };
  const inputEl = (
    <input
      ref={ref}
      id={inputId}
      type={type}
      aria-invalid={error ? true : undefined}
      aria-describedby={
        error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
      }
      className={`${fieldClass} ${numberClass} ${error ? "border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[var(--color-danger-bg)]" : ""} ${startAdornment ? "pl-10" : ""} ${endAdornment ? "wt-field--adorned-end" : ""} ${className}`}
      {...numberProps}
      {...props}
    />
  );
  return (
    <label className="block" htmlFor={inputId}>
      {label && <span className="field-label">{label}</span>}
      {hasAdornment ? (
        <div className="relative">
          {startAdornment && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted">
              {startAdornment}
            </span>
          )}
          {inputEl}
          {endAdornment && (
            <span className="absolute inset-y-0 right-1.5 flex items-center">{endAdornment}</span>
          )}
        </div>
      ) : (
        inputEl
      )}
      {hint && !error && (
        <span id={`${inputId}-hint`} className="field-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${inputId}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
});

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & {
    label?: string;
    hint?: string;
    error?: string;
  }
>(function TextArea({ label, hint, error, className = "", id, rows = 3, ...props }, ref) {
  const areaId = id ?? (label ? `field-${label.replace(/\s+/g, "-").toLowerCase()}` : undefined);
  return (
    <label className="block" htmlFor={areaId}>
      {label && <span className="field-label">{label}</span>}
      <textarea
        ref={ref}
        id={areaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        className={`${fieldClass} min-h-[5.5rem] resize-y ${error ? "border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[var(--color-danger-bg)]" : ""} ${className}`}
        {...props}
      />
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
});

const DECIMAL_INPUT_RE = /^-?\d*(?:[.,]\d*)?$/;

function formatNumericDisplay(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return String(value);
}

function parseNumericText(text: string): number {
  const normalized = text.trim().replace(",", ".");
  if (normalized === "" || normalized === "-" || normalized === ".") return 0;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

type NumericFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange"> & {
  value: number;
  onChange: (value: number) => void;
};

/** Input numérico sin etiqueta (tablas, celdas compactas). */
export function NumericField({
  className = "",
  value,
  onChange,
  step: _step,
  min,
  max,
  ...props
}: NumericFieldProps) {
  const [text, setText] = useState(() => formatNumericDisplay(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) {
      setText(formatNumericDisplay(value));
    }
  }, [value]);

  return (
    <input
      {...props}
      type="text"
      inputMode="decimal"
      className={`${fieldClass} ${className}`}
      value={text}
      onFocus={(e) => {
        focused.current = true;
        e.currentTarget.select();
        props.onFocus?.(e);
      }}
      onChange={(e) => {
        const next = e.target.value;
        if (next === "" || DECIMAL_INPUT_RE.test(next)) {
          setText(next);
        }
      }}
      onBlur={(e) => {
        focused.current = false;
        let parsed = parseNumericText(text);
        if (min != null && parsed < Number(min)) parsed = Number(min);
        if (max != null && parsed > Number(max)) parsed = Number(max);
        onChange(parsed);
        setText(formatNumericDisplay(parsed));
        props.onBlur?.(e);
      }}
    />
  );
}

/** Campo numérico que permite borrar con Delete/Backspace (no usa type=number). */
export function NumericInput({
  label,
  hint,
  error,
  className = "",
  value,
  onChange,
  ...props
}: NumericFieldProps & { label?: string; hint?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="field-label">{label}</span>}
      <NumericField className={`${error ? "border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[var(--color-danger-bg)]" : ""} ${className}`} value={value} onChange={onChange} {...props} />
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

export function Select({
  label,
  hint,
  error,
  className = "",
  children,
  id,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string; hint?: string; error?: string }) {
  const selectId = id ?? (label ? `field-${label.replace(/\s+/g, "-").toLowerCase()}` : undefined);
  return (
    <label className="block" htmlFor={selectId}>
      {label && <span className="field-label">{label}</span>}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          className={`wt-select ${fieldClass} ${error ? "border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[var(--color-danger-bg)]" : ""} ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={18}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
          aria-hidden
        />
      </div>
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

type CardVariant =
  | "default"
  | "elevated"
  | "kpi"
  | "kpi-featured"
  | "flat"
  | "form"
  | "items"
  | "summary";

const CARD_VARIANTS: Record<CardVariant, string> = {
  default: "wt-card p-4",
  elevated: "wt-card wt-card--elevated p-5",
  kpi: "wt-card wt-card--kpi",
  "kpi-featured": "wt-card wt-card--kpi-featured",
  flat: "border-0 bg-transparent p-0 shadow-none",
  form: "wt-card wt-card--form",
  items: "wt-card wt-card--items",
  summary: "wt-card wt-card--summary",
};

export function Card({
  children,
  className = "",
  variant = "default",
}: {
  children: ReactNode;
  className?: string;
  variant?: CardVariant;
}) {
  return <div className={`${CARD_VARIANTS[variant]} ${className}`.trim()}>{children}</div>;
}

export function SelectableCard({
  selected = false,
  onClick,
  icon: Icon,
  title,
  subtitle,
  className = "",
}: {
  selected?: boolean;
  onClick: () => void;
  icon?: ElementType;
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`selectable-card ${selected ? "selectable-card--selected" : ""} ${className}`.trim()}
    >
      {Icon && (
        <span className="selectable-card__icon" aria-hidden>
          <Icon size={18} strokeWidth={2.25} />
        </span>
      )}
      <span className="min-w-0">
        <span className="selectable-card__title">{title}</span>
        {subtitle && <span className="selectable-card__subtitle">{subtitle}</span>}
      </span>
    </button>
  );
}

export function PageContent({
  children,
  className = "",
  narrow = false,
  wide = false,
}: {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
  wide?: boolean;
}) {
  const width = narrow ? "page-content--narrow" : wide ? "page-content--wide" : "";
  return <div className={`page-content wt-animate-in editor-layout ${width} ${className}`.trim()}>{children}</div>;
}

export function CardSectionTitle({
  icon: Icon,
  title,
  description,
  className = "",
}: {
  icon?: ElementType;
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={`card-section-head ${className}`.trim()}>
      {Icon && (
        <span className="card-section-head__icon" aria-hidden>
          <Icon size={18} strokeWidth={2} />
        </span>
      )}
      <div className="min-w-0">
        <h3 className="card-section-head__title">{title}</h3>
        {description && <p className="card-section-head__desc">{description}</p>}
      </div>
    </div>
  );
}

export function SummaryTotalCard({
  lines,
  total,
  totalLabel = "Total",
  icon: Icon,
  accent = "brand",
}: {
  lines?: { label: string; value: string }[];
  total: string;
  totalLabel?: string;
  icon?: ElementType;
  accent?: "brand" | "accent" | "success" | "warning" | "danger" | "info" | "emerald" | "amber" | "sky" | "violet" | "rose";
}) {
  const accents: Record<string, string> = {
    brand: "text-brand-600 dark:text-brand-300",
    accent: "text-accent-600 dark:text-[var(--color-accent-500)]",
    success: "text-[var(--color-success)]",
    warning: "text-[var(--color-warning)]",
    danger: "text-[var(--color-danger)]",
    info: "text-[var(--color-info)]",
    emerald: "text-[var(--color-success)]",
    amber: "text-[var(--color-warning)]",
    sky: "text-[var(--color-info)]",
    violet: "text-brand-600 dark:text-brand-300",
    rose: "text-[var(--color-danger)]",
  };
  return (
    <Card variant="summary" className="relative overflow-hidden text-right">
      {Icon && (
        <div className={`mb-2 inline-flex items-center justify-center ${accents[accent] ?? accents.brand}`}>
          <Icon size={20} strokeWidth={2} />
        </div>
      )}
      {lines?.map((line) => (
        <p key={line.label} className="summary-total-card__line">
          <span>{line.label}</span>
          <span className="tabular-nums">{line.value}</span>
        </p>
      ))}
      <p className="summary-total-card__label">{totalLabel}</p>
      <p className="summary-total-card__value tabular-nums">{total}</p>
    </Card>
  );
}

/** KPI compacto unificado (Dashboard / Ventas / finanzas). */
export function StatCard({
  label,
  value,
  detail,
  delta,
  deltaTone = "neutral",
  icon: Icon,
  href,
  onClick,
  featured = false,
  footer,
  className = "",
}: {
  label: string;
  value: string;
  detail?: string;
  delta?: string;
  deltaTone?: "up" | "down" | "neutral";
  icon?: ElementType;
  href?: string;
  onClick?: () => void;
  /** Destaca el KPI principal (ventas del día, etc.). */
  featured?: boolean;
  /** Acciones al pie (botones / links). */
  footer?: ReactNode;
  className?: string;
}) {
  const deltaClass =
    deltaTone === "up"
      ? "text-semantic-success"
      : deltaTone === "down"
        ? "text-semantic-danger"
        : "text-ink-muted";
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="stat-card__label">{label}</p>
        {Icon && (
          <span className="stat-card__icon" aria-hidden>
            <Icon size={featured ? 20 : 18} strokeWidth={2} />
          </span>
        )}
      </div>
      <p className={`stat-card__value tabular-nums ${featured ? "stat-card__value--lg" : ""}`.trim()}>
        {value}
      </p>
      {(detail || delta) && (
        <p className="stat-card__meta">
          {delta && <span className={deltaClass}>{delta}</span>}
          {delta && detail ? <span className="text-ink-muted"> · </span> : null}
          {detail && <span className="text-ink-muted">{detail}</span>}
        </p>
      )}
      {footer && <div className="stat-card__footer">{footer}</div>}
    </>
  );
  const cls =
    `stat-card ${featured ? "stat-card--featured" : ""} ${onClick || href ? "stat-card--interactive" : ""} ${className}`.trim();
  if (href) {
    return (
      <a href={href} className={cls} onClick={onClick}>
        {body}
      </a>
    );
  }
  if (onClick) {
    return (
      <button type="button" className={cls} onClick={onClick}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Buscar…",
  label,
  className = "",
  inputClassName = "",
  onClear,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  inputClassName?: string;
  onClear?: () => void;
  autoFocus?: boolean;
}) {
  const clear = onClear ?? (() => onChange(""));
  return (
    <div className={`search-input ${className}`.trim()}>
      <Input
        label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className={inputClassName}
        startAdornment={<Search size={16} strokeWidth={2} aria-hidden />}
        endAdornment={
          value ? (
            <button
              type="button"
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-[var(--color-input-bg)] hover:text-ink"
              aria-label="Limpiar búsqueda"
              onClick={clear}
            >
              <X size={14} strokeWidth={2.25} />
            </button>
          ) : undefined
        }
      />
    </div>
  );
}

export function FilterBar({
  children,
  className = "",
  collapseLabel = "Filtros",
  defaultOpen = false,
}: {
  children: ReactNode;
  className?: string;
  collapseLabel?: string;
  /** En móvil (&lt; md) empieza cerrado si false. */
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`filter-bar ${className}`.trim()}>
      <button
        type="button"
        className="filter-bar__toggle md:hidden"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {collapseLabel}
        <ChevronDown
          size={16}
          className={`transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      <div className={`filter-bar__body ${open ? "is-open" : ""}`}>{children}</div>
    </div>
  );
}

type StatusTone = "success" | "warning" | "danger" | "info" | "neutral" | "brand";

export function StatusBadge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
}) {
  return <span className={`status-badge status-badge--${tone} ${className}`.trim()}>{children}</span>;
}

export function LoadingState({
  label = "Cargando…",
  compact = false,
  className = "",
}: {
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`loading-state ${compact ? "loading-state--compact" : ""} ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <Spinner size={compact ? 18 : 22} />
      <span>{label}</span>
    </div>
  );
}

export function SectionCard({
  title,
  description,
  icon: Icon,
  actions,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  icon?: ElementType;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`section-card ${className}`.trim()}>
      {(title || actions) && (
        <div className="section-card__head">
          <div className="min-w-0 flex items-start gap-3">
            {Icon && (
              <span className="section-card__icon" aria-hidden>
                <Icon size={18} strokeWidth={2} />
              </span>
            )}
            <div className="min-w-0">
              {title && <h3 className="section-card__title">{title}</h3>}
              {description && <p className="section-card__desc">{description}</p>}
            </div>
          </div>
          {actions && <div className="section-card__actions">{actions}</div>}
        </div>
      )}
      <div className="section-card__body">{children}</div>
    </section>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  filters,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Fila de filtros a la derecha, debajo de las acciones. En anchos chicos baja y se acomoda. */
  filters?: ReactNode;
}) {
  if (filters) {
    return (
      <div data-testid="page-header" className="flex min-w-0 flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-[var(--color-panel-border)] bg-[var(--color-panel)] px-4 pb-5 pt-6 md:px-5 md:pb-5 md:pt-7 lg:px-7">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-sm leading-relaxed text-ink-muted">{subtitle}</p>}
        </div>
        <div className="ml-auto flex min-w-0 max-w-full flex-col items-end gap-3 pt-1">
          {actions && <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">{actions}</div>}
          {filters}
        </div>
      </div>
    );
  }
  return (
    <div data-testid="page-header" className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b border-[var(--color-panel-border)] bg-[var(--color-panel)] px-4 pb-4 pt-4 md:px-5 md:pt-5 lg:px-7">
      <div className="min-w-0 flex-[1_1_12rem]">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm leading-relaxed text-ink-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  /** Nombre accesible cuando el texto del interruptor está al lado. */
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-600"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transition-transform ${
          checked ? "translate-x-[1.35rem]" : "translate-x-1"
        }`}
      />
    </button>
  );
}

/** Botón Activo / Inactivo con contraste claro en tema oscuro. */
export function SegmentToggle({
  value,
  onChange,
  onLabel = "Activo",
  offLabel = "Inactivo",
  onActiveLabel,
  offActiveLabel,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  onLabel?: string;
  offLabel?: string;
  onActiveLabel?: string;
  offActiveLabel?: string;
}) {
  const onText = onActiveLabel ?? onLabel;
  const offText = offActiveLabel ?? offLabel;
  return (
    <div className="inline-flex rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] p-1">
      <button
        type="button"
        onClick={() => onChange(true)}
        className={`rounded-lg px-5 py-2 text-sm font-semibold transition-all ${
          value ? "bg-brand-600 text-white shadow-sm" : "text-ink-muted hover:text-ink"
        }`}
      >
        {onText}
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        className={`rounded-lg px-5 py-2 text-sm font-semibold transition-all ${
          !value
            ? "bg-slate-600 text-white shadow-sm dark:bg-slate-500"
            : "text-ink-muted hover:text-ink"
        }`}
      >
        {offText}
      </button>
    </div>
  );
}

const openModalStack: symbol[] = [];

export function Modal({
  open,
  title,
  onClose,
  onRequestClose,
  children,
  wide = false,
  icon,
  footer,
  subtitle,
  size = "default",
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  /** Si devuelve false, no cierra (p. ej. confirmación). */
  onRequestClose?: () => boolean | void;
  children: ReactNode;
  wide?: boolean;
  icon?: ReactNode;
  /** Contenido fijo abajo. El cuerpo scrollea; el encabezado y el pie no. */
  footer?: ReactNode;
  /** Línea secundaria bajo el título. Si se omite, el encabezado no cambia. */
  subtitle?: string;
  size?: "default" | "checkout" | "form" | "salon";
}) {
  const stackToken = useRef<symbol | null>(null);
  useEffect(() => {
    if (!open) return;
    const token = Symbol("modal");
    stackToken.current = token;
    openModalStack.push(token);
    return () => {
      const i = openModalStack.indexOf(token);
      if (i >= 0) openModalStack.splice(i, 1);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (openModalStack[openModalStack.length - 1] !== stackToken.current) return;
        e.preventDefault();
        e.stopPropagation();
        const ok = onRequestClose?.();
        if (ok !== false) onClose();
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose, onRequestClose]);

  if (!open) return null;
  function tryClose() {
    const ok = onRequestClose?.();
    if (ok !== false) onClose();
  }
  const checkout = size === "checkout" || size === "salon";
  const framed = checkout || size === "form" || Boolean(footer);
  const widthClass =
    size === "salon"
      ? "max-w-[min(1280px,calc(100vw-1.5rem))]"
      : size === "checkout"
        ? "max-w-[960px]"
        : size === "form"
          ? "max-w-[880px]"
          : wide
            ? "max-w-3xl"
            : "max-w-lg";
  const heightClass =
    size === "salon" ? "h-[min(92dvh,56rem)] max-h-[92dvh]" : "max-h-[90vh]";
  // Va al body: dentro de un contenedor con z-index propio quedaría debajo de las barras fijas de la página.
  return createPortal(
    <div
      className={`wt-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-4 ${
        checkout ? "" : "backdrop-blur-[3px]"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="wt-modal-title"
    >
      <div
        className={`wt-modal-panel flex w-full min-w-0 flex-col rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] shadow-2xl ${heightClass} ${widthClass} ${
          framed ? "overflow-hidden" : "overflow-y-auto"
        }`}
      >
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b border-[var(--color-panel-border)] ${
            framed ? "px-4 py-3.5 sm:px-5" : "px-6 py-5"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {icon ? (
              <span
                className={
                  size === "form"
                    ? "pf-modal-icon"
                    : "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] text-ink"
                }
              >
                {icon}
              </span>
            ) : null}
            <div className="min-w-0">
              <h2
                id="wt-modal-title"
                className={`truncate font-display font-semibold tracking-tight text-ink ${
                  framed ? "text-lg" : "text-xl"
                }`}
              >
                {title}
              </h2>
              {subtitle ? <p className="pf-modal-sub">{subtitle}</p> : null}
            </div>
          </div>
          <button
            type="button"
            onClick={tryClose}
            className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-[var(--color-input-bg)] hover:text-ink active:scale-95"
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>
        <div
          className={
            size === "salon"
              ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-4 sm:p-5"
              : framed
                ? "min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-5"
                : "p-6"
          }
        >
          {children}
        </div>
        {footer ? (
          <div className="shrink-0 border-t border-[var(--color-panel-border)] bg-[var(--color-panel)] px-4 py-3 sm:px-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

type AlertVariant = "success" | "warning" | "danger" | "info";

export function Alert({
  variant = "info",
  children,
  className = "",
}: {
  variant?: AlertVariant;
  children: ReactNode;
  className?: string;
}) {
  return <div className={`wt-alert wt-alert--${variant} ${className}`}>{children}</div>;
}

type BadgeVariant = "success" | "warning" | "danger" | "neutral" | "info";

export function Badge({
  variant = "neutral",
  children,
  className = "",
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}) {
  return <span className={`wt-badge wt-badge--${variant} ${className}`}>{children}</span>;
}

export function IconButton({
  label,
  variant = "ghost",
  className = "",
  children,
  disabled,
  onClick,
  loading = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  variant?: "ghost" | "danger";
  loading?: boolean;
}) {
  const { pending, handleClick } = useAutoLock(onClick, Boolean(disabled || loading));
  const busy = loading || pending;
  const content = busy ? busyContent(children, 16).content : children;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={`wt-icon-btn ${variant === "danger" ? "wt-icon-btn--danger" : ""} ${busy ? "cursor-wait opacity-60" : ""} ${className}`}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      onClick={handleClick}
      {...props}
    >
      {content}
    </button>
  );
}

export function Spinner({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      className={`wt-spinner ${className || "text-brand-600"}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
      />
    </svg>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon,
  compact = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ElementType;
  compact?: boolean;
}) {
  return (
    <div className={`wt-empty ${compact ? "wt-empty--compact" : ""}`}>
      {Icon && (
        <div className="wt-empty-icon">
          <Icon size={compact ? 24 : 28} strokeWidth={1.75} />
        </div>
      )}
      <p className="wt-empty-title">{title}</p>
      {description && <p className="mt-1.5 text-sm leading-relaxed">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function FormSection({
  title,
  description,
  icon: Icon,
  children,
}: {
  title?: string;
  description?: string;
  icon?: ElementType;
  children: ReactNode;
}) {
  return (
    <section className="form-section">
      {title && (
        <div className="form-section-head">
          {Icon && (
            <span className="form-section-head__icon" aria-hidden>
              <Icon size={16} strokeWidth={2} />
            </span>
          )}
          <h3 className="form-section-title">{title}</h3>
        </div>
      )}
      {description && <p className="text-sm leading-relaxed text-ink-muted">{description}</p>}
      {children}
    </section>
  );
}

export function FormGrid({
  children,
  cols = 1,
  className = "",
}: {
  children: ReactNode;
  cols?: 1 | 2;
  className?: string;
}) {
  return (
    <div className={`form-grid ${cols === 2 ? "form-grid--2" : ""} ${className}`}>{children}</div>
  );
}

export function FormActions({
  children,
  sticky = false,
}: {
  children: ReactNode;
  sticky?: boolean;
}) {
  return (
    <div className={`form-actions ${sticky ? "form-actions--sticky" : ""}`.trim()}>{children}</div>
  );
}

export function DataTableShell({
  children,
  footer,
  className = "",
}: {
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const scroll = className.includes("data-table-wrap--scroll");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let frame = 0;
    const label = () => {
      frame = 0;
      root.querySelectorAll("table.data-table").forEach((table) => {
        const heads = Array.from(table.querySelectorAll("thead tr:last-child th")).map((th) => ({
          text: (th.textContent ?? "").trim(),
          actions: th.classList.contains("col-actions"),
        }));
        table.querySelectorAll("tbody tr").forEach((tr) => {
          let col = 0;
          Array.from(tr.children).forEach((cell) => {
            const span = (cell as HTMLTableCellElement).colSpan || 1;
            const head = span === 1 ? heads[col] : undefined;
            if (head?.actions) {
              cell.setAttribute("data-actions", "");
              cell.removeAttribute("data-label");
            } else if (head?.text) {
              cell.setAttribute("data-label", head.text);
            } else {
              cell.removeAttribute("data-label");
            }
            col += span;
          });
        });
      });
    };
    label();
    const observer = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(label);
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div
      ref={ref}
      className={`data-table-wrap ${scroll ? "" : "overflow-hidden"} ${className}`.trim()}
    >
      {children}
      {footer}
    </div>
  );
}

export function TablePagination({
  page,
  totalPages,
  total,
  pageSize,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPage: (page: number) => void;
}) {
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="table-pagination">
      <span>
        Página {page} de {totalPages} · {from}–{to} de {total.toLocaleString("es-AR")}
      </span>
      <div className="flex gap-1">
        <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Anterior
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Siguiente
        </Button>
      </div>
    </div>
  );
}
