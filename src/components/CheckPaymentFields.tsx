import { Plus, Trash2 } from "lucide-react";
import { Button, Input } from "./ui";
import { checkDueLabel, todayLocalYmd } from "../lib/checks";
import { formatMoney } from "../lib/format";

export interface CheckDraft {
  amount: string;
  number: string;
  bank: string;
  issueDate: string;
  dueDate: string;
  issuerName: string;
  issuerCuit: string;
}

export function emptyCheckDraft(amount: number): CheckDraft {
  const today = todayLocalYmd();
  return {
    amount: amount > 0 ? String(amount) : "",
    number: "",
    bank: "",
    issueDate: today,
    dueDate: today,
    issuerName: "",
    issuerCuit: "",
  };
}

export default function CheckPaymentFields({
  checks,
  expected,
  currency,
  onChange,
}: {
  checks: CheckDraft[];
  expected: number;
  currency: string;
  onChange: (next: CheckDraft[]) => void;
}) {
  const sum = checks.reduce((a, c) => a + (Number(c.amount.replace(",", ".")) || 0), 0);

  function patch(index: number, partial: Partial<CheckDraft>) {
    onChange(checks.map((c, i) => (i === index ? { ...c, ...partial } : c)));
  }

  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] p-3">
      <div>
        <p className="text-sm font-semibold text-ink">Datos del cheque</p>
        <p className="mt-0.5 text-xs text-ink-muted">
          La venta queda cobrada. El cheque queda en cartera hasta que lo deposites. Si es diferido, la fecha de pago es el día desde el que se puede cobrar.
        </p>
      </div>
      {checks.map((check, index) => (
        <div key={index} className="space-y-2 rounded-xl border border-[var(--color-panel-border)] p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink-muted">Cheque {index + 1}</p>
            {checks.length > 1 ? (
              <button
                type="button"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-black/5 hover:text-ink dark:hover:bg-white/10"
                aria-label={`Quitar cheque ${index + 1}`}
                onClick={() => onChange(checks.filter((_, i) => i !== index))}
              >
                <Trash2 size={16} />
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input id={`check-${index}-amount`} label="Importe" inputMode="decimal" value={check.amount} onChange={(e) => patch(index, { amount: e.target.value })} />
            <Input id={`check-${index}-number`} label="Número" value={check.number} onChange={(e) => patch(index, { number: e.target.value })} />
            <Input id={`check-${index}-bank`} label="Banco" value={check.bank} onChange={(e) => patch(index, { bank: e.target.value })} />
            <Input
              id={`check-${index}-issue`}
              label="Fecha en que se hizo"
              type="date"
              value={check.issueDate}
              onChange={(e) => patch(index, { issueDate: e.target.value })}
            />
            <Input
              id={`check-${index}-due`}
              label="Fecha de pago"
              type="date"
              value={check.dueDate}
              onChange={(e) => patch(index, { dueDate: e.target.value })}
              hint={check.dueDate ? checkDueLabel(check.issueDate || null, check.dueDate) : undefined}
            />
            <Input
              id={`check-${index}-issuer`}
              label="Librador (opcional)"
              value={check.issuerName}
              onChange={(e) => patch(index, { issuerName: e.target.value })}
            />
            <Input
              id={`check-${index}-cuit`}
              label="CUIT del librador (opcional)"
              inputMode="numeric"
              value={check.issuerCuit}
              onChange={(e) => patch(index, { issuerCuit: e.target.value })}
            />
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`text-xs ${Math.abs(sum - expected) > 0.02 ? "text-[var(--color-danger)]" : "text-ink-muted"}`}>
          Cheques {formatMoney(sum, currency)} · a cobrar con cheque {formatMoney(expected, currency)}
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onChange([...checks, emptyCheckDraft(Math.max(0, expected - sum))])}
        >
          <Plus size={16} />
          Otro cheque
        </Button>
      </div>
    </div>
  );
}
