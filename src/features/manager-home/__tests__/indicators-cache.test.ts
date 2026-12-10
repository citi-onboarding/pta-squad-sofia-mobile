import { createIndicatorsCache } from "../indicators-cache";

const key = "distrilux.indicators";
const indicators = {
  week: { start: "2026-12-01", end: "2026-12-07" },
  salesCents: 18452300,
  previousSalesCents: 16210000,
  overdueCustomers: 7,
  atRiskCustomers: 12,
  lastSuccessfulSyncAt: "2026-12-06T14:02:00.000Z",
  riskCalculatedAt: null,
};
const savedAt = "2026-11-19T17:02:00.000Z";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: jest.fn(async (name: string) => values.get(name) ?? null),
    setItem: jest.fn(async (name: string, value: string) => {
      values.set(name, value);
    }),
    removeItem: jest.fn(async (name: string) => {
      values.delete(name);
    }),
  };
}

const settle = () =>
  new Promise<void>((resolve) => setImmediate(() => resolve()));

function setup() {
  const storage = memoryStorage();
  return { storage, cache: createIndicatorsCache(storage) };
}

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ["setImmediate"], now: new Date(savedAt) });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("indicator cache", () => {
  it("stores only the aggregate fields and the saved time, under one key", async () => {
    const { storage, cache } = setup();
    const withCustomers = {
      ...indicators,
      customers: [{ customerName: "Fixture Customer" }],
    };

    await cache.save(withCustomers, cache.scope());

    expect([...storage.values.keys()]).toEqual([key]);
    expect(JSON.parse(storage.values.get(key) ?? "null")).toStrictEqual({
      indicators,
      savedAt,
    });
  });

  it("loads what was saved", async () => {
    const { cache } = setup();

    await cache.save(indicators, cache.scope());

    await expect(cache.load()).resolves.toStrictEqual({ indicators, savedAt });
  });

  it("propagates a storage write failure", async () => {
    const { storage, cache } = setup();
    storage.setItem.mockRejectedValueOnce(new Error("Storage failure."));

    await expect(cache.save(indicators, cache.scope())).rejects.toThrow(
      "Storage failure.",
    );
    expect(storage.setItem).toHaveBeenCalledWith(key, expect.any(String));
  });

  it.each([
    ["text that is not JSON", "{"],
    ["no indicators", JSON.stringify({ savedAt })],
    [
      "indicators out of shape",
      JSON.stringify({
        indicators: { ...indicators, salesCents: -1 },
        savedAt,
      }),
    ],
    ["no saved time", JSON.stringify({ indicators })],
    ["a malformed saved time", JSON.stringify({ indicators, savedAt: "now" })],
  ])("removes saved data with %s", async (_case, saved) => {
    const { storage, cache } = setup();
    storage.values.set(key, saved);

    await expect(cache.load()).resolves.toBeNull();

    expect(storage.values.has(key)).toBe(false);
  });

  it("ignores a response requested before the cache was cleared", async () => {
    const { storage, cache } = setup();
    const staleScope = cache.scope();
    await cache.save(indicators, staleScope);
    expect(storage.values.has(key)).toBe(true);

    await cache.clear();
    await cache.save(indicators, staleScope);

    expect(storage.values.has(key)).toBe(false);
  });

  it("leaves nothing behind when cleared while a save is in progress", async () => {
    const { storage, cache } = setup();
    let finishWrite!: () => void;
    storage.setItem.mockImplementationOnce(
      (name, value) =>
        new Promise<void>((resolve) => {
          finishWrite = () => {
            storage.values.set(name, value);
            resolve();
          };
        }),
    );

    const saving = cache.save(indicators, cache.scope());
    await settle();
    expect(storage.setItem).toHaveBeenCalledTimes(1);

    const clearing = cache.clear();
    await settle();
    finishWrite();
    await Promise.all([saving, clearing]);

    expect(storage.values.has(key)).toBe(false);
  });

  it("refuses older responses and keeps working when the removal fails", async () => {
    const { storage, cache } = setup();
    const staleScope = cache.scope();
    storage.removeItem.mockRejectedValueOnce(new Error("Storage failure."));

    await expect(cache.clear()).rejects.toThrow("Storage failure.");
    await cache.save(indicators, staleScope);
    expect(storage.values.has(key)).toBe(false);

    await cache.save(indicators, cache.scope());
    expect(storage.values.has(key)).toBe(true);
  });
});
