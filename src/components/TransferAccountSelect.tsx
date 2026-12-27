import { useEffect, useId, useState } from "react";
import { Select } from "./ui";
import { useAppConfig } from "../context/AppConfig";
import { getMethodMap, isTransferAccount, listTreasuryAccounts, type TreasuryAccount } from "../db/treasury";

export interface TransferAccounts {
  accounts: TreasuryAccount[];
  /** Cuenta que corresponde a una transferencia: la elegida o la de siempre. */
  resolve: (chosen: number | null | undefined) => number | null;
}

const NONE: TransferAccounts = { accounts: [], resolve: () => null };

/** Cuentas para elegir al cobrar por transferencia. Vacío si la opción está apagada. */
export function useTransferAccounts(): TransferAccounts {
  const { transferAccountChoice } = useAppConfig();
  const [loaded, setLoaded] = useState<TransferAccounts>(NONE);

  useEffect(() => {
    if (!transferAccountChoice) return;
    let cancelled = false;
    Promise.all([listTreasuryAccounts(), getMethodMap()])
      .then(([all, map]) => {
        if (cancelled) return;
        const accounts = all.filter(
          (a) => isTransferAccount(a) || (a.id === map.transferencia && a.kind !== "cajon"),
        );
        const fallback = accounts.find((a) => a.id === map.transferencia)?.id ?? null;
        setLoaded({
          accounts,
          resolve: (chosen) =>
            chosen != null && accounts.some((a) => a.id === chosen) ? chosen : fallback,
        });
      })
      .catch(() => {
        if (!cancelled) setLoaded(NONE);
      });
    return () => {
      cancelled = true;
    };
  }, [transferAccountChoice]);

  return transferAccountChoice ? loaded : NONE;
}

export default function TransferAccountSelect({
  options,
  value,
  onChange,
  label = "¿A qué cuenta transfirió?",
  className = "",
}: {
  options: TransferAccounts;
  value: number | null | undefined;
  onChange: (accountId: number) => void;
  label?: string;
  className?: string;
}) {
  const id = useId();
  if (options.accounts.length === 0) return null;
  return (
    <div className={`min-w-0 ${className}`}>
      <Select
        id={id}
        label={label}
        value={options.resolve(value) ?? ""}
        onChange={(e) => onChange(Number(e.target.value))}
        data-testid="transfer-account"
      >
        {options.resolve(value) == null ? (
          <option value="" disabled>
            Elegí la cuenta
          </option>
        ) : null}
        {options.accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
