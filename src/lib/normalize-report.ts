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
  return value <= 1 ? Math.round(value * 100) : Math.round(value);
}

/**
 * Same as toPercent but returns a float with one decimal for more precision
 * when needed (e.g. probability bars).
 */
export function toPercent1(value: number | undefined | null): number {
  if (value == null || !Number.isFinite(value)) return 0;
  return value <= 1 ? Math.round(value * 1000) / 10 : Math.round(value * 10) / 10;
}
