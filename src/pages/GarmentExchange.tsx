import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  Input,
  PageContent,
  PageHeader,
} from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { getOpenCashSessionId } from "../db/cash";
import {
  applyGarmentExchange,
  resolveExchangeScan,
  type ExchangeScan,
} from "../db/stock";
import { formatMoney, formatQty } from "../lib/format";
import { showUserError, showUserSuccess } from "../lib/notice";

function moneyDiff(outgoing: number, returned: number): number {
  return Math.round((outgoing - returned) * 100) / 100;
}

function ScanCard({
  title,
  hint,
  item,
  showStock,
}: {
  title: string;
  hint: string;
  item: ExchangeScan | null;
  showStock: boolean;
}) {
  return (
    <Card>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-sm text-ink-muted">{hint}</p>
      {item ? (
        <div className="mt-4 min-w-0">
          <p className="truncate font-display text-lg font-semibold text-ink">{item.name}</p>
          {item.detail ? <p className="mt-0.5 text-sm text-ink-muted">{item.detail}</p> : null}
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
            <dt className="text-ink-muted">Costo</dt>
            <dd className="text-right tabular-nums text-ink">{formatMoney(item.cost)}</dd>
            <dt className="text-ink-muted">Venta</dt>
            <dd className="text-right tabular-nums font-semibold text-ink">{formatMoney(item.price)}</dd>
          </dl>
          {showStock ? (
            <p className="mt-2 text-sm tabular-nums text-ink">
              Stock ahora: <span className="font-semibold">{formatQty(item.stock)}</span>
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-muted">Todavía no hay una prenda escaneada.</p>
      )}
    </Card>
  );
}

export default function GarmentExchange() {
  const { user, can, canViewStock } = useAuth();
  const canChange = can("manage_products");
  const backRef = useRef<HTMLInputElement>(null);
  const outRef = useRef<HTMLInputElement>(null);
  const [backCode, setBackCode] = useState("");
  const [outCode, setOutCode] = useState("");
  const [back, setBack] = useState<ExchangeScan | null>(null);
  const [out, setOut] = useState<ExchangeScan | null>(null);
  const [saving, setSaving] = useState(false);
  const [cashOpen, setCashOpen] = useState<boolean | null>(null);

  useEffect(() => {
    backRef.current?.focus();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getOpenCashSessionId()
      .then((id) => {
        if (!cancelled) setCashOpen(id != null);
      })
      .catch(() => {
        if (!cancelled) setCashOpen(false);
      });
    return () => {
      cancelled = true;
    };
  }, [back, out]);

  async function readCode(raw: string, side: "back" | "out") {
    const code = raw.trim();
    if (!code) return;
    try {
      const item = await resolveExchangeScan(code);
      if (side === "back") {
        setBack(item);
        setBackCode(item.code);
        outRef.current?.focus();
      } else {
        setOut(item);
        setOutCode(item.code);
      }
    } catch (e) {
      if (side === "back") setBack(null);
      else setOut(null);
      showUserError(e);
    }
  }

  const saleDiff = back && out ? moneyDiff(out.price, back.price) : 0;
  const costDiff = back && out ? moneyDiff(out.cost, back.cost) : 0;
  const needsCash = Math.abs(saleDiff) >= 0.01;
  const sameItem = Boolean(back && out && back.productId === out.productId && back.variantId === out.variantId);
  const noStock = Boolean(out && out.stock < 1);

  async function confirm() {
    if (!canChange || !back || !out || saving || sameItem || noStock) return;
    setSaving(true);
    try {
      const done = await applyGarmentExchange(back.code, out.code, user?.id ?? null);
      const money =
        done.saleDiff >= 0.01
          ? ` Hay que cobrar ${formatMoney(done.saleDiff)}.`
          : done.saleDiff <= -0.01
            ? ` Hay que devolver ${formatMoney(Math.abs(done.saleDiff))}.`
            : " Sin diferencia de precio.";
      showUserSuccess(
        `Volvió ${done.returned.name}${done.returned.detail ? ` · ${done.returned.detail}` : ""} y salió ${done.outgoing.name}${done.outgoing.detail ? ` · ${done.outgoing.detail}` : ""}.${money}`,
      );
      setBack(null);
      setOut(null);
      setBackCode("");
      setOutCode("");
      backRef.current?.focus();
    } catch (e) {
      showUserError(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Cambios"
        subtitle="Escaneá la prenda que vuelve y la que se lleva. Si el precio no es el mismo, se cobra o se devuelve la diferencia."
      />
      <PageContent className="pb-28 md:pb-8">
        {!canChange ? (
          <Alert variant="warning">Para hacer un cambio hace falta permiso para modificar productos.</Alert>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex min-w-0 items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      ref={backRef}
                      label="Prenda que vuelve"
                      value={backCode}
                      autoComplete="off"
                      inputMode="text"
                      placeholder="Escaneá o escribí el código"
                      onChange={(e) => {
                        setBackCode(e.target.value);
                        setBack(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void readCode(backCode, "back");
                        }
                      }}
                    />
                  </div>
                  <Button type="button" variant="secondary" onClick={() => readCode(backCode, "back")}>
                    Buscar
                  </Button>
                </div>
                <ScanCard
                  title="Vuelve al local"
                  hint="Suma 1 al stock."
                  item={back}
                  showStock={canViewStock}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex min-w-0 items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      ref={outRef}
                      label="Prenda que se lleva"
                      value={outCode}
                      autoComplete="off"
                      inputMode="text"
                      placeholder="Escaneá o escribí el código"
                      onChange={(e) => {
                        setOutCode(e.target.value);
                        setOut(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void readCode(outCode, "out");
                        }
                      }}
                    />
                  </div>
                  <Button type="button" variant="secondary" onClick={() => readCode(outCode, "out")}>
                    Buscar
                  </Button>
                </div>
                <ScanCard
                  title="Se la lleva el cliente"
                  hint="Resta 1 del stock."
                  item={out}
                  showStock={canViewStock}
                />
              </div>
            </div>
            {sameItem ? (
              <Alert variant="warning">Son la misma prenda. Escaneá la que vuelve y la que se lleva.</Alert>
            ) : null}
            {noStock ? (
              <Alert variant="warning">No queda stock de la prenda que se lleva.</Alert>
            ) : null}
            {back && out && !sameItem ? (
              <Card>
                <p className="text-sm font-semibold text-ink">Diferencia</p>
                <dl className="mt-3 flex flex-col gap-2 text-sm">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <dt className="shrink-0 text-ink-muted">Costo</dt>
                    <dd className="min-w-0 text-right tabular-nums text-ink">
                      {costDiff === 0
                        ? "Sin diferencia"
                        : costDiff > 0
                          ? `${formatMoney(costDiff)} más en la que sale`
                          : `${formatMoney(Math.abs(costDiff))} más en la que vuelve`}
                    </dd>
                  </div>
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <dt className="shrink-0 text-ink-muted">Venta</dt>
                    <dd className="min-w-0 text-right tabular-nums font-semibold text-ink">
                      {saleDiff === 0
                        ? "Sin diferencia"
                        : saleDiff > 0
                          ? `Cobrar ${formatMoney(saleDiff)}`
                          : `Devolver ${formatMoney(Math.abs(saleDiff))}`}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-sm text-ink-muted">
                  {saleDiff > 0
                    ? "El cliente paga esa diferencia. Queda como ingreso en la caja abierta."
                    : saleDiff < 0
                      ? "Hay que devolverle esa diferencia al cliente. Sale de la caja abierta."
                      : "Los precios de venta son iguales. No se mueve plata."}
                </p>
              </Card>
            ) : null}
            {needsCash && cashOpen === false ? (
              <Alert variant="warning">Abrí la caja para cobrar o devolver la diferencia de precio.</Alert>
            ) : null}
            <div>
              <Button
                type="button"
                className="w-full md:w-auto"
                disabled={!back || !out || saving || sameItem || noStock || (needsCash && cashOpen === false)}
                onClick={() => confirm()}
              >
                <ArrowLeftRight size={18} />
                {saving ? "Guardando…" : "Confirmar cambio"}
              </Button>
            </div>
          </div>
        )}
      </PageContent>
    </>
  );
}
