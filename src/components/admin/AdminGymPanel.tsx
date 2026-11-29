import { useEffect, useState } from "react";
import { Dumbbell } from "lucide-react";
import { Select } from "../ui";
import {
  getGymAccessOnDebt,
  setGymAccessOnDebt,
  type GymAccessOnDebt,
} from "../../db/gym";
import { useAppConfig } from "../../context/AppConfig";
import { showUserError } from "../../lib/notice";

interface Props {
  onFlash: (msg: string) => void;
}

const OPTIONS: { value: GymAccessOnDebt; label: string; hint: string }[] = [
  {
    value: "block",
    label: "Bloquear si debe la cuota",
    hint: "Con deuda de membresía no entra (recomendado).",
  },
  {
    value: "warn",
    label: "Avisar y dejar pasar",
    hint: "Entra en amarillo si debe; el vencido sigue bloqueado.",
  },
  {
    value: "allow",
    label: "Deuda no afecta el acceso",
    hint: "Solo se ve en la ficha; el plan vencido sigue bloqueando.",
  },
];

export default function AdminGymPanel({ onFlash }: Props) {
  const { rubroDef } = useAppConfig();
  const [value, setValue] = useState<GymAccessOnDebt>("block");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (rubroDef.id !== "gimnasio") return;
    getGymAccessOnDebt()
      .then(setValue)
      .catch(() => setValue("block"))
      .finally(() => setLoading(false));
  }, [rubroDef.id]);

  if (rubroDef.id !== "gimnasio") return null;

  async function save(next: GymAccessOnDebt) {
    try {
      await setGymAccessOnDebt(next);
      setValue(next);
      onFlash("Acceso con deuda actualizado");
    } catch (e) {
      showUserError(e);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] p-4 shadow-[var(--shadow-sm)]">
      <div className="flex items-center gap-2">
        <Dumbbell size={18} className="text-brand-600" aria-hidden />
        <h3 className="font-display text-base font-semibold text-ink">Gimnasio · acceso</h3>
      </div>
      <p className="text-sm text-ink-muted">
        Qué hace la recepción si el socio tiene una cuota de membresía vencida. El plan vencido
        siempre bloquea.
      </p>
      {loading ? (
        <p className="text-sm text-ink-muted">Cargando…</p>
      ) : (
        <Select
          label="Si debe la cuota"
          value={value}
          onChange={(e) => void save(e.target.value as GymAccessOnDebt)}
        >
          {OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
      <p className="text-xs text-ink-muted">
        {OPTIONS.find((o) => o.value === value)?.hint}
      </p>
    </section>
  );
}
