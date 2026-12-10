import type { HttpRequest } from "@/services/http";

import type { RiskCustomer, RiskCustomers } from "../types";

const riskCustomersPath = "/api/v1/risk/customers";
const utcInstant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;

function invalid(): never {
  throw new Error("Invalid risk customers response.");
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return invalid();
  }
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : invalid();
}

function instant(value: unknown): string | null {
  if (value === null) return null;
  const date = text(value);
  return utcInstant.test(date) && !Number.isNaN(Date.parse(date))
    ? date
    : invalid();
}

// Only these fields leave the service; the portal sends more than the app shows.
function customer(value: unknown): RiskCustomer {
  const data = record(value);
  const { band } = data;
  return {
    customerCode: text(data.customerCode),
    customerName: text(data.customerName),
    sellerName: data.sellerName === null ? null : text(data.sellerName),
    band: band === "HIGH" || band === "MEDIUM" ? band : invalid(),
    reason: text(data.reason),
  };
}

export const riskCustomersService = {
  async getRiskCustomers(request: HttpRequest): Promise<RiskCustomers> {
    const data = record(await request<unknown>(riskCustomersPath));
    return {
      calculatedAt: instant(data.calculatedAt),
      items: Array.isArray(data.items) ? data.items.map(customer) : invalid(),
    };
  },
};
