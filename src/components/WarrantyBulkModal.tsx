import { useEffect, useState } from "react";
import { Modal, Button, NumericInput } from "./ui";

interface Props {
  open: boolean;
  productCount: number;
  onClose: () => void;
  /** months = null → quitar garantía; >0 → aplicar ese valor. */
  onConfirm: (months: number | null) => void;
}

export default function WarrantyBulkModal({ open, productCount, onClose, onConfirm }: Props) {
  const [months, setMonths] = useState(0);

  useEffect(() => {
    if (open) setMonths(0);
  }, [open]);

  function submit() {
    const n = Math.round(Math.max(0, months));
    onConfirm(n > 0 ? n : null);
    onClose();
  }

  return (
    <Modal open={open} title="Garantía en lote" onClose={onClose}>
      <p className="mb-4 text-sm text-ink-muted">
        Se aplica a {productCount} producto{productCount === 1 ? "" : "s"} seleccionado
        {productCount === 1 ? "" : "s"}. Ej.: amortiguadores 12 meses, frenos 6. Poné 0 para quitar la
        garantía.
      </p>
      <NumericInput
        label="Meses de garantía"
        value={months}
        min={0}
        onChange={(v) => setMonths(Math.round(Math.max(0, v)))}
        hint="12 = 1 año. Sale en el ticket y en el PDF de la orden."
      />
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button onClick={submit}>Aplicar</Button>
      </div>
    </Modal>
  );
}
