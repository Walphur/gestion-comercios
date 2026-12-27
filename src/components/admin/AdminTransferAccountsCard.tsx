import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Landmark, Plus } from "lucide-react";
import { Button, Card, Input, Select, Switch } from "../ui";
import { useAppConfig } from "../../context/AppConfig";
import {
  getMethodMap,
  isTransferAccount,
  listTreasuryAccounts,
  saveMethodMap,
  saveTreasuryAccount,
  type MethodMap,
  type TreasuryAccount,
  type TreasuryAccountKind,
} from "../../db/treasury";
import { todayYmd } from "../../lib/format";
import { showUserError } from "../../lib/notice";

export default function AdminTransferAccountsCard({ onFlash }: { onFlash: (msg: string) => void }) {
  const { transferAccountChoice, setTransferAccountChoice } = useAppConfig();
  const [accounts, setAccounts] = useState<TreasuryAccount[]>([]);
  const [map, setMap] = useState<MethodMap | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<TreasuryAccountKind>("banco");

  async function reload() {
    const [all, m] = await Promise.all([listTreasuryAccounts(), getMethodMap()]);
    setAccounts(all.filter((a) => isTransferAccount(a) || (a.id === m.transferencia && a.kind !== "cajon")));
    setMap(m);
  }

  useEffect(() => {
    if (!transferAccountChoice) return;
    void reload().catch(showUserError);
  }, [transferAccountChoice]);

  async function toggle(on: boolean) {
    try {
      await setTransferAccountChoice(on);
      onFlash(on ? "Cuenta por transferencia activada" : "Cuenta por transferencia desactivada");
    } catch (e) {
      showUserError(e);
    }
  }

  async function addAccount() {
    if (!name.trim()) return;
    try {
      await saveTreasuryAccount({ name, kind, openingBalance: 0, openingYmd: todayYmd() });
      setName("");
      await reload();
      onFlash("Cuenta agregada");
    } catch (e) {
      showUserError(e);
    }
  }

  async function changeDefault(id: number) {
    if (!map) return;
    const next = { ...map, transferencia: id };
    try {
      await saveMethodMap(next);
      setMap(next);
      onFlash("Guardado");
    } catch (e) {
      showUserError(e);
    }
  }

  const defaultId = map && accounts.some((a) => a.id === map.transferencia) ? map.transferencia : null;

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
            <Landmark size={18} className="shrink-0 text-brand-600 dark:text-brand-300" />
            Elegir la cuenta en cada transferencia
          </h3>
          <p className="text-sm text-ink-muted">
            Al cobrar por transferencia, el cajero elige a cuál de tus cuentas entró la plata. En el cierre de caja
            y en los resúmenes ves cuánto entró en cada banco.
          </p>
        </div>
        <Switch label="Elegir la cuenta en cada transferencia" checked={transferAccountChoice} onChange={(on) => void toggle(on)} />
      </div>

      {transferAccountChoice && map ? (
        <div className="mt-4 min-w-0 space-y-4 border-t border-[var(--color-panel-border)] pt-4">
          {accounts.length > 0 ? (
            <Select
              label="Cuenta que aparece elegida"
              value={defaultId ?? ""}
              onChange={(e) => void changeDefault(Number(e.target.value))}
              hint="También es donde se cuentan las transferencias anteriores que no tienen cuenta elegida."
            >
              {defaultId == null ? (
                <option value="" disabled>
                  Elegí una cuenta
                </option>
              ) : null}
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          ) : null}

          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,10rem)_auto] sm:items-end">
            <Input
              label="Sumar otra cuenta"
              value={name}
              maxLength={60}
              placeholder="Ej. Banco Nación"
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void addAccount();
                }
              }}
            />
            <Select label="Tipo" value={kind} onChange={(e) => setKind(e.target.value as TreasuryAccountKind)}>
              <option value="banco">Banco</option>
              <option value="mercadopago">Mercado Pago</option>
              <option value="otra">Otra billetera</option>
            </Select>
            <Button variant="secondary" disabled={!name.trim()} onClick={() => addAccount()}>
              <Plus size={16} aria-hidden /> Agregar
            </Button>
          </div>

          <p className="text-xs text-ink-muted">
            {accounts.length > 0 ? `Cuentas para elegir: ${accounts.map((a) => a.name).join(", ")}. ` : ""}
            Para renombrarlas u ocultarlas, entrá a{" "}
            <Link
              to="/tesoreria?tab=cuentas"
              className="font-semibold text-brand-600 hover:underline dark:text-brand-300"
            >
              Tesorería
            </Link>
            .
          </p>
        </div>
      ) : null}
    </Card>
  );
}
