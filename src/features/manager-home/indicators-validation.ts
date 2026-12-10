import type { Indicators } from "./types";

const calendarDate = /^\d{4}-\d{2}-\d{2}$/;
const utcInstant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;

function invalid(): never {
  throw new Error("Invalid indicators response.");
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return invalid();
  }
  return value as Record<string, unknown>;
}

/** Cents and counts: whole, non-negative and exactly representable. */
function amount(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : invalid();
}

// `Date` rolls an impossible day over to the next month, so compare it back.
function isRealDay(date: string): boolean {
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date)
  );
}

function day(value: unknown): string {
  return typeof value === "string" &&
    calendarDate.test(value) &&
    isRealDay(value)
    ? value
    : invalid();
}

function nullableInstant(value: unknown): string | null {
  if (value === null) return null;

  return typeof value === "string" &&
    utcInstant.test(value) &&
    isRealDay(value.slice(0, 10)) &&
    !Number.isNaN(Date.parse(value))
    ? value
    : invalid();
}

/**
 * Accepts the agreed shape and returns only its aggregate fields, so nothing
 * else the portal sends can reach the screen or the device storage.
 */
export function parseIndicators(payload: unknown): Indicators {
  const data = record(payload);
  const week = record(data.week);

  return {
    week: { start: day(week.start), end: day(week.end) },
    salesCents: amount(data.salesCents),
    previousSalesCents: amount(data.previousSalesCents),
    overdueCustomers: amount(data.overdueCustomers),
    atRiskCustomers: amount(data.atRiskCustomers),
    lastSuccessfulSyncAt: nullableInstant(data.lastSuccessfulSyncAt),
    riskCalculatedAt: nullableInstant(data.riskCalculatedAt),
  };
}
