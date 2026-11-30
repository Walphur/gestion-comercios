import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Camera,
  DoorOpen,
  Dumbbell,
  IdCard,
  QrCode,
  Search,
  Settings,
  ShoppingCart,
  UserRound,
  Users,
} from "lucide-react";
import { Button, Input, SegmentToggle } from "./ui";
import GymDemoSeedButton from "./GymDemoSeedButton";
import GymMemberQr from "./GymMemberQr";
import GymPayChargeModal from "./GymPayChargeModal";
import GymQrCameraScanner from "./GymQrCameraScanner";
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

function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}

function pickExactDocumentHit(list: Hit[], raw: string): Hit | null {
  const d = digitsOnly(raw);
  if (!d) return null;
  const exact = list.filter((h) => digitsOnly(h.document ?? "") === d);
  if (exact.length === 1) return exact[0];
  if (list.length === 1 && digitsOnly(list[0].document ?? "") === d) return list[0];
  return null;
}

export default function GymFrontDesk() {
  const { currency } = useAppConfig();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const doorRef = useRef<HTMLInputElement | null>(null);
  const identifyingRef = useRef(false);

  const [doorMode, setDoorMode] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [doorQuery, setDoorQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedName, setSelectedName] = useState("");
  const [access, setAccess] = useState<GymAccessResult | null>(null);
  const [lastCheckInOk, setLastCheckInOk] = useState<boolean | null>(null);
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
    if (doorMode) {
      setCameraOpen(false);
      setTimeout(() => doorRef.current?.focus(), 50);
    } else {
      setTimeout(() => searchRef.current?.focus(), 50);
    }
  }, [doorMode]);

  const clearSearchField = useCallback(() => {
    setQuery("");
    setHits([]);
    setTimeout(() => searchRef.current?.focus(), 30);
  }, []);

  const doCheckInFor = useCallback(
    async (
      customerId: number,
      _evaluated: GymAccessResult,
      opts?: { deviceLabel?: string; silentClear?: boolean },
    ) => {
      setCheckInBusy(true);
      try {
        const { allowed: ok, result, access: after } = await recordGymCheckIn({
          customerId,
          deviceLabel: opts?.deviceLabel,
        });
        setAccess(after);
        setLastCheckInOk(ok);
        if (ok) {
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
        if (opts?.silentClear) clearSearchField();
        return ok;
      } catch (e) {
        showUserError(e);
        setLastCheckInOk(false);
        return false;
      } finally {
        setCheckInBusy(false);
      }
    },
    [clearSearchField, loadSidePanels],
  );

  const pickCustomer = useCallback(
    async (
      id: number,
      nameHint?: string,
      opts?: {
        autoCheckIn?: boolean;
        /** Puerta: anota también el intento en rojo (auditoría). */
        recordBlocked?: boolean;
        deviceLabel?: string;
        keepQuery?: boolean;
        fromScan?: boolean;
      },
    ) => {
      if (identifyingRef.current) return;
      identifyingRef.current = true;
      setSelectedId(id);
      setBusy(true);
      setError("");
      setShowQr(false);
      setLastCheckInOk(null);
      try {
        const result = await evaluateGymAccess(id);
        setAccess(result);
        setHits([]);
        const name = result.membership?.customer_name ?? nameHint ?? "";
        setSelectedName(name);
        if (!opts?.fromScan && opts?.keepQuery !== false) {
          setQuery(name);
        }
        if (opts?.autoCheckIn) {
          const allowed = result.light === "verde" || result.light === "amarillo";
          if (allowed || opts.recordBlocked) {
            await doCheckInFor(id, result, {
              deviceLabel: opts.deviceLabel,
              silentClear: opts.fromScan,
            });
          } else if (opts.fromScan) {
            clearSearchField();
            setLastCheckInOk(false);
          }
        }
      } catch {
        setError("No se pudo evaluar el acceso.");
        setAccess(null);
        setLastCheckInOk(false);
      } finally {
        setBusy(false);
        identifyingRef.current = false;
      }
    },
    [clearSearchField, doCheckInFor],
  );

  // Debounced search (staff mode). Short debounce for wqg: / exact id.
  useEffect(() => {
    if (doorMode) return;
    const q = query.trim();
    if (q.length < 1) {
      setHits([]);
      return;
    }
    const exactId = parseGymMemberQr(q);
    const isWqg = q.toLowerCase().startsWith("wqg:");
    if (exactId != null || q.length >= 2) {
      const delay = isWqg || (exactId != null && /^\d+$/.test(q) === false) ? 40 : exactId != null ? 80 : 200;
      const t = setTimeout(() => {
        searchGymCustomers(q)
          .then((list) => {
            setHits(list);
            // Auto-pick only for QR payload (wqg:), not bare DNI digits
            if (
              isWqg &&
              exactId != null &&
              list.length === 1 &&
              list[0].id === exactId &&
              selectedId !== exactId
            ) {
              void pickCustomer(list[0].id, list[0].name, {
                autoCheckIn: true,
                deviceLabel: "recepcion",
                fromScan: true,
              });
            }
          })
          .catch(() => setHits([]));
      }, delay);
      return () => clearTimeout(t);
    }
    setHits([]);
    return;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, selectedId, doorMode]);

  async function handleSearchEnter() {
    const q = query.trim();
    if (!q || identifyingRef.current) return;

    const exactId = parseGymMemberQr(q);
    let list = hits;
    if (exactId != null || list.length === 0) {
      try {
        list = await searchGymCustomers(q);
        setHits(list);
      } catch {
        setHits([]);
        return;
      }
    }

    let hit: Hit | null = null;
    if (exactId != null) {
      hit = list.find((h) => h.id === exactId) ?? (list.length === 1 ? list[0] : null);
    } else if (list.length === 1) {
      hit = list[0];
    } else {
      hit = pickExactDocumentHit(list, q);
    }

    if (!hit) {
      if (list.length === 0) setError("No se encontró al socio.");
      return;
    }

    await pickCustomer(hit.id, hit.name, {
      autoCheckIn: true,
      deviceLabel: "recepcion",
      fromScan: true,
    });
  }

  async function handleDoorEnter() {
    const q = doorQuery.trim();
    if (!q || identifyingRef.current) return;
    setError("");
    setBusy(true);
    setLastCheckInOk(null);
    try {
      const list = await searchGymCustomers(q);
      const byDoc = pickExactDocumentHit(list, q);
      const exactId = parseGymMemberQr(q);
      const hit =
        byDoc ??
        (exactId != null ? list.find((h) => h.id === exactId) : null) ??
        (list.length === 1 ? list[0] : null);

      if (!hit) {
        setAccess(null);
        setSelectedId(null);
        setSelectedName("");
        setLastCheckInOk(false);
        setError(
          list.length > 1
            ? "Hay más de un socio con ese dato. Pedile al personal que te busque."
            : "No encontramos ese DNI. Pedile ayuda en recepción.",
        );
        return;
      }

      setDoorQuery("");
      await pickCustomer(hit.id, hit.name, {
        autoCheckIn: true,
        recordBlocked: true,
        deviceLabel: "puerta",
        keepQuery: false,
        fromScan: false,
      });
      setTimeout(() => doorRef.current?.focus(), 80);
    } catch {
      setError("No se pudo consultar. Probá de nuevo.");
      setLastCheckInOk(false);
    } finally {
      setBusy(false);
    }
  }

  const onCameraDetect = useCallback(
    (raw: string) => {
      setCameraOpen(false);
      setQuery(raw.trim());
      void (async () => {
        const q = raw.trim();
        try {
          const list = await searchGymCustomers(q);
          const exactId = parseGymMemberQr(q);
          const hit =
            (exactId != null ? list.find((h) => h.id === exactId) : null) ??
            (list.length === 1 ? list[0] : null) ??
            pickExactDocumentHit(list, q);
          if (!hit) {
            setError("No se encontró al socio con ese código.");
            return;
          }
          await pickCustomer(hit.id, hit.name, {
            autoCheckIn: true,
            deviceLabel: "camara",
            fromScan: true,
          });
        } catch (e) {
          showUserError(e);
        }
      })();
    },
    [pickCustomer],
  );

  async function doCheckIn() {
    if (!selectedId || !access) return;
    await doCheckInFor(selectedId, access, { deviceLabel: "recepcion" });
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
              Creá{" "}
              <Link to="/planes-gym" className="font-semibold text-brand-700 hover:underline">
                planes
              </Link>{" "}
              (mensual o pack de clases).
            </li>
            <li>
              Cargá{" "}
              <Link to="/clientes" className="font-semibold text-brand-700 hover:underline">
                socios
              </Link>{" "}
              con DNI.
            </li>
            <li>
              Asigná una{" "}
              <Link to="/membresias" className="font-semibold text-brand-700 hover:underline">
                membresía
              </Link>{" "}
              y cobrá la cuota.
            </li>
            <li>
              En recepción: lectora USB / pistola QR al buscador, o «Modo puerta» con DNI en una
              tablet.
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
              {showGuide ? "Ocultar tip ingreso" : "Tip del ingreso"}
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
              El carnet QR (<code className="rounded bg-[var(--color-input-bg)] px-1">wqg:…</code>)
              lo leés con una pistola USB (escribe solo el código) o con «Cámara» en una tablet.
              El auto-servicio de hoy es «Modo puerta»: el socio pone su DNI y ve el semáforo. El
              check-in de puerta no descuenta créditos de pack (eso es al marcar asistencia a clase).
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="min-w-0 space-y-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            {doorMode ? "Modo puerta" : "Recepción"} · {todayYmd()}
          </p>
          <SegmentToggle
            value={!doorMode}
            onChange={(staffMode) => {
              setDoorMode(!staffMode);
              setError("");
              setAccess(null);
              setSelectedId(null);
              setSelectedName("");
              setLastCheckInOk(null);
              setHits([]);
              setQuery("");
              setDoorQuery("");
              setCameraOpen(false);
            }}
            onLabel="Recepción"
            offLabel="Modo puerta"
            onActiveLabel="Recepción"
            offActiveLabel="Modo puerta"
          />
        </div>

        {doorMode ? (
          <>
            <p className="text-sm text-ink-muted">
              Escribí tu DNI y tocá Entrar. Vas a ver si podés ingresar (plan, vencimiento y
              créditos si tenés pack).
            </p>
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-stretch">
              <label className="block min-w-0 flex-1">
                <span className="sr-only">DNI del socio</span>
                <Input
                  ref={doorRef}
                  value={doorQuery}
                  onChange={(e) => {
                    setDoorQuery(e.target.value);
                    setError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleDoorEnter();
                    }
                  }}
                  placeholder="Tu DNI"
                  className="w-full text-center font-display text-2xl tracking-wide sm:text-3xl"
                  inputMode="numeric"
                  autoComplete="off"
                  autoFocus
                />
              </label>
              <Button
                className="min-h-12 shrink-0 px-8 text-lg sm:self-stretch"
                onClick={() => handleDoorEnter()}
                disabled={busy || checkInBusy || !doorQuery.trim()}
              >
                <DoorOpen size={20} aria-hidden />
                Entrar
              </Button>
            </div>
            {error ? (
              <p className="text-center text-base font-medium text-[var(--color-danger)]" role="alert">
                {error}
              </p>
            ) : null}
            {busy ? (
              <p className="text-center text-sm text-ink-muted">Consultando…</p>
            ) : access && style ? (
              <div
                className={`min-w-0 rounded-2xl border px-4 py-8 text-center shadow-[var(--shadow-sm)] sm:px-8 sm:py-10 ${style.bg} ${style.border}`}
              >
                <div
                  className={`mx-auto mb-4 h-24 w-24 rounded-full ${style.dot} ring-4 ring-white/40 dark:ring-black/20`}
                  aria-hidden
                />
                <p className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  {(member?.customer_name ?? selectedName) || "Socio"}
                </p>
                <p className="mt-2 font-display text-xl font-semibold uppercase tracking-wide text-ink sm:text-2xl">
                  {lastCheckInOk === false && light === "rojo"
                    ? "No entra"
                    : lastCheckInOk
                      ? light === "amarillo"
                        ? "Listo · entrá con aviso"
                        : "Listo · podés entrar"
                      : style.label}
                </p>
                <p className="mt-2 text-base text-ink-muted">{access.reason}</p>
                {member ? (
                  <div className="mx-auto mt-6 grid max-w-lg min-w-0 gap-3 sm:grid-cols-3">
                    <div className="min-w-0 rounded-xl bg-[var(--color-panel)]/70 px-3 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                        Plan
                      </p>
                      <p className="truncate font-display text-lg font-semibold text-ink">
                        {member.plan_name}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-[var(--color-panel)]/70 px-3 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                        Vence
                      </p>
                      <p className="font-display text-xl font-semibold tabular-nums text-ink">
                        {member.ends_on ?? "Sin fecha"}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-[var(--color-panel)]/70 px-3 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                        Créditos
                      </p>
                      <p className="font-display text-xl font-semibold tabular-nums text-ink">
                        {member.credits_remaining != null
                          ? member.credits_remaining
                          : "Ilimitado"}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--color-panel-border)] bg-[var(--color-panel)] px-4 py-12 text-center">
                <DoorOpen size={32} className="mx-auto text-ink-muted" aria-hidden />
                <p className="mt-3 font-display text-xl text-ink">Ingresá tu DNI para entrar</p>
                <p className="mt-1 text-sm text-ink-muted">
                  No hace falta iniciar sesión. Si no te reconoce, pedile ayuda en recepción.
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-ink-muted">
              Conectá una pistola / lector USB de QR: apunta al carnet y escribe solo en este
              buscador (termina con Enter). También podés buscar por nombre o DNI, o abrir la
              cámara en una tablet.
            </p>
            <div className="flex min-w-0 flex-wrap gap-2">
              <label className="relative block min-w-0 flex-1 basis-56">
                <span className="sr-only">Buscar socio</span>
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-ink-muted"
                  aria-hidden
                />
                <Input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setAccess(null);
                    setSelectedId(null);
                    setSelectedName("");
                    setShowQr(false);
                    setLastCheckInOk(null);
                    setError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleSearchEnter();
                    }
                  }}
                  placeholder="Lector USB, nombre o DNI"
                  className="w-full pl-10 text-base"
                  autoComplete="off"
                  autoFocus
                />
              </label>
              <Button
                variant={cameraOpen ? "secondary" : "ghost"}
                onClick={() => setCameraOpen((v) => !v)}
                aria-pressed={cameraOpen}
                aria-label={cameraOpen ? "Cerrar cámara" : "Abrir cámara para leer QR"}
              >
                <Camera size={18} aria-hidden />
                Cámara
              </Button>
            </div>

            {cameraOpen ? (
              <GymQrCameraScanner
                onDetect={onCameraDetect}
                onClose={() => setCameraOpen(false)}
              />
            ) : null}

            {hits.length > 0 && !access ? (
              <ul className="overflow-hidden rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] shadow-[var(--shadow-sm)]">
                {hits.map((h) => (
                  <li key={h.id} className="border-b border-[var(--color-panel-border)] last:border-0">
                    <button
                      type="button"
                      className="flex w-full min-w-0 items-center gap-3 px-4 py-3 text-left hover:bg-[var(--color-input-bg)]"
                      onClick={() =>
                        void pickCustomer(h.id, h.name, {
                          autoCheckIn: false,
                          deviceLabel: "recepcion",
                        })
                      }
                    >
                      <UserRound size={18} className="shrink-0 text-ink-muted" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{h.name}</span>
                        <span className="block truncate text-sm text-ink-muted">
                          {[h.document, h.phone].filter(Boolean).join(" · ") ||
                            "Sin DNI ni teléfono"}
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
                      Imprimí o mostrá este código en recepción. La pistola USB lo escribe en el
                      buscador.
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
                <p className="font-display text-lg text-ink">
                  Escaneá o buscá un socio para el check-in
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Lector USB / pistola, nombre, DNI o cámara. Con Enter se registra el ingreso si
                  el semáforo es verde o amarillo. Los créditos de pack solo se muestran acá; se
                  descuentan al marcar asistencia a clase.
                </p>
              </div>
            )}
          </>
        )}
      </section>

      {!doorMode ? (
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
      ) : null}

      <GymPayChargeModal
        open={!!payCharge}
        onClose={() => setPayCharge(null)}
        charge={payCharge}
        planLabel={member?.plan_name}
        customerName={member?.customer_name ?? selectedName}
        onPaid={async () => {
          if (selectedId) {
            await pickCustomer(selectedId, selectedName, { autoCheckIn: false });
          }
          loadSidePanels();
        }}
      />
    </div>
  );
}
