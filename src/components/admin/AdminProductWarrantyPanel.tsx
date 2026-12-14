import { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { Button, NumericInput } from "../ui";
import {
  getProductWarrantyDefaultMonths,
  setProductWarrantyDefaultMonths,
} from "../../db/productWarrantySettings";

interface Props {
  onFlash: (msg: string) => void;
}

export default function AdminProductWarrantyPanel({ onFlash }: Props) {
  const [months, setMonths] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getProductWarrantyDefaultMonths()
      .then(setMonths)
      .catch(() => setMonths(0));
  }, []);

  async function save() {
    setBusy(true);
    try {
      await setProductWarrantyDefaultMonths(months);
      onFlash(
        months > 0
          ? `Los productos nuevos arrancan con ${months} mes${months === 1 ? "" : "es"} de garantía (se puede cambiar en cada uno).`
          : "Sin garantía por defecto en productos nuevos.",
      );
    } catch (e) {
      onFlash(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
          <Shield size={18} aria-hidden />
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-ink">Garantía de productos</h3>
          <p className="mt-1 text-sm text-ink-muted">
            Valor por defecto al crear un producto. En cada repuesto podés poner otra (ej. frenos 12 meses,
            general 3). Sale debajo del ítem en el ticket y en el PDF de la orden de servicio.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <NumericInput
          label="Meses por defecto"
          value={months}
          min={0}
          onChange={(v) => setMonths(Math.round(Math.max(0, v)))}
          hint="0 = sin garantía automática."
        />
        <Button type="button" onClick={() => void save()} disabled={busy}>
          Guardar
        </Button>
      </div>
    </section>
  );
}
