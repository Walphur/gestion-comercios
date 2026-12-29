import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  Cloud,
  CloudDownload,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Lock,
  ShieldCheck,
  UserRoundCog,
  type LucideIcon,
} from "lucide-react";
import { Button, Card, IconButton, Input, Modal, SelectableCard } from "../components/ui";
import AppVersionLabel from "../components/AppVersionLabel";
import WalTechCredit from "../components/WalTechCredit";
import { useAuth } from "../context/AuthContext";
import { useLicense } from "../context/LicenseContext";
import { useWelcome } from "../context/WelcomeContext";
import { useAppConfig } from "../context/AppConfig";
import { listStaffUsers, type StaffUser } from "../db/users";
import { planLabel, recoverAdminPin, getMachineId } from "../lib/license";
import { checkAndInstallUpdate, peekAvailableUpdate } from "../lib/updater";
import { openExternalUrl } from "../lib/openExternal";
import { APP_NAME } from "../config/product";
import walqoLogo from "../assets/branding/walqo-logo.png";
import { openSupportWhatsApp } from "../lib/supportContact";

const RELEASES_URL = "https://github.com/Walphur/gestion-comercios/releases/latest";

const ROLE_LABEL: Record<string, string> = {
  admin: "Administrador",
  manager: "Encargado",
  plus: "Cajero Plus",
  cashier: "Cajero",
};

const ROLE_ICON: Record<string, LucideIcon> = {
  admin: ShieldCheck,
  manager: UserRoundCog,
  plus: UserRoundCog,
  cashier: Banknote,
};

const DEFAULT_PINS_KEY = "walqo-seen-default-pins";
const LAST_LOGIN_USER_KEY = "walqo-last-login-user";

function sortForLogin(a: StaffUser, b: StaffUser): number {
  const order = { admin: 0, manager: 1, plus: 2, cashier: 3 };
  const ra = order[a.role as keyof typeof order] ?? 4;
  const rb = order[b.role as keyof typeof order] ?? 4;
  if (ra !== rb) return ra - rb;
  return a.display_name.localeCompare(b.display_name, "es");
}

function licenseFooterLabel(active: boolean, plan: string | undefined, isTrial?: boolean): string {
  if (active && isTrial) return "Prueba gratuita activa";
  if (active) return "Licencia activada";
  if (plan && plan !== "none") return planLabel(plan);
  return "Sin licencia";
}

