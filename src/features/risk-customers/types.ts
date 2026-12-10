export type RiskCustomer = {
  customerCode: string;
  customerName: string;
  sellerName: string | null;
  band: "HIGH" | "MEDIUM";
  reason: string;
};

export type RiskCustomers = {
  calculatedAt: string | null;
  items: RiskCustomer[];
};
