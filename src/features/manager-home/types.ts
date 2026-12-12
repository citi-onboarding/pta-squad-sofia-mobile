export type Indicators = {
  week: { start: string; end: string };
  salesCents: number;
  previousSalesCents: number;
  overdueCustomers: number;
  atRiskCustomers: number;
  lastSuccessfulSyncAt: string | null;
  riskCalculatedAt: string | null;
};
