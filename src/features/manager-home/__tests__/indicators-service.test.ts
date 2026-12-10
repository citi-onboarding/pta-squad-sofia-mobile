import { jsonResponse, mockFetch, textResponse } from "@test/mocks/http";

import { env } from "@/config/env";
import { HttpError, httpClient } from "@/services/http";

import { indicatorsService } from "../services/indicators-service";

const fetchMock = mockFetch();

const indicators = {
  week: { start: "2026-12-01", end: "2026-12-07" },
  salesCents: 18452300,
  previousSalesCents: 16210000,
  overdueCustomers: 7,
  atRiskCustomers: 12,
  lastSuccessfulSyncAt: "2026-12-06T14:02:00.000Z",
  riskCalculatedAt: "2026-12-01T09:00:00.000Z",
};

function getIndicators() {
  return indicatorsService.getIndicators(httpClient.request);
}

describe("indicators service", () => {
  it("requests the indicators from the configured portal address", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(indicators));

    await expect(getIndicators()).resolves.toEqual(indicators);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${env.apiBaseUrl}/api/v1/app/indicators`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("accepts a portal that never synchronized nor calculated risk", async () => {
    const empty = {
      ...indicators,
      lastSuccessfulSyncAt: null,
      riskCalculatedAt: null,
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(empty));

    await expect(getIndicators()).resolves.toEqual(empty);
  });

  it("keeps only the aggregate fields", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        ...indicators,
        customers: [{ customerName: "Fixture Customer" }],
        week: { ...indicators.week, label: "extra" },
      }),
    );

    await expect(getIndicators()).resolves.toStrictEqual(indicators);
  });

  it.each([
    ["an empty body", null],
    ["a list", [indicators]],
    ["a missing week", { ...indicators, week: undefined }],
    ["a malformed week date", { ...indicators, week: { start: "1/12" } }],
    ["negative sales", { ...indicators, salesCents: -1 }],
    ["sales as text", { ...indicators, previousSalesCents: "16210000" }],
    ["a fractional count", { ...indicators, overdueCustomers: 1.5 }],
    ["a missing count", { ...indicators, atRiskCustomers: undefined }],
    ["a malformed instant", { ...indicators, lastSuccessfulSyncAt: "today" }],
    ["a missing instant", { ...indicators, riskCalculatedAt: undefined }],
  ])("rejects a response with %s", async (_case, payload) => {
    fetchMock.mockResolvedValueOnce(jsonResponse(payload));

    await expect(getIndicators()).rejects.toThrow(
      "Invalid indicators response.",
    );
  });

  it("rejects a response that is not JSON", async () => {
    fetchMock.mockResolvedValueOnce(textResponse("<html></html>"));

    await expect(getIndicators()).rejects.toThrow(
      "Invalid indicators response.",
    );
  });

  it.each([403, 500])("surfaces an HTTP %i error", async (status) => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, { status }));

    const error = await getIndicators().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toHaveProperty("status", status);
  });

  it("surfaces a connection failure", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));

    const error = await getIndicators().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toHaveProperty("isNetworkError", true);
  });
});
