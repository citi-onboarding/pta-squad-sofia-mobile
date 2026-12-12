import { jsonResponse, mockFetch } from "@test/mocks/http";

import { env } from "@/config/env";
import { HttpError, httpClient } from "@/services/http";

import { riskCustomersService } from "../services/risk-customers-service";

const fetchMock = mockFetch();

const customer = {
  customerCode: "C0042",
  customerName: "Construtora Maracatu Ltda",
  sellerName: "Patrícia Lins" as string | null,
  band: "HIGH",
  reason: "Sem compras há 74 dias; antes comprava a cada 20",
};
const response = {
  calculatedAt: "2026-12-01T09:00:00.000Z" as string | null,
  items: [customer],
};

const get = () => riskCustomersService.getRiskCustomers(httpClient.request);

describe("risk customers service", () => {
  it("requests the list from the configured portal address", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(response));

    await expect(get()).resolves.toEqual(response);

    expect(fetchMock).toHaveBeenCalledWith(
      `${env.apiBaseUrl}/api/v1/risk/customers`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("discards the fields the app does not show", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        ...response,
        total: 1,
        items: [
          {
            ...customer,
            segment: "Construção",
            revenue12MonthsCents: 100,
            lastContactBy: "Fixture Person",
            reasons: [{ code: "GAP", text: customer.reason }],
          },
        ],
      }),
    );

    await expect(get()).resolves.toStrictEqual(response);
  });

  it("accepts a missing seller name and calculation date", async () => {
    const sparse = {
      calculatedAt: null,
      items: [{ ...customer, sellerName: null }],
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(sparse));

    await expect(get()).resolves.toEqual(sparse);
  });

  it.each([
    ["an empty body", null],
    ["no items", { calculatedAt: null }],
    ["a malformed date", { ...response, calculatedAt: "yesterday" }],
    ["an unknown band", { ...response, items: [{ ...customer, band: "LOW" }] }],
    [
      "a customer without a name",
      { ...response, items: [{ ...customer, customerName: undefined }] },
    ],
    [
      "a numeric seller",
      { ...response, items: [{ ...customer, sellerName: 3 }] },
    ],
  ])("rejects a response with %s", async (_case, payload) => {
    fetchMock.mockResolvedValueOnce(jsonResponse(payload));

    await expect(get()).rejects.toThrow("Invalid risk customers response.");
  });

  it("surfaces an HTTP error", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 500 }));

    const error = await get().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toHaveProperty("status", 500);
  });
});
