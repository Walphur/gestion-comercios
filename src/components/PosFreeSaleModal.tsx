import { useEffect, useRef, useState } from "react";
import { Button, FormActions, Input, Modal, NumericField } from "./ui";
import { roundMoney } from "../lib/discount";

export interface FreeSaleDraft {
  name: string;
  unitPrice: number;
  qty: number;
}

export function isFreeCartProduct(productId: number): boolean {
  return productId <= 0;
}

export default function PosFreeSaleModal({
  open,
  initialName = "",
  onClose,
  onAdd,
}: {
  open: boolean;
  initialName?: string;
  onClose: () => void;
  onAdd: (draft: FreeSaleDraft) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState(0);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(initialName.trim());
    setPrice(0);
    setQty(1);
    setError("");
  }, [open, initialName]);

  function readNumber(label: string, fallback: number): number {
    const input = formRef.current?.querySelector<HTMLInputElement>(`[aria-label="${label}"]`);
    const raw = input?.value.trim().replace(",", ".") ?? "";
    if (!raw) return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function submit() {
    const cleanName = name.trim().slice(0, 120);
    const unitPrice = roundMoney(readNumber("Precio", price));
    const cleanQty = readNumber("Cantidad", qty);
    if (!cleanName) {
      setError("Escribí el nombre del artículo.");
      return;
    }
    if (!(unitPrice > 0)) {
      setError("Poné un precio mayor a cero.");
      return;
    }
    if (!(cleanQty > 0)) {
      setError("La cantidad tiene que ser mayor a cero.");
      return;
    }
    onAdd({ name: cleanName, unitPrice, qty: cleanQty });
  }

  return (
    <Modal
      open={open}
      title="Vender sin producto"
      onClose={onClose}
      footer={
        <FormActions>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" onClick={submit}>
            Agregar a la venta
          </Button>
        </FormActions>
      }
    >
      <form
        ref={formRef}
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <p className="text-sm leading-relaxed text-ink-muted">
          Escribí el nombre y el precio. No se carga en Productos y no mueve stock.
        </p>
        <Input
          label="Nombre"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError("");
          }}
          placeholder="Ej. Remera negra talle M"
          autoComplete="off"
          maxLength={120}
          autoFocus
        />
        <div className="grid grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className="field-label">Precio</span>
            <NumericField
              aria-label="Precio"
              value={price}
              onChange={(value) => {
                setPrice(value);
                if (error) setError("");
              }}
              min={0}
            />
          </label>
          <label className="block min-w-0">
            <span className="field-label">Cantidad</span>
            <NumericField
              aria-label="Cantidad"
              value={qty}
              onChange={(value) => {
                setQty(value);
                if (error) setError("");
              }}
              min={0}
            />
          </label>
        </div>
        {error ? (
          <p className="text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden>
          Agregar
        </button>
      </form>
    </Modal>
  );
}
