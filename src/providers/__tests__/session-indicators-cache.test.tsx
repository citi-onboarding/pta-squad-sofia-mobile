import * as SecureStore from "expo-secure-store";
import { useEffect } from "react";
import { Platform, Text } from "react-native";

import { jsonResponse, mockFetch } from "@test/mocks/http";
import { act, renderWithProviders, screen, TEST_METRICS } from "@test/render";

import { indicatorsCache } from "@/features/manager-home";
import { indicatorsStorage } from "@/features/manager-home/indicators-storage";
import { env } from "@/config/env";
import { sessionStore } from "@/services/session";

import { AppProviders } from "../app-providers";
import { useSession } from "../session-provider";

jest.mock("expo-font", () => ({
  useFonts: jest.fn().mockReturnValue([true, null]),
}));

jest.mock("expo-secure-store", () => {
  const values = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => values.get(key) ?? null),
    setItemAsync: jest.fn(
      async (key: string, value: string) => void values.set(key, value),
    ),
    deleteItemAsync: jest.fn(async (key: string) => void values.delete(key)),
  };
});

const mockDevice = new Map<string, string>();

jest.mock("@/features/manager-home/indicators-storage", () => ({
  indicatorsStorage: {
    getItem: jest.fn(async (key: string) => mockDevice.get(key) ?? null),
    setItem: jest.fn(
      async (key: string, value: string) => void mockDevice.set(key, value),
    ),
    removeItem: jest.fn(async (key: string) => void mockDevice.delete(key)),
  },
}));

const fetchMock = mockFetch();
const cacheKey = "distrilux.indicators";
const indicators = {
  week: { start: "2026-12-01", end: "2026-12-07" },
  salesCents: 18452300,
  previousSalesCents: 16210000,
  overdueCustomers: 7,
  atRiskCustomers: 12,
  lastSuccessfulSyncAt: "2026-12-06T14:02:00.000Z",
  riskCalculatedAt: null,
};
const manager = {
  id: "c392f379-5290-4c4c-8cc8-007cd23c56fb",
  name: "Fixture Manager",
  email: "manager@example.test",
  role: "SALES_MANAGER",
};
const issued = {
  accessToken: "fixture-access-token",
  accessTokenExpiresAt: "2026-12-08T12:15:00Z",
  refreshToken: "fixture-rotated-token",
  refreshTokenExpiresAt: "2026-12-15T12:00:00Z",
  user: manager,
};
const seller = { ...issued, user: { ...manager, role: "SELLER" } };
const unauthorized = () => jsonResponse({}, { status: 401 });
const originalPlatform = Platform.OS;

let session: ReturnType<typeof useSession>;

function SessionProbe() {
  const value = useSession();
  useEffect(() => {
    session = value;
  }, [value]);
  return <Text>{value.status}</Text>;
}

function mount() {
  return renderWithProviders(
    <AppProviders initialMetrics={TEST_METRICS}>
      <SessionProbe />
    </AppProviders>,
  );
}

function seedCache() {
  mockDevice.set(
    cacheKey,
    JSON.stringify({ indicators, savedAt: "2026-11-19T17:02:00.000Z" }),
  );
}

async function startManagerSession() {
  await sessionStore.setRefreshToken("fixture-saved-token");
  fetchMock
    .mockResolvedValueOnce(jsonResponse(issued))
    .mockResolvedValueOnce(jsonResponse(manager));
  await mount();
  await screen.findByText("authenticated");
  fetchMock.mockClear();
}

const logoutRequest = [
  `${env.apiBaseUrl}/api/v1/auth/logout`,
  expect.objectContaining({
    body: JSON.stringify({ refreshToken: issued.refreshToken }),
  }),
] as const;

const endings = [
  [
    "sign-out",
    "signedOut",
    async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse(null, { status: 204 }));
      await session.signOut();
    },
  ],
  [
    "a refused renewal",
    "expired",
    async () => {
      fetchMock
        .mockResolvedValueOnce(unauthorized())
        .mockResolvedValueOnce(unauthorized());
      await session.request("/api/v1/app/indicators").catch(() => {});
    },
  ],
  [
    "a lost manager role",
    "restricted",
    async () => {
      fetchMock
        .mockResolvedValueOnce(unauthorized())
        .mockResolvedValueOnce(jsonResponse(seller))
        .mockResolvedValueOnce(jsonResponse(null, { status: 204 }));
      await session.request("/api/v1/app/indicators").catch(() => {});
    },
  ],
] as const;

