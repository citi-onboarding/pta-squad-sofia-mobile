/**
 * Week-over-week sales change, ready to display. A previous week without sales
 * has no meaningful percentage.
 */
export function percentChange(current: number, previous: number): string {
  if (previous === 0) return "—";

  const rounded =
    Math.round((Math.abs(current - previous) / previous) * 1000) / 10;
  const value = `${rounded.toFixed(1).replace(".", ",")}%`;

  if (rounded === 0) return value;
  return `${current > previous ? "▲" : "▼"} ${value}`;
}
