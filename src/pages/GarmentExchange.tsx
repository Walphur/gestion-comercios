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
import {
  applyGarmentExchange,
  resolveExchangeScan,
  type ExchangeScan,
} from "../db/stock";
import { formatQty } from "../lib/format";
import { showUserError, showUserSuccess } from "../lib/notice";

function ScanCard({
  title,
  hint,
  item,
}: {
  title: string;
  hint: string;
  item: ExchangeScan | null;
}) {
  return (
    <Card>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-sm text-ink-muted">{hint}</p>
      {item ? (
        <div className="mt-4 min-w-0">
          <p className="truncate font-display text-lg font-semibold text-ink">{item.name}</p>
          {item.detail ? <p className="mt-0.5 text-sm text-ink-muted">{item.detail}</p> : null}
          <p className="mt-2 text-sm tabular-nums text-ink">
            Stock ahora: <span className="font-semibold">{formatQty(item.stock)}</span>
          </p>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-muted">Todavía no hay una prenda escaneada.</p>
      )}
    </Card>
  );
}

export default function GarmentExchange() {
  const { user, can } = useAuth();
  const canChange = can("manage_products");
  const backRef = useRef<HTMLInputElement>(null);
  const outRef = useRef<HTMLInputElement>(null);
  const [backCode, setBackCode] = useState("");
  const [outCode, setOutCode] = useState("");
  const [back, setBack] = useState<ExchangeScan | null>(null);
  const [out, setOut] = useState<ExchangeScan | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    backRef.current?.focus();
  }, []);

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

  async function confirm() {
    if (!canChange || !back || !out || saving) return;
    setSaving(true);
    try {
      const done = await applyGarmentExchange(back.code, out.code, user?.id ?? null);
      showUserSuccess(
        `Volvió ${done.returned.name}${done.returned.detail ? ` · ${done.returned.detail}` : ""} y salió ${done.outgoing.name}${done.outgoing.detail ? ` · ${done.outgoing.detail}` : ""}.`,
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
        subtitle="Escaneá la prenda que vuelve y la que se lleva. El stock se mueve solo."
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
                />
              </div>
            </div>
            {back && out && back.productId === out.productId && back.variantId === out.variantId ? (
              <Alert variant="warning">Son la misma prenda. Escaneá la que vuelve y la que se lleva.</Alert>
            ) : null}
            {out && out.stock < 1 ? (
              <Alert variant="warning">No queda stock de la prenda que se lleva.</Alert>
            ) : null}
            <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 md:static">
              <Button
                type="button"
                className="w-full md:w-auto"
                disabled={!back || !out || saving}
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
