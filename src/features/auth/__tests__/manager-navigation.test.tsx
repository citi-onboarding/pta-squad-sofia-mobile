import { ExpoRoot } from "expo-router";
import { getMockContext } from "expo-router/testing-library";
import { StyleSheet } from "react-native";

import { jsonResponse, mockFetch } from "@test/mocks/http";
import { fireEvent, renderWithProviders, screen, within } from "@test/render";

import { env } from "@/config/env";
import { sessionStore } from "@/services/session";
import { colors } from "@/styles/tokens";

jest.mock("@/styles/global.css", () => ({}));

jest.mock("expo-linking", () => ({
  ...jest.requireActual("expo-linking"),
  createURL: (path: string) => `distrilux://${path}`,
  resolveScheme: () => "distrilux",
}));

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

const fetchMock = mockFetch();
const restored = {
  accessToken: "fixture-access-token",
  accessTokenExpiresAt: "2026-12-08T12:15:00Z",
  refreshToken: "fixture-rotated-refresh-token",
  refreshTokenExpiresAt: "2026-12-15T12:00:00Z",
  user: {
    id: "c392f379-5290-4c4c-8cc8-007cd23c56fb",
    name: "Fixture Manager",
    email: "manager@example.test",
    role: "SALES_MANAGER",
  },
};

const indicators = {
  week: { start: "2026-12-01", end: "2026-12-07" },
  salesCents: 18452300,
  previousSalesCents: 16210000,
  overdueCustomers: 7,
  atRiskCustomers: 12,
  lastSuccessfulSyncAt: "2026-12-06T14:02:00.000Z",
  riskCalculatedAt: null,
};

function mount(path = "/") {
  return renderWithProviders(
    <ExpoRoot
      context={getMockContext("./src/app")}
      location={new URL(path, "https://app.example.test")}
    />,
  );
}

async function mountManager(path = "/") {
  await sessionStore.setRefreshToken("fixture-saved-refresh-token");
  fetchMock
    .mockResolvedValueOnce(jsonResponse(restored))
    .mockResolvedValueOnce(jsonResponse(restored.user))
    .mockResolvedValueOnce(jsonResponse(indicators));
  return mount(path);
}

async function openConfirmation() {
  await fireEvent.press(await screen.findByRole("button", { name: "Conta" }));
  await fireEvent.press(await screen.findByRole("button", { name: "Sair" }));
  expect(screen.getByText("Sair do app?")).toBeOnTheScreen();
  return within(screen.getByTestId("sign-out-confirmation"));
}

beforeEach(async () => {
  await sessionStore.clearRefreshToken();
});

