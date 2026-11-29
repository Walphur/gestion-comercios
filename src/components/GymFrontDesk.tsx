import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, UserRound } from "lucide-react";
import { Button, Input } from "./ui";
import { formatMoney, todayYmd } from "../lib/format";
import { useAppConfig } from "../context/AppConfig";
import {
  evaluateGymAccess,
  listMembershipsExpiringSoon,
  searchGymCustomers,
  type GymAccessLight,
  type GymAccessResult,
  type Membership,
} from "../db/gym";

const LIGHT_STYLE: Record<
  GymAccessLight,
  { bg: string; border: string; label: string; dot: string }
> = {
  verde: {
    bg: "bg-[var(--color-success-bg)]",
    border: "border-[var(--color-success)]/40",
    label: "Puede entrar",
    dot: "bg-[var(--color-success)]",
  },
  amarillo: {
    bg: "bg-[var(--color-warning-bg)]",
    border: "border-[var(--color-warning)]/40",
    label: "Entrar con aviso",
    dot: "bg-[var(--color-warning)]",
  },
  rojo: {
    bg: "bg-[var(--color-danger-bg)]",
    border: "border-[var(--color-danger)]/40",
    label: "No entra",
    dot: "bg-[var(--color-danger)]",
  },
};

type Hit = { id: number; name: string; document: string | null; phone: string | null };

export default function GymFrontDesk() {
  const { currency } = useAppConfig();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [access, setAccess] = useState<GymAccessResult | null>(null);
  const [expiring, setExpiring] = useState<Membership[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadExpiring = useCallback(() => {
    listMembershipsExpiringSoon(7)
      .then(setExpiring)
      .catch(() => setExpiring([]));
  }, []);

  useEffect(() => {
    loadExpiring();
  }, [loadExpiring]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    const t = setTimeout(() => {
      searchGymCustomers(q)
        .then(setHits)
        .catch(() => setHits([]));
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  async function pickCustomer(id: number) {
    setSelectedId(id);
    setBusy(true);
    setError("");
    try {
      const result = await evaluateGymAccess(id);
      setAccess(result);
      setHits([]);
      setQuery(result.membership?.customer_name ?? "");
    } catch {
      setError("No se pudo evaluar el acceso.");
      setAccess(null);
    } finally {
      setBusy(false);
    }
  }

  const light = access?.light;
  const style = light ? LIGHT_STYLE[light] : null;
  const member = access?.membership;

  return (
    <div className="space-y-6">
      <section className="min-w-0 space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Recepción · {todayYmd()}
        </p>
        <label className="block min-w-0">
          <span className="sr-only">Buscar socio</span>
          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setAccess(null);
                setSelectedId(null);
              }}
              placeholder="Buscar socio por nombre, DNI o teléfono"
              className="w-full pl-10 text-base"
              autoComplete="off"
            />
          </div>
        </label>

        {hits.length > 0 && (
          <ul className="overflow-hidden rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] shadow-[var(--shadow-sm)]">
            {hits.map((h) => (
              <li key={h.id} className="border-b border-[var(--color-panel-border)] last:border-0">
                <button
                  type="button"
                  className="flex w-full min-w-0 items-center gap-3 px-4 py-3 text-left hover:bg-[var(--color-input-bg)]"
                  onClick={() => void pickCustomer(h.id)}
                >
                  <UserRound size={18} className="shrink-0 text-ink-muted" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{h.name}</span>
                    <span className="block truncate text-sm text-ink-muted">
                      {[h.document, h.phone].filter(Boolean).join(" · ") || "Sin DNI ni teléfono"}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}

        {busy ? (
          <p className="text-sm text-ink-muted">Consultando…</p>
        ) : access && style ? (
          <div
            className={`min-w-0 rounded-2xl border px-4 py-5 shadow-[var(--shadow-sm)] sm:px-6 ${style.bg} ${style.border}`}
          >
            <div className="flex flex-wrap items-start gap-4">
              <div
                className={`mt-1 h-14 w-14 shrink-0 rounded-full ${style.dot} ring-4 ring-white/40 dark:ring-black/20`}
                aria-hidden
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-display text-xl font-semibold text-ink sm:text-2xl">
                  {member?.customer_name ??
                    hits.find((h) => h.id === selectedId)?.name ??
                    "Socio"}
                </p>
                <p className="text-sm font-semibold uppercase tracking-wide text-ink">
                  {style.label}
                </p>
                <p className="text-sm text-ink-muted">{access.reason}</p>
                {member ? (
                  <p className="text-sm text-ink">
                    {member.plan_name}
                    {member.ends_on ? ` · vence ${member.ends_on}` : ""}
                    {member.credits_remaining != null
                      ? ` · ${member.credits_remaining} créditos`
                      : ""}
                  </p>
                ) : null}
                {access.hasDebt ? (
                  <p className="text-sm font-medium text-ink">
                    Deuda de cuota: {formatMoney(access.debtAmount, currency)}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="secondary" disabled title="Check-in con QR en el próximo slice">
                Check-in
              </Button>
              {member ? (
                <Link to={`/membresias?id=${member.id}`}>
                  <Button variant="secondary">Cobrar cuota</Button>
                </Link>
              ) : (
                <Link to="/membresias">
                  <Button variant="secondary">Asignar plan</Button>
                </Link>
              )}
              {selectedId ? (
                <Link to={`/clientes?id=${selectedId}`}>
                  <Button variant="ghost">Ver ficha</Button>
                </Link>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--color-panel-border)] bg-[var(--color-panel)] px-4 py-10 text-center">
            <p className="font-display text-lg text-ink">Buscá un socio para ver si puede entrar</p>
            <p className="mt-1 text-sm text-ink-muted">
              El semáforo mira la membresía, la vigencia y la deuda de cuota.
            </p>
          </div>
        )}
      </section>

      <section className="min-w-0">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-ink">Vencen en 7 días</h2>
          <Link to="/membresias" className="text-sm font-medium text-brand-700 hover:underline">
            Ver membresías
          </Link>
        </div>
        {expiring.length === 0 ? (
          <p className="text-sm text-ink-muted">Nadie vence esta semana.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-panel-border)] overflow-hidden rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)]">
            {expiring.map((m) => (
              <li key={m.id} className="flex min-w-0 items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{m.customer_name}</p>
                  <p className="truncate text-sm text-ink-muted">
                    {m.plan_name} · vence {m.ends_on}
                  </p>
                </div>
                <Link
                  to={`/membresias?id=${m.id}`}
                  className="shrink-0 text-sm font-semibold text-brand-700 hover:underline"
                >
                  Renovar
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
