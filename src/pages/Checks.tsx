import { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollText } from "lucide-react";
import { Badge, Button, EmptyState, PageContent, PageHeader, Select } from "../components/ui";
import { useAppConfig } from "../context/AppConfig";
import {
  listReceivedChecks,
  setCheckStatus,
  type ReceivedCheck,
} from "../db/receivedChecks";
import { CHECK_STATUS_LABEL, checkDueLabel, checkNeedsAttention, type CheckStatus } from "../lib/checks";
import { formatMoney } from "../lib/format";
import { showUserError, showUserSuccess } from "../lib/notice";

const FILTERS: { id: string; label: string }[] = [
  { id: "pendientes", label: "Para cobrar" },
  { id: "todos", label: "Todos" },
  { id: "cobrado", label: "Cobrados" },
  { id: "rechazado", label: "Rechazados" },
];

export default function Checks() {
  const { currency } = useAppConfig();
  const [rows, setRows] = useState<ReceivedCheck[]>([]);
  const [filter, setFilter] = useState("pendientes");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    setLoading(true);
    listReceivedChecks()
      .then(setRows)
      .catch((e) => showUserError(e, "No se pudieron cargar los cheques"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const visible = useMemo(() => {
    if (filter === "todos") return rows.filter((r) => r.status !== "anulado");
    if (filter === "pendientes") return rows.filter((r) => r.status === "en_cartera" || r.status === "depositado");
    return rows.filter((r) => r.status === filter);
  }, [rows, filter]);

  async function change(row: ReceivedCheck, status: CheckStatus) {
    try {
      await setCheckStatus(row.id, status);
      showUserSuccess(
        status === "rechazado"
          ? row.customer_id
            ? "Cheque rechazado. El importe volvió a la cuenta del cliente."
            : "Cheque rechazado. La venta sigue cobrada: si no hay cliente, cobralo de otra forma o anulá la venta."
          : `Cheque marcado como ${CHECK_STATUS_LABEL[status].toLowerCase()}.`,
      );
      reload();
    } catch (e) {
      showUserError(e, "No se pudo actualizar el cheque");
    }
  }

  return (
    <div>
      <PageHeader
        title="Cheques"
        subtitle="Los cheques que recibiste. La venta ya quedó cobrada: el papel no entra al cajón. Un cheque al día se puede depositar desde la fecha de pago, y un diferido recién ese día. Hay 30 días para presentarlo."
      />
    <PageContent>
      <div className="mb-4 max-w-xs">
        <Select label="Ver" value={filter} onChange={(e) => setFilter(e.target.value)}>
          {FILTERS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </Select>
      </div>
      {loading ? (
        <p className="text-sm text-ink-muted">Cargando cheques…</p>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No hay cheques en esta vista"
          description="Cuando cobres una venta con cheque, el papel queda acá con su fecha de pago."
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((row) => {
            const alert = checkNeedsAttention(row.status, row.due_date);
            return (
              <li
                key={row.id}
                className={`rounded-2xl border bg-[var(--color-panel)] p-4 ${
                  alert ? "border-[var(--color-warning)]/50" : "border-[var(--color-panel-border)]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {row.bank} · Nº {row.number}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {checkDueLabel(row.issue_date, row.due_date)} · pago {row.due_date.split("-").reverse().join("/")}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {row.customer_name || row.issuer_name || "Sin cliente"}
                      {row.sale_doc ? ` · venta ${row.sale_doc}` : ""}
                      {row.issuer_cuit ? ` · CUIT ${row.issuer_cuit}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg tabular-nums text-ink">{formatMoney(row.amount, currency)}</p>
                    <Badge>{CHECK_STATUS_LABEL[row.status]}</Badge>
                  </div>
                </div>
                {row.status === "en_cartera" || row.status === "depositado" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {row.status === "en_cartera" ? (
                      <>
                        <Button className="min-h-11" variant="secondary" onClick={() => change(row, "depositado")}>
                          Lo deposité
                        </Button>
                        <Button className="min-h-11" variant="secondary" onClick={() => change(row, "entregado")}>
                          Lo entregué
                        </Button>
                      </>
                    ) : null}
                    <Button className="min-h-11" onClick={() => change(row, "cobrado")}>
                      Ya se cobró
                    </Button>
                    <Button className="min-h-11" variant="danger" onClick={() => change(row, "rechazado")}>
                      Rebotó
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </PageContent>
    </div>
  );
}
