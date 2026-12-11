import { Platform } from "react-native";

import { sessionStore } from "..";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const native = jest.requireMock<{
  getItemAsync: jest.Mock;
  setItemAsync: jest.Mock;
  deleteItemAsync: jest.Mock;
}>("expo-secure-store");

const originalPlatform = Platform.OS;
const originalStorage = Object.getOwnPropertyDescriptor(
  globalThis,
  "localStorage",
);
const firstToken = "fixture-refresh-token";
const rotatedToken = "fixture-rotated-token";

afterEach(() => {
  Object.defineProperty(Platform, "OS", { value: originalPlatform });
  if (originalStorage) {
    Object.defineProperty(globalThis, "localStorage", originalStorage);
  } else {
    Reflect.deleteProperty(globalThis, "localStorage");
  }
  jest.clearAllMocks();
});

describe.each(["android", "ios", "web"] as const)(
  "sessionStore on %s",
  (platform) => {
    const nativeValues = new Map<string, string>();
    const webValues = new Map<string, string>();
    const web = {
      getItem: jest.fn((key: string) => webValues.get(key) ?? null),
      setItem: jest.fn(
        (key: string, value: string) => void webValues.set(key, value),
      ),
      removeItem: jest.fn((key: string) => void webValues.delete(key)),
    };

    beforeEach(() => {
      nativeValues.clear();
      webValues.clear();
      Object.defineProperty(Platform, "OS", { value: platform });
      Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: web,
      });
      native.getItemAsync.mockImplementation(
        async (key: string) => nativeValues.get(key) ?? null,
      );
      native.setItemAsync.mockImplementation(
        async (key: string, value: string) => {
          nativeValues.set(key, value);
        },
      );
      native.deleteItemAsync.mockImplementation(async (key: string) => {
        nativeValues.delete(key);
      });
    });

    it("returns null when no refresh token is stored", async () => {
      await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
      expect(
        platform === "web" ? web.getItem : native.getItemAsync,
      ).toHaveBeenCalledTimes(1);
    });

    it("stores only the refresh token and replaces it under the same key after rotation", async () => {
      const selected = platform === "web" ? webValues : nativeValues;
      const other = platform === "web" ? nativeValues : webValues;

      await sessionStore.setRefreshToken(firstToken);
      await expect(sessionStore.getRefreshToken()).resolves.toBe(firstToken);
      expect([...selected.values()]).toEqual([firstToken]);
      const [key] = selected.keys();

      await sessionStore.setRefreshToken(rotatedToken);
      await expect(sessionStore.getRefreshToken()).resolves.toBe(rotatedToken);
      expect([...selected.entries()]).toEqual([[key, rotatedToken]]);
      expect(other.size).toBe(0);

      const unusedCalls =
        platform === "web"
          ? [native.getItemAsync, native.setItemAsync, native.deleteItemAsync]
          : [web.getItem, web.setItem, web.removeItem];
      for (const operation of unusedCalls) {
        expect(operation).not.toHaveBeenCalled();
      }
    });

    it("clears only the refresh token and can clear it again", async () => {
      const selected = platform === "web" ? webValues : nativeValues;
      selected.set("unrelated-entry", "keep");

      await sessionStore.setRefreshToken(firstToken);
      await sessionStore.clearRefreshToken();
      await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
      await sessionStore.clearRefreshToken();
      await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
      expect([...selected.entries()]).toEqual([["unrelated-entry", "keep"]]);
    });
  },
);

it("treats inaccessible web storage as an unavailable saved token", async () => {
  Object.defineProperty(Platform, "OS", { value: "web" });
  const blocked = jest.fn(() => {
    throw new Error("Storage access denied");
  });
  const browser = Object.create(globalThis);
  Object.defineProperty(browser, "localStorage", { get: blocked });
  const binding = jest.replaceProperty(globalThis, "globalThis", browser);
  try {
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
    expect(blocked).toHaveBeenCalledTimes(1);
  } finally {
    binding.restore();
  }
});
