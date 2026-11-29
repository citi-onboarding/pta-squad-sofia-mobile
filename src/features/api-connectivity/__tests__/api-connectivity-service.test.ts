import { jsonResponse, mockFetch } from "@test/mocks/http";

import { env } from "@/config/env";

import { apiConnectivityService } from "../services/api-connectivity-service";

const fetchMock = mockFetch();

describe("apiConnectivityService", () => {
  it("requests the health endpoint at the configured API address", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ status: "ok" }));

    await expect(apiConnectivityService.checkHealth()).resolves.toEqual({
      status: "ok",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      `${env.apiBaseUrl}/health/live`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("rejects an unexpected health payload", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ status: "down" }));

    await expect(apiConnectivityService.checkHealth()).rejects.toThrow(
      "Unexpected health payload",
    );
  });

  it("lets an HttpError from the client through", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 503 }));

    await expect(apiConnectivityService.checkHealth()).rejects.toMatchObject({
      name: "HttpError",
      status: 503,
    });
  });
});
