import AsyncStorage from "@react-native-async-storage/async-storage";

import { renderHook, waitFor } from "@test/render";

import { useIndicators } from "../hooks/use-indicators";

const indicators = {
  week: { start: "2026-12-01", end: "2026-12-07" },
  salesCents: 18452300,
  previousSalesCents: 16210000,
  overdueCustomers: 9,
  atRiskCustomers: 12,
  lastSuccessfulSyncAt: "2026-12-06T14:02:00.000Z",
  riskCalculatedAt: "2026-12-01T09:00:00.000Z",
};

describe("useIndicators", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps fresh indicators when cache write fails", async () => {
    const setItem = jest
      .spyOn(AsyncStorage, "setItem")
      .mockRejectedValueOnce(new Error("Storage failure."));
    const request = async <T,>(): Promise<T> => indicators as T;

    try {
      const { result } = await renderHook(() =>
        useIndicators({ request, canRequest: true, sample: false }),
      );
      await waitFor(() => expect(setItem).toHaveBeenCalled());
      await expect(setItem.mock.results[0]?.value).rejects.toThrow(
        "Storage failure.",
      );
      await waitFor(() => expect(result.current.fresh).toEqual(indicators));
      expect(setItem).toHaveBeenCalled();
      expect(result.current.failure).toBeUndefined();
    } finally {
      setItem.mockRestore();
    }
  });
});
