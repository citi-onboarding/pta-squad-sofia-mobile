import type { Indicators } from "./types";

/** Development only: see `env.useSampleIndicators`. Never saved. */
export const sampleIndicators: Indicators = {
  week: { start: "2026-12-01", end: "2026-12-07" },
  salesCents: 18452300,
  previousSalesCents: 16210000,
  overdueCustomers: 7,
  atRiskCustomers: 12,
  lastSuccessfulSyncAt: "2026-12-06T14:02:00.000Z",
  riskCalculatedAt: "2026-12-01T09:00:00.000Z",
};
