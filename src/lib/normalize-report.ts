/**
 * Normalize a probability or confidence value to a 0-100 percentage for display.
 *
 * Historical reports store these as decimals (0-1). Current reports store them
 * as proper percentages (0-100). This function handles both transparently:
 *   - Values ≤ 1  → multiply by 100 (legacy decimal)
 *   - Values > 1  → use as-is (already a percentage)
 *
 * @param value - The raw value from the report data
 * @returns A number in the 0-100 range suitable for "%" display
 */
export function toPercent(value: number | undefined | null): number {
  if (value == null || !Number.isFinite(value)) return 0;
  const pct = value <= 1 ? value * 100 : value;
  return Math.round(Math.max(0, Math.min(100, pct)));
}