beforeEach(async () => {
  Object.defineProperty(Platform, "OS", { value: "android" });
  mockDevice.clear();
  await sessionStore.clearRefreshToken();
});

afterEach(() => {
  Object.defineProperty(Platform, "OS", { value: originalPlatform });
});

describe("saved indicators and the session", () => {
  it.each(endings)(
    "leaves nothing after %s and refuses a late response",
    async (_case, status, end) => {
      await startManagerSession();
      const scope = indicatorsCache.scope();
      await indicatorsCache.save(indicators, scope);
      expect(mockDevice.has(cacheKey)).toBe(true);

      await act(end);
      await indicatorsCache.save(indicators, scope);

      expect(screen.getByText(status)).toBeOnTheScreen();
      expect(mockDevice.has(cacheKey)).toBe(false);
    },
  );

  it.each([
    ["the renewal is refused", "expired", [unauthorized()]],
    [
      "the user is no longer a manager",
      "restricted",
      [jsonResponse(seller), jsonResponse(null, { status: 204 })],
    ],
  ])("removes them at startup when %s", async (_case, status, responses) => {
    seedCache();
    await sessionStore.setRefreshToken("fixture-saved-token");
    responses.forEach((response) => fetchMock.mockResolvedValueOnce(response));

    await mount();

    expect(await screen.findByText(status)).toBeOnTheScreen();
    expect(mockDevice.has(cacheKey)).toBe(false);
  });

  it("removes leftovers before accepting a new sign-in", async () => {
    await mount();
    await screen.findByText("signedOut");
    seedCache();
    fetchMock.mockResolvedValueOnce(jsonResponse(issued));

    await act(async () => {
      await session.submitSignIn(manager.email, "fixture-password");
    });

    expect(screen.getByText("authenticated")).toBeOnTheScreen();
    expect(mockDevice.has(cacheKey)).toBe(false);
  });

  it("blocks a new sign-in when leftovers cannot be removed", async () => {
    await mount();
    await screen.findByText("signedOut");
    seedCache();
    jest
      .mocked(indicatorsStorage.removeItem)
      .mockRejectedValueOnce(new Error("Storage failure."));
    fetchMock.mockResolvedValueOnce(jsonResponse(issued));

    let accepted: boolean | undefined;
    await act(async () => {
      accepted = await session.submitSignIn(manager.email, "fixture-password");
    });

    expect(accepted).toBe(false);
    expect(screen.getByText("signedOut")).toBeOnTheScreen();
    expect(session.signInFeedback).toBe(
      "Não foi possível entrar. Tente novamente.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
  });

  it("still removes them and revokes when the token cannot be removed", async () => {
    await startManagerSession();
    seedCache();
    jest
      .mocked(SecureStore.deleteItemAsync)
      .mockRejectedValueOnce(new Error("Storage failure."));
    fetchMock.mockResolvedValueOnce(jsonResponse(null, { status: 204 }));

    await act(async () => {
      await session.signOut().catch(() => {});
    });

    expect(screen.getByText("signedOut")).toBeOnTheScreen();
    expect(mockDevice.has(cacheKey)).toBe(false);
    expect(fetchMock).toHaveBeenCalledWith(...logoutRequest);
  });

  it("still removes them and the token when the token cannot be read", async () => {
    await sessionStore.setRefreshToken("fixture-saved-token");
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));
    await mount();
    await screen.findByText("offline");
    seedCache();
    jest
      .mocked(SecureStore.getItemAsync)
      .mockRejectedValueOnce(new Error("Storage failure."));

    await act(async () => {
      await session.signOut().catch(() => {});
    });

    expect(screen.getByText("signedOut")).toBeOnTheScreen();
    expect(mockDevice.has(cacheKey)).toBe(false);
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
  });

  it("still removes the token and revokes when they cannot be removed", async () => {
    await startManagerSession();
    jest
      .mocked(indicatorsStorage.removeItem)
      .mockRejectedValueOnce(new Error("Storage failure."));
    fetchMock.mockResolvedValueOnce(jsonResponse(null, { status: 204 }));

    await act(async () => {
      await session.signOut().catch(() => {});
    });

    expect(indicatorsStorage.removeItem).toHaveBeenCalledWith(cacheKey);
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(...logoutRequest);
  });
});
