import { useCallback, useEffect, useState } from "react";
import { getSetting, setSetting } from "../../db/settings";
import {
  DEFAULT_PERITAJE_SECTIONS,
  PERITAJE_SECTION_HINTS,
  PERITAJE_SECTION_KEYS,
  PERITAJE_SECTION_LABELS,
  PERITAJE_SECTIONS_SETTING_KEY,
  parsePeritajeSections,
  serializePeritajeSections,
  type PeritajeSectionKey,
  type PeritajeSectionsConfig,
} from "../../lib/workshopPeritajeSections";
import { Card, Switch } from "../ui";

interface Props {
  onFlash: (msg: string) => void;
}

export default function AdminPeritajeSectionsPanel({ onFlash }: Props) {
  const [sections, setSections] = useState<PeritajeSectionsConfig>(DEFAULT_PERITAJE_SECTIONS);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const raw = await getSetting(PERITAJE_SECTIONS_SETTING_KEY);
      setSections(parsePeritajeSections(raw));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function toggle(key: PeritajeSectionKey, value: boolean) {
    const next = { ...sections, [key]: value };
    setSections(next);
    await setSetting(PERITAJE_SECTIONS_SETTING_KEY, serializePeritajeSections(next));
    onFlash(
      value
        ? `${PERITAJE_SECTION_LABELS[key]} incluido en el peritaje`
        : `${PERITAJE_SECTION_LABELS[key]} oculto en el peritaje`,
    );
  }

  return (
    <Card variant="elevated">
      <div className="min-w-0 space-y-1">
        <h3 className="font-display text-base font-semibold text-ink">Qué incluye el peritaje</h3>
        <p className="text-sm text-ink-muted">
          Elegí qué revisar en el peritaje. No todos los talleres necesitan tren delantero. Los datos
          del vehículo y el resumen siempre quedan.
        </p>
      </div>
      <div
        className={`mt-4 divide-y divide-[var(--color-panel-border)] border-t border-[var(--color-panel-border)] pt-2 ${
          loading ? "opacity-60" : ""
        }`}
      >
        {PERITAJE_SECTION_KEYS.map((key) => (
          <div
            key={key}
            className="flex items-start justify-between gap-4 py-3 first:pt-3 last:pb-0"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">{PERITAJE_SECTION_LABELS[key]}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{PERITAJE_SECTION_HINTS[key]}</p>
            </div>
            <Switch
              checked={sections[key]}
              disabled={loading}
              onChange={(v) => {
                void toggle(key, v);
              }}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}