export default function Login() {
  const { login, user } = useAuth();
  const { status: licenseStatus } = useLicense();
  const { openWelcome } = useWelcome();
  const { businessName } = useAppConfig();
  const navigate = useNavigate();
  const pinRef = useRef<HTMLInputElement>(null);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [manualUser, setManualUser] = useState(false);
  const [showDefaultPins, setShowDefaultPins] = useState(() => {
    try {
      return localStorage.getItem(DEFAULT_PINS_KEY) !== "1";
    } catch {
      return true;
    }
  });
  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoverKey, setRecoverKey] = useState("");
  const [recoverPin, setRecoverPin] = useState("");
  const [recoverPin2, setRecoverPin2] = useState("");
  const [recoverBusy, setRecoverBusy] = useState(false);
  const [recoverError, setRecoverError] = useState("");
  const [recoverOk, setRecoverOk] = useState("");
  const [machineId, setMachineId] = useState("");
  const [updateStatus, setUpdateStatus] = useState("");
  const [updateBusy, setUpdateBusy] = useState(false);
  const [pendingUpdateVersion, setPendingUpdateVersion] = useState<string | null>(null);

  useEffect(() => {
    if (!recoverOpen) return;
    void getMachineId()
      .then(setMachineId)
      .catch(() => setMachineId(""));
  }, [recoverOpen]);

  // En login: avisar si hay update (sin forzar descarga al toque, para no pisar el ingreso).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const peek = await peekAvailableUpdate();
        if (cancelled || !peek) return;
        setPendingUpdateVersion(peek.version);
        setUpdateStatus(
          `Hay una versión nueva (v${peek.version}). Podés actualizar acá sin entrar al sistema.`,
        );
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleManualUpdate() {
    setUpdateBusy(true);
    setUpdateStatus("Buscando actualización…");
    try {
      const r = await checkAndInstallUpdate(true);
      if (r.available) {
        setPendingUpdateVersion(r.latestVersion ?? pendingUpdateVersion);
        setUpdateStatus(r.message || "Actualizando…");
      } else {
        setUpdateStatus(r.message || "Ya tenés la última versión.");
        setUpdateBusy(false);
      }
    } catch (e) {
      setUpdateStatus(e instanceof Error ? e.message : String(e));
      setUpdateBusy(false);
    }
  }

  async function handleRecover(e: React.FormEvent) {
    e.preventDefault();
    setRecoverError("");
    setRecoverOk("");
    if (recoverPin.trim() !== recoverPin2.trim()) {
      setRecoverError("Los PIN nuevos no coinciden.");
      return;
    }
    setRecoverBusy(true);
    try {
      await recoverAdminPin(recoverKey, recoverPin);
      setRecoverOk("Listo. Entrá como Administrador con el PIN nuevo.");
      setUsername("admin");
      setPin(recoverPin.trim());
      setRecoverKey("");
      setRecoverPin("");
      setRecoverPin2("");
    } catch (err) {
      setRecoverError(err instanceof Error ? err.message : String(err));
    } finally {
      setRecoverBusy(false);
    }
  }

  useEffect(() => {
    listStaffUsers()
      .then((rows) => {
        const active = rows.filter((u) => u.active && !u.is_cadete).sort(sortForLogin);
        setStaff(active);
        let saved = "";
        try {
          saved = localStorage.getItem(LAST_LOGIN_USER_KEY)?.trim().toLowerCase() ?? "";
        } catch {
          /* ignore */
        }
        const fromSaved = saved ? active.find((u) => u.username === saved) : undefined;
        const pick =
          fromSaved ??
          active.find((u) => u.role === "admin") ??
          active.find((u) => u.username === "cajero") ??
          active[0];
        // No pisar si el usuario ya eligió a alguien mientras cargaba la lista.
        setUsername((prev) => (prev.trim() ? prev : pick?.username ?? ""));
      })
      .catch((err) => {
        console.error(err);
        const msg = err instanceof Error ? err.message : String(err ?? "");
        setError(msg.trim() || "No se pudieron cargar los empleados. Probá reiniciar WalQo.");
      })
      .finally(() => setLoadingStaff(false));
  }, []);

  if (user) {
    navigate("/", { replace: true });
    return null;
  }

  function dismissDefaultPins() {
    setShowDefaultPins(false);
    try {
      localStorage.setItem(DEFAULT_PINS_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  function pickUser(u: StaffUser) {
    setUsername(u.username);
    setPin("");
    setError("");
    setManualUser(false);
    requestAnimationFrame(() => pinRef.current?.focus());
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim()) {
      setError("Elegí un empleado.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await login(username.trim().toLowerCase(), pin.trim());
      try {
        localStorage.setItem(LAST_LOGIN_USER_KEY, username.trim().toLowerCase());
      } catch {
        /* ignore */
      }
      dismissDefaultPins();
      navigate("/", { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/incorrecto|incorrect/i.test(msg)) {
        setError("PIN incorrecto. Revisá que esté seleccionado el empleado correcto (Admin / Cajero).");
      } else {
        setError(msg || "No se pudo ingresar. Probá de nuevo.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const selected = staff.find((u) => u.username === username);
  const displayTitle = businessName?.trim() || "Mi Comercio";

  return (
    <div className="walqo-brand-lock walqo-pin-shell app-shell-bg flex h-full items-start justify-center overflow-y-auto p-4 md:p-8">
      <Card variant="form" className="wt-animate-in relative z-[1] my-auto w-full max-w-md md:max-w-xl !bg-white !text-slate-900 shadow-lg">
        <button
          type="button"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
          onClick={openWelcome}
        >
          <ArrowLeft size={18} />
          Volver al inicio
        </button>

        <header className="mb-6 text-center">
          <div className="brand-mark brand-mark--logo">
            <img src={walqoLogo} alt={APP_NAME} />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">{displayTitle}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {APP_NAME} · Ingresá tu PIN
          </p>
        </header>

        {showDefaultPins && (
          <div className="mb-5 rounded-xl border border-sky-300/60 bg-sky-50 px-3.5 py-3 text-left text-sm text-sky-950">
            <p className="font-semibold">Primera vez</p>
            <p className="mt-1 text-xs leading-relaxed opacity-95">
              PIN por defecto: <strong>Cajero 0000</strong> · <strong>Admin 1234</strong>.
              Cambialos después en Configuración → Usuarios.
            </p>
            <button
              type="button"
              className="mt-2 text-xs font-semibold underline opacity-90 hover:opacity-100"
              onClick={dismissDefaultPins}
            >
              Entendido
            </button>
          </div>
        )}

        {(pendingUpdateVersion || updateStatus) && (
          <div className="mb-5 rounded-xl border border-[var(--color-success)]/50 bg-[var(--color-success-bg)] px-3.5 py-3 text-left text-sm text-[var(--color-success)]">
            <p className="flex items-center gap-2 font-semibold">
              <CloudDownload size={16} className="shrink-0" />
              Actualización
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              {updateStatus ||
                (pendingUpdateVersion
                  ? `Hay v${pendingUpdateVersion} disponible.`
                  : "")}
            </p>
            {!updateBusy ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded-lg bg-[var(--color-success)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  onClick={() => void handleManualUpdate()}
                >
                  Actualizar ahora
                </button>
                <button
                  type="button"
                  className="text-xs font-semibold underline opacity-90 hover:opacity-100"
                  onClick={() => void openExternalUrl(RELEASES_URL)}
                >
                  Descargar instalador
                </button>
              </div>
            ) : (
              <p className="mt-2 text-xs font-medium opacity-90">No cierres la ventana…</p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <section>
            <p className="field-label">¿Quién entra?</p>
            {loadingStaff ? (
              <p className="text-sm text-slate-500">Cargando empleados…</p>
            ) : staff.length === 0 ? (
              <p className="text-sm text-amber-700">
                No hay empleados activos. Creálos en Configuración → Usuarios.
              </p>
            ) : (
              <div className="grid gap-2">
                {staff.map((u) => {
                  const Icon = ROLE_ICON[u.role] ?? Banknote;
                  return (
                    <SelectableCard
                      key={u.id}
                      selected={username === u.username}
                      onClick={() => pickUser(u)}
                      icon={Icon}
                      title={u.display_name}
                      subtitle={ROLE_LABEL[u.role] ?? u.role}
                    />
                  );
                })}
              </div>
            )}
          </section>

          <hr className="form-section-divider" />

          {manualUser ? (
            <Input
              label="Usuario (manual)"
              id="login-manual-user"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError("");
              }}
              placeholder="Ej: cajero, admin"
              autoComplete="username"
            />
          ) : (
            selected && (
              <p className="text-sm text-slate-500">
                Ingresando como <strong className="font-semibold text-slate-900">{selected.display_name}</strong>
              </p>
            )
          )}

          <Input
            ref={pinRef}
            id="login-pin"
            label="PIN"
            type={showPin ? "text" : "password"}
            inputMode="numeric"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setError("");
            }}
            placeholder="••••"
            autoComplete="current-password"
            autoFocus={!loadingStaff && staff.length > 0}
            error={error || undefined}
            className="text-base tracking-[0.2em]"
            startAdornment={<Lock size={17} strokeWidth={2} aria-hidden />}
            endAdornment={
              <IconButton
                label={showPin ? "Ocultar PIN" : "Mostrar PIN"}
                onClick={() => setShowPin((v) => !v)}
              >
                {showPin ? <Eye size={18} /> : <EyeOff size={18} />}
              </IconButton>
            }
          />

          <Button
            type="submit"
            className="w-full py-3"
            loading={submitting}
            disabled={submitting || loadingStaff || !username.trim()}
          >
            {submitting ? "Ingresando…" : "Entrar"}
          </Button>

          <button
            type="button"
            className="w-full text-center text-sm font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
            onClick={() => {
              setRecoverOpen(true);
              setRecoverError("");
              setRecoverOk("");
            }}
          >
            ¿Olvidaste el PIN?
          </button>

          {!manualUser && staff.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => setManualUser(true)}
            >
              Ingresar con otro usuario (escribir manualmente)
            </Button>
          )}

          {import.meta.env.MODE === "web" && (
            <button
              type="button"
              className="w-full text-center text-sm font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
              onClick={() => void import("../web/api").then(({ setWebToken }) => setWebToken(null))}
            >
              Salir de la cuenta de {APP_NAME}
            </button>
          )}
        </form>

        <Modal
          open={recoverOpen}
          title="Recuperar acceso"
          onClose={() => !recoverBusy && setRecoverOpen(false)}
        >
          <form onSubmit={(e) => void handleRecover(e)} className="space-y-4">
            <p className="text-sm text-ink-muted">
              Si olvidaste el PIN del administrador y del cajero, podés poner uno nuevo con la{" "}
              <strong className="text-ink">clave de licencia</strong> de este local
              {licenseStatus?.key_mask ? (
                <>
                  {" "}
                  (empieza por <code className="text-xs">{licenseStatus.key_mask}</code>)
                </>
              ) : null}
              .
            </p>
            <Input
              label="Clave de licencia"
              value={recoverKey}
              onChange={(e) => setRecoverKey(e.target.value)}
              placeholder="GC-XXXX-XXXX-XXXX"
              autoComplete="off"
            />
            <Input
              label="PIN nuevo (admin)"
              type="password"
              inputMode="numeric"
              value={recoverPin}
              onChange={(e) => setRecoverPin(e.target.value)}
              placeholder="••••"
            />
            <Input
              label="Repetir PIN nuevo"
              type="password"
              inputMode="numeric"
              value={recoverPin2}
              onChange={(e) => setRecoverPin2(e.target.value)}
              placeholder="••••"
            />
            {recoverError ? (
              <p className="text-sm text-semantic-danger">{recoverError}</p>
            ) : null}
            {recoverOk ? (
              <p className="text-sm text-semantic-success">{recoverOk}</p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={recoverBusy} loading={recoverBusy}>
                Restablecer PIN admin
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={recoverBusy}
                onClick={() => setRecoverOpen(false)}
              >
                Cerrar
              </Button>
            </div>
            <p className="text-xs text-ink-muted">
              ¿No tenés la clave?{" "}
              <button
                type="button"
                className="font-semibold text-brand-700 underline dark:text-brand-300"
                onClick={() => void openSupportWhatsApp("recuperar PIN (olvidé admin y cajero)")}
              >
                Escribinos por WhatsApp
              </button>
              {machineId ? (
                <>
                  {" "}
                  · Código de equipo: <code className="break-all text-[10px]">{machineId}</code>
                </>
              ) : null}
            </p>
          </form>
        </Modal>

        <footer className="mt-6 space-y-3 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <KeyRound size={11} strokeWidth={2} className="text-brand-600" />
              {licenseFooterLabel(
                licenseStatus?.active ?? false,
                licenseStatus?.plan,
                licenseStatus?.is_trial,
              )}
            </span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              {import.meta.env.MODE === "web" ? (
                <>
                  <Cloud size={11} strokeWidth={2} className="text-brand-600" />
                  En la nube
                </>
              ) : (
                <>
                  <HardDrive size={11} strokeWidth={2} className="text-brand-600" />
                  Sistema local
                </>
              )}
            </span>
          </div>
          {import.meta.env.MODE === "web" ? (
            <p className="mx-auto max-w-sm text-center text-[11px] leading-snug text-slate-500">
              Estás en WalQo Web: los datos viven en internet y necesitan conexión. No se mezclan con los
              de la app de Escritorio. Elegí una modalidad para el día a día del local.
            </p>
          ) : (
            <p className="mx-auto max-w-sm text-center text-[11px] leading-snug text-slate-500">
              Estás en WalQo Escritorio: los datos de este local quedan en esta PC y podés vender sin
              internet. No se mezclan solos con WalQo Web.
            </p>
          )}
          <div className="flex flex-col items-center gap-1">
            <WalTechCredit variant="light" />
            <AppVersionLabel variant="light" />
          </div>
        </footer>
      </Card>
    </div>
  );
}
