import { Eye, EyeOff, Lock, Wallet, CircleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { getDb } from "../../db/index";
import { getSetting, setSetting } from "../../db/settings";
import {
  DEFAULT_OVERDUE_MODE,
  OVERDUE_DAYS,
  OVERDUE_MODE_SETTING_KEY,
  parseOverdueMode,
  type OverdueMode,
} from "../../lib/overdueAccount";
import { Card, Input, Select } from "../ui";
import { useAppConfig } from "../../context/AppConfig";
import AdminPaymentSurchargesCard from "./AdminPaymentSurchargesCard";

interface Props {
  onFlash: (msg: string) => void;
}

export default function AdminCashPanel({ onFlash }: Props) {
  const cfg = useAppConfig();
  const [showPin, setShowPin] = useState(false);
  const [pinValue, setPinValue] = useState(cfg.adminPin);
  const [overdueMode, setOverdueMode] = useState<OverdueMode>(DEFAULT_OVERDUE_MODE);
  const [arqueos, setArqueos] = useState<
    { id: number; closed_at: string; declared_cash: number; cash_difference: number }[]
  >([]);

  useEffect(() => {
    setPinValue(cfg.adminPin);
  }, [cfg.adminPin]);

  useEffect(() => {
    void getSetting(OVERDUE_MODE_SETTING_KEY)
      .then((v) => setOverdueMode(parseOverdueMode(v)))
      .catch(() => setOverdueMode(DEFAULT_OVERDUE_MODE));
  }, []);

  useEffect(() => {
    void getDb().then(async (db) => {
      const rows = await db.select<
        { id: number; closed_at: string; declared_cash: number; cash_difference: number }[]
      >(
        `SELECT id, closed_at, declared_cash, cash_difference FROM cash_sessions
         WHERE status = 'closed' ORDER BY id DESC LIMIT 20`,
      );
      setArqueos(rows);
    });
  }, []);

  async function saveOverdueMode(next: OverdueMode) {
    setOverdueMode(next);
    await setSetting(OVERDUE_MODE_SETTING_KEY, next);
    onFlash("Regla de cuentas corrientes guardada");
  }

  return (
    <div className="space-y-6">
      <AdminPaymentSurchargesCard onFlash={onFlash} />

      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <CircleAlert size={18} className="text-brand-600" />
          Cuentas corrientes vencidas
        </h3>
        <p className="mb-4 text-sm text-ink-muted">
          Elegí cuándo marcar en rojo la deuda de un cliente en Clientes. El cambio aplica en PC y
          en WalQo Web.
        </p>
        <div className="max-w-xl">
          <Select
            label="Marcar en rojo cuando…"
            value={overdueMode}
            onChange={(e) => {
              const next = parseOverdueMode(e.target.value);
              void saveOverdueMode(next);
            }}
          >
            <option value="since_zero">
              No saldó (o dejó cerca de $0) en los últimos {OVERDUE_DAYS} días
            </option>
            <option value="since_payment">
              No hubo ningún cobro en los últimos {OVERDUE_DAYS} días
            </option>
          </Select>
          <p className="mt-2 text-xs text-ink-muted">
            {overdueMode === "since_payment"
              ? "Si cobra algo —aunque quede saldo—, la deuda deja de verse en rojo y pasa a verde hasta que pasen 30 días sin un nuevo cobro."
              : "La deuda se pone en rojo si llevan 30 días o más sin haber dejado la cuenta en 0 (o cerca de 0). Un cobro parcial no alcanza si sigue debiendo bastante."}
          </p>
        </div>
      </Card>

      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <Lock size={18} className="text-brand-600" />
          PIN de administrador
        </h3>
        <p className="mb-4 text-sm text-ink-muted">
          Mismo PIN del usuario Administrador. Protege la configuración y permite elevar permisos
          desde el mostrador.
        </p>
        <div className="max-w-xs">
          <Input
            label="PIN"
            type={showPin ? "text" : "password"}
            value={pinValue}
            autoComplete="off"
            onChange={(e) => setPinValue(e.target.value)}
            onBlur={() => {
              void cfg.setAdminPin(pinValue).then(() => onFlash("PIN guardado"));
            }}
            endAdornment={
              <button
                type="button"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-brand-50 hover:text-ink dark:hover:bg-brand-950/40"
                aria-label={showPin ? "Ocultar PIN" : "Mostrar PIN"}
                onClick={() => setShowPin((v) => !v)}
              >
                {showPin ? <Eye size={18} /> : <EyeOff size={18} />}
              </button>
            }
          />
        </div>
      </Card>

      <Card>
        <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
          <Wallet size={18} className="text-brand-600" />
          Historial de arqueos
        </h3>
        <p className="mb-4 text-sm text-ink-muted">Diferencias al cerrar turno con arqueo ciego.</p>
        {arqueos.length === 0 ? (
          <p className="text-sm text-ink-muted">Sin cierres registrados.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-ink-muted">
                <th className="py-2">Turno</th>
                <th className="py-2">Cierre</th>
                <th className="py-2 text-right">Contado</th>
                <th className="py-2 text-right">Dif.</th>
              </tr>
            </thead>
            <tbody>
              {arqueos.map((a) => (
                <tr key={a.id} className="border-t border-[var(--color-panel-border)]">
                  <td className="py-2">#{a.id}</td>
                  <td className="py-2 text-ink-muted">{a.closed_at ?? "—"}</td>
                  <td className="py-2 text-right whitespace-nowrap tabular-nums">
                    ${a.declared_cash.toFixed(2)}
                  </td>
                  <td
                    className={`py-2 text-right font-medium whitespace-nowrap tabular-nums ${
                      Math.abs(a.cash_difference) > 0.01 ? "text-semantic-danger" : "text-semantic-success"
                    }`}
                  >
                    ${a.cash_difference.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
