/** Texto corto para ticket / PDF. Null si no hay garantía. */
export function formatWarrantyMonthsLabel(months: number | null | undefined): string | null {
  const n = Math.round(Number(months ?? 0));
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n === 1) return "Garantía: 1 mes";
  if (n % 12 === 0) {
    const years = n / 12;
    return years === 1 ? "Garantía: 1 año" : `Garantía: ${years} años`;
  }
  return `Garantía: ${n} meses`;
}

/** Normaliza meses guardados: null o ≤0 → null. */
export function normalizeWarrantyMonths(value: number | null | undefined): number | null {
  const n = Math.round(Number(value ?? 0));
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}
