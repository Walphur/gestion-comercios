import { useCallback, useEffect, useMemo, useState } from "react";
import { Printer, Warehouse } from "lucide-react";
import {
  Button,
  EmptyState,
  Input,
  Modal,
  NumericField,
  PageContent,
  PageHeader,
} from "../components/ui";
import { useAppConfig } from "../context/AppConfig";
import { useAuth } from "../context/AuthContext";
import { dispatchAcopioItem, listPendingAcopio, type PendingAcopioRow } from "../db/acopio";
import { formatDateShort, formatMoney, formatQty } from "../lib/format";
import { showUserError, showUserSuccess } from "../lib/notice";
import { escapeHtml, printHtml } from "../lib/printHtml";

export default function Acopio() {
  const { currency, businessName } = useAppConfig();
  const { user } = useAuth();
  const [rows, setRows] = useState<PendingAcopioRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [pick, setPick] = useState<PendingAcopioRow | null>(null);
  const [qty, setQty] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    listPendingAcopio()
      .then(setRows)
      .catch((e) => showUserError(e, "No se pudo cargar el acopio"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.customer_name, r.name, r.doc_number].some((v) => (v ?? "").toLowerCase().includes(q)),
    );
  }, [rows, query]);

  const pendingValue = visible.reduce(
    (sum, r) => sum + (r.qty > 0 ? (r.pending_qty / r.qty) * r.line_total : 0),
    0,
  );

  function openDispatch(row: PendingAcopioRow) {
    setPick(row);
    setQty(row.pending_qty);
  }

  async function confirmDispatch() {
    if (!pick) return;
    try {
      await dispatchAcopioItem(pick.sale_item_id, qty, user?.id ?? null);
      showUserSuccess(
        qty + 1e-9 >= pick.pending_qty
          ? "Se despachó todo lo que quedaba de esa línea."
          : "Quedó anotado lo que se llevó. El resto sigue en acopio.",
      );
      setPick(null);
      reload();
    } catch (e) {
      showUserError(e, "No se pudo despachar");
    }
  }

  function printSheet() {
    const body = visible
      .map((r) => {
        const value = r.qty > 0 ? (r.pending_qty / r.qty) * r.line_total : 0;
        return `<tr>
          <td>${escapeHtml(r.customer_name || "Sin cliente")}</td>
          <td>${escapeHtml(r.name)}</td>
          <td class="num">${escapeHtml(formatQty(r.pending_qty))}</td>
          <td>${escapeHtml(r.doc_number || "—")}</td>
          <td>${escapeHtml(formatDateShort(r.sale_at))}</td>
          <td class="num">${escapeHtml(formatMoney(value, currency))}</td>
        </tr>`;
      })
      .join("");
    printHtml(
      "Acopio",
      `<h1>Mercadería en acopio</h1>
       <p>${escapeHtml(businessName)} · lo vendido que todavía está en el local</p>
       <table>
         <thead><tr><th>Cliente</th><th>Producto</th><th class="num">Queda</th><th>Venta</th><th>Fecha</th><th class="num">Importe</th></tr></thead>
         <tbody>${body || `<tr><td colspan="6">No hay mercadería en acopio.</td></tr>`}</tbody>
       </table>
       <p>Total: ${escapeHtml(formatMoney(pendingValue, currency))}</p>`,
    );
  }

  return (
    <div>
      <PageHeader
        title="Acopio"
        subtitle="Lo que el cliente ya compró y todavía no se llevó. El stock baja cuando lo despachás."
        actions={
          <Button variant="secondary" className="min-h-11" onClick={printSheet}>
            <Printer size={16} />
            Imprimir planilla
          </Button>
        }
      />
      <PageContent>
        <div className="mb-4 max-w-md">
          <Input
            label="Buscar"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cliente, producto o venta"
          />
        </div>
        {loading ? (
          <p className="text-sm text-ink-muted">Cargando acopio…</p>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Warehouse}
            title="No hay mercadería en acopio"
            description="Cuando en el cobro marques que algo queda en el local, aparece acá hasta que el cliente se lo lleve."
          />
        ) : (
          <ul className="space-y-3">
            {visible.map((row) => {
              const value = row.qty > 0 ? (row.pending_qty / row.qty) * row.line_total : 0;
              return (
                <li
                  key={row.sale_item_id}
                  className="rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{row.name}</p>
                      <p className="mt-1 text-sm text-ink-muted">
                        {row.customer_name || "Sin cliente"}
                        {row.doc_number ? ` · ${row.doc_number}` : ""}
                        {` · ${formatDateShort(row.sale_at)}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg tabular-nums text-ink">
                        Quedan {formatQty(row.pending_qty)}
                      </p>
                      <p className="text-sm tabular-nums text-ink-muted">{formatMoney(value, currency)}</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <Button className="min-h-11" onClick={() => openDispatch(row)}>
                      Se lo lleva
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </PageContent>

      <Modal
        open={pick != null}
        title="Despachar acopio"
        onClose={() => setPick(null)}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setPick(null)}>
              Cancelar
            </Button>
            <Button onClick={confirmDispatch}>Confirmar</Button>
          </div>
        }
      >
        {pick ? (
          <div className="space-y-3">
            <p className="text-sm text-ink">
              {pick.customer_name || "El cliente"} se lleva <span className="font-medium">{pick.name}</span>.
              Quedan {formatQty(pick.pending_qty)}.
            </p>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-muted">Cantidad que se lleva</span>
              <NumericField
                className="wt-field w-full"
                value={qty}
                min={0}
                max={pick.pending_qty}
                onChange={setQty}
              />
            </label>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
