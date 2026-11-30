import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Dumbbell,
  IdCard,
  QrCode,
  Search,
  Settings,
  ShoppingCart,
  UserRound,
  Users,
} from "lucide-react";
import { Button, Input } from "./ui";
import GymDemoSeedButton from "./GymDemoSeedButton";
import GymMemberQr from "./GymMemberQr";
import GymPayChargeModal from "./GymPayChargeModal";
import { formatMoney, formatTime, todayYmd } from "../lib/format";
import { useAppConfig } from "../context/AppConfig";
import { showFlash, showUserError } from "../lib/notice";
import {
  countActiveMemberships,
  evaluateGymAccess,
  listCheckInsToday,
  listClassOccupancyToday,
  listMembershipsExpiringSoon,
  listOpenMembershipCharges,
  parseGymMemberQr,
  recordGymCheckIn,
  searchGymCustomers,
  type CheckIn,
  type CheckInResult,
  type ClassSessionOccupancy,
  type GymAccessLight,
  type GymAccessResult,
  type Membership,
  type MembershipCharge,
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

const RESULT_LABEL: Record<CheckInResult, string> = {
  ok: "OK",
  debt: "Deuda",
  expired: "Vencida",
  no_membership: "Sin plan",
  no_credit: "Sin crédito",
};

const QUICK_LINKS: {
  to: string;
  label: string;
  icon: typeof Users;
  hint?: string;
}[] = [
  { to: "/clientes", label: "Socios", icon: Users },
  { to: "/planes-gym", label: "Planes", icon: Dumbbell },
  { to: "/membresias", label: "Membresías", icon: IdCard },
  { to: "/clases-gym", label: "Clases", icon: CalendarDays },
  { to: "/profesores-gym", label: "Profesores", icon: UserRound },
  { to: "/pos", label: "Tienda", icon: ShoppingCart, hint: "Bebidas y merch" },
  { to: "/admin", label: "Config", icon: Settings },
];

type Hit = { id: number; name: string; document: string | null; phone: string | null };

function formatCheckInTime(at: string): string {
  const m = at.match(/(\d{2}:\d{2})/);
  return m?.[1] ?? at;
}

export default function GymFrontDesk() {
  const { currency } = useAppConfig();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedName, setSelectedName] = useState("");
  const [access, setAccess] = useState<GymAccessResult | null>(null);
  const [expiring, setExpiring] = useState<Membership[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [occupancy, setOccupancy] = useState<ClassSessionOccupancy[]>([]);
  const [busy, setBusy] = useState(false);
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [error, setError] = useState("");
  const [showQr, setShowQr] = useState(false);
  const [emptyGym, setEmptyGym] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [payCharge, setPayCharge] = useState<MembershipCharge | null>(null);

  const loadSidePanels = useCallback(() => {
    listMembershipsExpiringSoon(7)
      .then(setExpiring)
      .catch(() => setExpiring([]));
    listCheckInsToday(40)
      .then(setCheckIns)
      .catch(() => setCheckIns([]));
    listClassOccupancyToday()
      .then(setOccupancy)
      .catch(() => setOccupancy([]));
    countActiveMemberships()
      .then((n) => setEmptyGym(n === 0))
      .catch(() => setEmptyGym(false));
  }, []);

  useEffect(() => {
    loadSidePanels();
  }, [loadSidePanels]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 1) {
      setHits([]);
      return;
    }
    // QR / id exacto: buscar enseguida
    const exactId = parseGymMemberQr(q);
    if (exactId != null || q.length >= 2) {
      const t = setTimeout(() => {
        searchGymCustomers(q)
          .then((list) => {
            setHits(list);
            if (
              exactId != null &&
              list.length === 1 &&
              list[0].id === exactId &&
              selectedId !== exactId
            ) {
              void pickCustomer(list[0].id, list[0].name);
            }
          })
          .catch(() => setHits([]));
      }, exactId != null ? 50 : 200);
      return () => clearTimeout(t);
    }
    setHits([]);
    return;
    // pickCustomer / selectedId: auto-pick solo con QR o id exacto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, selectedId]);

  async function pickCustomer(id: number, nameHint?: string) {
    setSelectedId(id);
    setBusy(true);
    setError("");
    setShowQr(false);
    try {
      const result = await evaluateGymAccess(id);
      setAccess(result);
      setHits([]);
      const name = result.membership?.customer_name ?? nameHint ?? "";
      setSelectedName(name);
      setQuery(name);
    } catch {
      setError("No se pudo evaluar el acceso.");
      setAccess(null);
    } finally {
      setBusy(false);
    }
  }

  async function doCheckIn() {
    if (!selectedId) return;
    setCheckInBusy(true);
    try {
      const { allowed, result, access: after } = await recordGymCheckIn({
        customerId: selectedId,
      });
      setAccess(after);
      if (allowed) {
        showFlash({
          message:
            result === "debt"
              ? "Check-in OK · entró con aviso de deuda"
              : "Check-in registrado",
        });
      } else {
        showFlash({
          message: `No entra · ${RESULT_LABEL[result]} (intento anotado)`,
        });
      }
      loadSidePanels();
    } catch (e) {
      showUserError(e);
    } finally {
      setCheckInBusy(false);
    }
  }

  async function openPay() {
    const member = access?.membership;
    if (!member) return;
    try {
      const open = await listOpenMembershipCharges(member.id);
      if (open.length === 0) {
        showFlash({ message: "No hay cuotas pendientes" });
        return;
      }
      setPayCharge(open[0]);
    } catch (e) {
      showUserError(e);
    }
  }

  const light = access?.light;
  const style = light ? LIGHT_STYLE[light] : null;
  const member = access?.membership;

  return (
    <div className="space-y-6">
      <nav aria-label="Accesos rápidos del gimnasio" className="min-w-0">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Accesos rápidos
        </p>
        <ul className="flex min-w-0 flex-wrap gap-2">
          {QUICK_LINKS.map(({ to, label, icon: Icon, hint }) => (
            <li key={to}>
              <Link
                to={to}
                title={hint}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] px-3 py-2 text-sm font-medium text-ink shadow-[var(--shadow-sm)] hover:border-brand-500/40 hover:text-brand-700"
              >
                <Icon size={16} className="shrink-0 text-ink-muted" aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {emptyGym ? (
        <section className="min-w-0 rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] px-4 py-5 shadow-[var(--shadow-sm)] sm:px-6">
          <h2 className="font-display text-lg font-semibold text-ink">Cómo empezar</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-ink">
            <li>
              Creá <Link to="/planes-gym" className="font-semibold text-brand-700 hover:underline">planes</Link>{" "}
              (mensual o pack de clases).
            </li>
            <li>
              Cargá <Link to="/clientes" className="font-semibold text-brand-700 hover:underline">socios</Link>{" "}
              con DNI.
            </li>
            <li>
              Asigná una{" "}
              <Link to="/membresias" className="font-semibold text-brand-700 hover:underline">membresía</Link>{" "}
              y cobrá la cuota.
            </li>
            <li>
              En recepción: buscá o escaneá el{" "}
              <strong className="font-semibold">carnet QR</strong> del socio (no es una app: lo
              muestra en el celular o impreso).
            </li>
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <GymDemoSeedButton
              variant="primary"
              onSeeded={() => {
                loadSidePanels();
                setShowGuide(false);
              }}
            />
            <Button variant="ghost" size="sm" onClick={() => setShowGuide((v) => !v)}>
              {showGuide ? "Ocultar tip QR" : "Tip del carnet QR"}
            </Button>
            <a
              href="https://walqo.pro/plantillas/gimnasio/socios-planes-gimnasio.csv"
              className="text-sm font-medium text-brand-700 hover:underline"
              target="_blank"
              rel="noreferrer"
            >
              Descargar plantilla
            </a>
          </div>
          {showGuide ? (
            <p className="mt-3 text-sm text-ink-muted">
              El QR <code className="rounded bg-[var(--color-input-bg)] px-1">wqg:…</code> es el
              carnet del socio. Lo imprimís desde la ficha o acá, y en recepción lo escaneás en
              este buscador para ver plan, vencimiento, créditos y deuda.
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="min-w-0 space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Recepción · {todayYmd()}
        </p>
        <p className="text-sm text-ink-muted">
          Escaneá el carnet QR del socio o buscá por nombre / DNI. El código es su identificación
          para el check-in (mostralo en recepción).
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
                setSelectedName("");
                setShowQr(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && hits.length === 1) {
                  e.preventDefault();
                  void pickCustomer(hits[0].id, hits[0].name);
                }
              }}
              placeholder="Buscar socio o escanear carnet QR (wqg:…)"
              className="w-full pl-10 text-base"
              autoComplete="off"
            />
          </div>
        </label>

        {hits.length > 0 && !access ? (
          <ul className="overflow-hidden rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] shadow-[var(--shadow-sm)]">
            {hits.map((h) => (
              <li key={h.id} className="border-b border-[var(--color-panel-border)] last:border-0">
                <button
                  type="button"
                  className="flex w-full min-w-0 items-center gap-3 px-4 py-3 text-left hover:bg-[var(--color-input-bg)]"
                  onClick={() => void pickCustomer(h.id, h.name)}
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
        ) : null}

        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}

        {busy ? (
          <p className="text-sm text-ink-muted">Consultando…</p>
        ) : access && style ? (
          <div
            className={`min-w-0 rounded-2xl border px-4 py-5 shadow-[var(--shadow-sm)] sm:px-6 ${style.bg} ${style.border}`}
          >
            <div className="flex flex-wrap items-start gap-4">
              <div
                className={`mt-1 h-16 w-16 shrink-0 rounded-full ${style.dot} ring-4 ring-white/40 dark:ring-black/20`}
                aria-hidden
              />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="font-display text-xl font-semibold text-ink sm:text-2xl">
                  {(member?.customer_name ?? selectedName) || "Socio"}
                </p>
                <p className="text-sm font-semibold uppercase tracking-wide text-ink">
                  {style.label}
                </p>
                <p className="text-sm text-ink-muted">{access.reason}</p>
                {member ? (
                  <div className="grid min-w-0 gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="min-w-0 rounded-xl bg-[var(--color-panel)]/70 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                        Plan
                      </p>
                      <p className="truncate font-display text-base font-semibold text-ink">
                        {member.plan_name}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-[var(--color-panel)]/70 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                        Vence
                      </p>
                      <p className="font-display text-lg font-semibold tabular-nums text-ink">
                        {member.ends_on ?? "Sin fecha"}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-[var(--color-panel)]/70 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                        Créditos
                      </p>
                      <p className="font-display text-lg font-semibold tabular-nums text-ink">
                        {member.credits_remaining != null
                          ? member.credits_remaining
                          : "Ilimitado"}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-[var(--color-panel)]/70 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                        Deuda
                      </p>
                      <p
                        className={`font-display text-lg font-semibold tabular-nums ${
                          access.hasDebt
                            ? "text-[var(--color-danger)]"
                            : "text-ink"
                        }`}
                      >
                        {access.hasDebt
                          ? formatMoney(access.debtAmount, currency)
                          : "Sin deuda"}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => doCheckIn()} disabled={checkInBusy || !selectedId}>
                Check-in
              </Button>
              {member ? (
                <Button variant="secondary" onClick={() => openPay()}>
                  Cobrar cuota
                </Button>
              ) : (
                <Link to="/membresias">
                  <Button variant="secondary">Asignar plan</Button>
                </Link>
              )}
              {selectedId ? (
                <>
                  <Button
                    variant="secondary"
                    onClick={() => setShowQr((v) => !v)}
                    aria-label="Ver carnet QR del socio para recepción"
                  >
                    <QrCode size={18} aria-hidden />
                    {showQr ? "Ocultar carnet QR" : "Carnet QR"}
                  </Button>
                  <Link to={`/clientes?id=${selectedId}`}>
                    <Button variant="ghost">Ver ficha</Button>
                  </Link>
                </>
              ) : null}
            </div>
            {showQr && selectedId ? (
              <div className="mt-4 space-y-2">
                <p className="text-sm text-ink-muted">
                  Imprimí o mostrá este código en recepción para el check-in. No es una app del
                  socio.
                </p>
                <div className="flex justify-center sm:justify-start">
                  <GymMemberQr
                    customerId={selectedId}
                    customerName={member?.customer_name ?? selectedName}
                    document={member?.customer_document}
                    planName={member?.plan_name}
                    compact
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--color-panel-border)] bg-[var(--color-panel)] px-4 py-10 text-center">
            <p className="font-display text-lg text-ink">Buscá un socio para ver si puede entrar</p>
            <p className="mt-1 text-sm text-ink-muted">
              Nombre, DNI o carnet QR (<code className="text-xs">wqg:…</code>). El semáforo mira
              plan, vencimiento, créditos y deuda de cuota.
            </p>
          </div>
        )}
      </section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <section className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-ink">Check-ins hoy</h2>
            <span className="text-sm text-ink-muted tabular-nums">{checkIns.length}</span>
          </div>
          {checkIns.length === 0 ? (
            <p className="text-sm text-ink-muted">Todavía no hay ingresos registrados hoy.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-panel-border)] overflow-hidden rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)]">
              {checkIns.map((c) => (
                <li key={c.id} className="flex min-w-0 items-center gap-3 px-4 py-2.5">
                  <span className="shrink-0 tabular-nums text-sm text-ink-muted">
                    {formatCheckInTime(c.at)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">{c.customer_name}</p>
                    {c.note ? (
                      <p className="truncate text-xs text-ink-muted">{c.note}</p>
                    ) : null}
                  </div>
                  <span
                    className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                      c.result === "ok"
                        ? "bg-[var(--color-success-bg)] text-[var(--color-success)]"
                        : c.result === "debt"
                          ? "bg-[var(--color-warning-bg)] text-[var(--color-warning)]"
                          : "bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                    }`}
                  >
                    {RESULT_LABEL[c.result]}
                  </span>
                </li>
              ))}
            </ul>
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

        <section className="min-w-0 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-ink">Clases de hoy</h2>
            <Link to="/clases-gym" className="text-sm font-medium text-brand-700 hover:underline">
              Ver clases
            </Link>
          </div>
          {occupancy.length === 0 ? (
            <p className="text-sm text-ink-muted">No hay sesiones agendadas para hoy.</p>
          ) : (
            <ul className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {occupancy.map((s) => {
                const full = s.booked >= s.capacity;
                const almost = !full && s.booked / s.capacity >= 0.8;
                return (
                  <li
                    key={s.session_id}
                    className="min-w-0 rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] px-4 py-3"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{s.title}</p>
                        <p className="truncate text-sm text-ink-muted tabular-nums">
                          {formatTime(s.starts_at)}–{formatTime(s.ends_at)}
                          {s.professional_name ? ` · ${s.professional_name}` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums ${
                          full
                            ? "bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                            : almost
                              ? "bg-[var(--color-warning-bg)] text-[var(--color-warning)]"
                              : "bg-[var(--color-success-bg)] text-[var(--color-success)]"
                        }`}
                      >
                        {s.booked}/{s.capacity}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <GymPayChargeModal
        open={!!payCharge}
        onClose={() => setPayCharge(null)}
        charge={payCharge}
        planLabel={member?.plan_name}
        customerName={member?.customer_name ?? selectedName}
        onPaid={async () => {
          if (selectedId) await pickCustomer(selectedId, selectedName);
          loadSidePanels();
        }}
      />
    </div>
  );
}
