import { useEffect, useState } from "react";
import ChargePaymentFields, { useChargePaymentOptions } from "./ChargePaymentFields";
import { useTransferAccounts } from "./TransferAccountSelect";
import { Alert, Button, Input, Modal } from "./ui";
import { useAuth } from "../context/AuthContext";
import { useAppConfig } from "../context/AppConfig";
import {
  chargeRemaining,
  payMembershipCharge,
  type MembershipCharge,
} from "../db/gym";
import { formatMoney } from "../lib/format";
import { showFlash, showUserError } from "../lib/notice";
import { CREDIT_METHOD } from "../lib/paymentSurcharges";
import { syncCashSessionStorage } from "../db/cash";

interface Props {
  open: boolean;
  onClose: () => void;
  charge: MembershipCharge | null;
  planLabel?: string;
  customerName?: string;
  onPaid: () => void;
}

export default function GymPayChargeModal({
  open,
  onClose,
  charge,
  planLabel,
  customerName,
  onPaid,
}: Props) {
  const { currency } = useAppConfig();
  const { user } = useAuth();
  const remaining = charge ? chargeRemaining(charge) : 0;
  const { methods, surcharges } = useChargePaymentOptions(true);

  const [amount, setAmount] = useState<number | "">("");
  const [payment, setPayment] = useState("efectivo");
  const [installments, setInstallments] = useState(1);
  const transferAccounts = useTransferAccounts();
  const [transferAccountId, setTransferAccountId] = useState<number | null>(null);
  const [paid, setPaid] = useState<number | "">("");
  const [note, setNote] = useState("");
  const [cashOpen, setCashOpen] = useState(true);

  useEffect(() => {
    if (!open || !charge) return;
    const rem = chargeRemaining(charge);
    setAmount(rem > 0 ? rem : "");
    setPayment("efectivo");
    setInstallments(1);
    setTransferAccountId(null);
    setPaid(rem > 0 ? rem : "");
    setNote("");
    void syncCashSessionStorage().then((id) => setCashOpen(id != null));
  }, [open, charge]);

  useEffect(() => {
    if (typeof amount === "number" && payment === "efectivo") {
      setPaid(amount);
    }
  }, [amount, payment]);

  async function confirm() {
    if (!charge) return;
    const pay = Number(amount);
    if (!Number.isFinite(pay) || pay <= 0) {
      showUserError(new Error("Indicá cuánto cobrás de la cuota."));
      return;
    }
    try {
      const result = await payMembershipCharge({
        chargeId: charge.id,
        amount: pay,
        paymentMethod: payment,
        paidCash: payment === "efectivo" ? (paid === "" ? pay : Number(paid)) : null,
        installments: payment === CREDIT_METHOD ? installments : null,
        treasuryAccountId: transferAccounts.resolve(transferAccountId),
        note: note || null,
        userId: user?.id ?? null,
        createSale: true,
      });
      const label =
        result.status === "paid"
          ? "Cuota cobrada"
          : `Cobro parcial · venta ${result.saleId ?? "—"}`;
      showFlash({
        message: result.saleId
          ? `${label} · venta #${result.saleId}`
          : label,
      });
      onPaid();
      onClose();
    } catch (e) {
      showUserError(e);
    }
  }

  return (
    <Modal
      open={open && !!charge}
      onClose={onClose}
      title="Cobrar cuota"
      size="form"
    >
      {charge ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--color-panel-border)] bg-[var(--color-input-bg)] px-4 py-3 text-sm">
            <p className="font-medium text-ink">
              {customerName ?? "Socio"}
              {planLabel ? ` · ${planLabel}` : ""}
            </p>
            <p className="text-ink-muted">
              Cuota {formatMoney(charge.amount, currency)} · vence {charge.due_on}
            </p>
            <p className="mt-1 font-semibold tabular-nums text-ink">
              Saldo: {formatMoney(remaining, currency)}
            </p>
          </div>

          {!cashOpen ? (
            <Alert variant="warning">
              Abrí el turno de caja para registrar el cobro como venta.
            </Alert>
          ) : null}

          <Input
            label="Cobrar ahora"
            type="number"
            min={0}
            step="0.01"
            value={amount}
            onChange={(e) =>
              setAmount(e.target.value === "" ? "" : Number(e.target.value))
            }
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              type="button"
              onClick={() => {
                setAmount(remaining);
                setPaid(remaining);
              }}
            >
              Todo el saldo
            </Button>
          </div>

          <ChargePaymentFields
            subtotal={typeof amount === "number" ? amount : 0}
            discountPct={0}
            total={typeof amount === "number" ? amount : 0}
            currency={currency}
            methods={methods}
            surcharges={surcharges}
            payment={payment}
            onPaymentChange={setPayment}
            installments={installments}
            onInstallmentsChange={setInstallments}
            paid={paid}
            onPaidChange={setPaid}
            note={note}
            onNoteChange={setNote}
            transferAccounts={transferAccounts}
            transferAccountId={transferAccountId}
            onTransferAccountChange={setTransferAccountId}
          />

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button disabled={!cashOpen} onClick={() => confirm()}>
              Cobrar
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