describe("manager navigation and sign-out", () => {
  it.each(["/inicio", "/clientes-em-risco"])(
    "takes a signed-out visitor from %s to Entrar without mounting private content",
    async (path) => {
      await mount(path);

      expect(
        await screen.findByRole("button", { name: "Entrar" }),
      ).toBeOnTheScreen();
      expect(screen.queryByTestId("manager-home-scroll")).toBeNull();
      expect(screen.queryByTestId("risk-list")).toBeNull();
      expect(screen.queryAllByRole("tab")).toHaveLength(0);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("opens Início and offers only the two accessible tabs", async () => {
    await mountManager();

    expect(await screen.findByTestId("manager-home-scroll")).toBeOnTheScreen();
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    const risks = screen.getByRole("tab", { name: "Clientes em risco" });
    expect(risks).toHaveStyle({ minHeight: 44, minWidth: 44 });

    await fireEvent.press(risks);
    expect(await screen.findByTestId("risk-list")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("tab", { name: "Início" }));
    expect(await screen.findByTestId("manager-home-scroll")).toBeOnTheScreen();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    await expect(sessionStore.getRefreshToken()).resolves.toBe(
      restored.refreshToken,
    );
  });

  it("shows a navy active label and an orange icon on the white two-tab bar", async () => {
    await mountManager();
    const active = await screen.findByRole("tab", { name: "Início" });
    const inactive = screen.getByRole("tab", { name: "Clientes em risco" });

    expect(within(active).getByText("Início")).toHaveStyle({
      color: colors.primary,
    });
    expect(within(inactive).getByText("Clientes em risco")).toHaveStyle({
      color: colors.muted,
    });
    const iconColors = within(active)
      .queryAllByTestId("tab-icon")
      .map((icon) => StyleSheet.flatten(icon.props.style).color);
    expect(iconColors).toContain(colors.accent);
    let tabBar = active.parent;
    while (
      tabBar &&
      StyleSheet.flatten(tabBar.props.style)?.borderTopColor === undefined
    ) {
      tabBar = tabBar.parent;
    }
    expect(tabBar).toHaveStyle({
      backgroundColor: colors.surface,
      borderTopColor: colors.rule,
    });
    expect(active).toBeSelected();
    expect(screen.getAllByRole("tab")).toHaveLength(2);
  });

  it("shows the white circular account avatar with a full touch target", async () => {
    await mountManager();
    const account = await screen.findByRole("button", { name: "Conta" });
    expect(account).toHaveStyle({ minHeight: 44, minWidth: 44 });
    expect(account).toHaveStyle({
      backgroundColor: colors.surface,
      borderRadius: 999,
    });
  });

  it("opens the account menu before asking for sign-out confirmation", async () => {
    await mountManager();
    await fireEvent.press(await screen.findByRole("button", { name: "Conta" }));

    expect(screen.queryByTestId("sign-out-confirmation")).toBeNull();
    const exit = screen.getByRole("button", { name: "Sair" });
    expect(exit).toBeOnTheScreen();
    await fireEvent.press(exit);
    expect(
      screen.getByRole("dialog", { name: "Sair do app?" }),
    ).toBeOnTheScreen();
  });

  it("opens the protected risk link for a verified manager", async () => {
    await mountManager("/clientes-em-risco");

    expect(await screen.findByTestId("risk-list")).toBeOnTheScreen();
    expect(
      screen.getByRole("tab", { name: "Clientes em risco" }),
    ).toBeSelected();
  });

  it("keeps the session and sends no logout request when confirmation is cancelled", async () => {
    await mountManager();
    const dialog = await openConfirmation();

    const keep = dialog.getByRole("button", { name: "Continuar no app" });
    expect(keep).toHaveStyle({ minHeight: 44, minWidth: 44 });
    await fireEvent.press(keep);

    expect(screen.queryByText("Sair do app?")).toBeNull();
    expect(screen.getByTestId("manager-home-scroll")).toBeOnTheScreen();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await expect(sessionStore.getRefreshToken()).resolves.toBe(
      restored.refreshToken,
    );
  });

  it.each(["online", "offline"])(
    "clears the local session and returns to Entrar after %s confirmation",
    async (connectivity) => {
      const app = await mountManager();
      const dialog = await openConfirmation();
      if (connectivity === "offline") {
        fetchMock.mockRejectedValueOnce(
          new TypeError("Network request failed"),
        );
      } else {
        fetchMock.mockResolvedValueOnce(jsonResponse(null, { status: 204 }));
      }

      const exit = dialog.getByRole("button", { name: "Sair" });
      expect(exit).toHaveStyle({ minHeight: 44, minWidth: 44 });
      await fireEvent.press(exit);

      expect(
        await screen.findByRole("button", { name: "Entrar" }),
      ).toBeOnTheScreen();
      expect(screen.queryAllByRole("tab")).toHaveLength(0);
      await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
      expect(fetchMock).toHaveBeenLastCalledWith(
        `${env.apiBaseUrl}/api/v1/auth/logout`,
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ refreshToken: restored.refreshToken }),
        }),
      );

      if (connectivity === "offline") {
        await app.unmount();
        fetchMock.mockClear();
        await mount("/inicio");
        expect(
          await screen.findByRole("button", { name: "Entrar" }),
        ).toBeOnTheScreen();
        expect(screen.queryByTestId("manager-home-scroll")).toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
      }
    },
  );

  it("allows sign-out from the native offline home when a saved token exists", async () => {
    await sessionStore.setRefreshToken("fixture-saved-refresh-token");
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    await mount();
    expect(await screen.findByTestId("manager-home-scroll")).toBeOnTheScreen();
    expect(screen.getAllByRole("tab")).toHaveLength(2);

    const dialog = await openConfirmation();
    await fireEvent.press(dialog.getByRole("button", { name: "Sair" }));

    expect(
      await screen.findByRole("button", { name: "Entrar" }),
    ).toBeOnTheScreen();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
  });
});
