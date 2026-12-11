import { ExpoRoot } from "expo-router";
import { getMockContext } from "expo-router/testing-library";
import { StyleSheet } from "react-native";

import { jsonResponse, mockFetch } from "@test/mocks/http";
import {
  act,
  fireEvent,
  renderWithProviders,
  screen,
  within,
} from "@test/render";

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

  it("opens Início and offers the three accessible tabs", async () => {
    await mountManager();

    expect(await screen.findByTestId("manager-home-scroll")).toBeOnTheScreen();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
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

  it("shows a navy active label and an orange icon on the white three-tab bar", async () => {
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
    expect(screen.getAllByRole("tab")).toHaveLength(3);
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
    expect(screen.getAllByRole("tab")).toHaveLength(3);

    const dialog = await openConfirmation();
    await fireEvent.press(dialog.getByRole("button", { name: "Sair" }));

    expect(
      await screen.findByRole("button", { name: "Entrar" }),
    ).toBeOnTheScreen();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
  });
});

const mockNoticeSource = jest.fn();
// External source seam only. Its fixture models presentation data, not an HTTP payload.
jest.mock("@/services/manager-notices", () => ({
  loadManagerNotices: (...args: unknown[]) => mockNoticeSource(...args),
}));

describe("US-017 manager notices", () => {
  const titles = [
    "Contrato próximo",
    "Contrato vencido",
    "Pedido aguardando financeiro",
  ];
  const items = titles.map((title, i) => ({
    id: String(i),
    title,
    customer: "Cliente fictício",
    unread: true,
    severityLabel: [
      "Avisar até 02/12",
      "Prazo de aviso vencido",
      "Com o financeiro há mais de 1 dia útil",
    ][i],
    detail:
      i === 2 ? "A decisão ocorre pelo portal." : "Fim da vigência em 31/01.",
  }));
  beforeEach(() => mockNoticeSource.mockReset());
  it("opens the same snapshot from Home and the bell tab", async () => {
    mockNoticeSource.mockResolvedValue({
      items,
      newCount: 3,
      summary: titles[0],
    });
    await mountManager();
    await screen.findByText("Vendas da semana");
    const home = within(screen.getByTestId("manager-home-scroll"));
    const labels = home.getAllByText(/Avisos novos|Vendas da semana/i);
    expect(labels[0]).toHaveTextContent(/Avisos novos/i);
    expect(home.getByText(titles[0])).toBeOnTheScreen();
    const card = home.getByRole("button", { name: /Avisos novos.*3/i });
    await fireEvent.press(card);
    for (const item of items) {
      expect(await screen.findByText(item.title)).toBeOnTheScreen();
      expect(screen.getByText(item.severityLabel)).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByRole("tab", { name: "Início" }));
    await fireEvent.press(screen.getByRole("tab", { name: /Avisos.*3/ }));
    expect(await screen.findByText(items[2].detail)).toBeOnTheScreen();
  });

  it.each(["loading", "error", "empty", "offline"] as const)(
    "shows the %s state",
    async (state) => {
      if (state === "loading")
        mockNoticeSource.mockReturnValue(new Promise(() => {}));
      if (state === "error")
        mockNoticeSource.mockRejectedValue(new Error("Source unavailable"));
      if (state === "offline")
        mockNoticeSource.mockRejectedValue(
          new TypeError("Network request failed"),
        );
      if (state === "empty")
        mockNoticeSource.mockResolvedValue({ items: [], newCount: 0 });
      await mountManager();
      await screen.findByText("Vendas da semana");
      if (state === "empty")
        expect(await screen.findByText("Sem avisos novos")).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole("tab", { name: /Avisos/ }));
      expect(
        await screen.findByText(
          {
            loading: /Carregando avisos/i,
            error: /carregar os avisos/i,
            empty: /Nenhum aviso/i,
            offline: /conexão/i,
          }[state],
        ),
      ).toBeOnTheScreen();
    },
  );

  it("discards the notice snapshot after sign-out", async () => {
    mockNoticeSource.mockResolvedValue({
      items,
      newCount: 3,
      summary: titles[0],
    });
    const app = await mountManager();
    expect(await screen.findByText(titles[0])).toBeOnTheScreen();
    const dialog = await openConfirmation();
    fetchMock.mockResolvedValueOnce(jsonResponse(null, { status: 204 }));
    await fireEvent.press(dialog.getByRole("button", { name: "Sair" }));
    expect(
      await screen.findByRole("button", { name: "Entrar" }),
    ).toBeOnTheScreen();
    await app.unmount();
    mockNoticeSource.mockResolvedValue({ items: [], newCount: 0 });
    await mountManager();
    expect(await screen.findByText("Sem avisos novos")).toBeOnTheScreen();
    expect(screen.queryByText(titles[0])).toBeNull();
  });
});

describe("US-017 contracts integration", () => {
  const path = "/api/v1/contracts";
  const codes = [
    "NOTICE_DUE",
    "NOTICE_OVERDUE",
    "ON_TRACK",
    "EXPIRED",
    "AUTO_RENEWED",
  ];
  const contracts = codes.map((code, index) => ({
    id: `c392f379-5290-4c4c-8cc8-007cd23c56f${10 + index}`,
    number: `TEST-${index}`,
    customerCode: `C${index}`,
    customerName: index === 1 ? null : "Fixture Customer",
    startDate: "2020-01-01",
    endDate: "2021-12-31",
    noticeDeadline: "2020-12-01",
    noticeDays: 30,
    autoRenewal: false,
    renewedTimes: 0,
    situation: { code, label: code },
    amendments: [],
    paymentTerms: null,
    minMonthlyVolumeCents: null,
  }));
  function arrange(
    read = () => Promise.resolve(jsonResponse({ items: contracts })),
  ) {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith(path)) return read();
      if (url.endsWith("/auth/refresh")) return jsonResponse(restored);
      if (url.endsWith("/auth/me")) return jsonResponse(restored.user);
      if (url.endsWith("/auth/logout"))
        return jsonResponse(null, { status: 204 });
      return jsonResponse(indicators);
    });
    return sessionStore.setRefreshToken("fixture-saved-refresh-token");
  }
  beforeEach(() => {
    mockNoticeSource.mockImplementation(
      jest.requireActual("@/services/manager-notices").loadManagerNotices,
    );
  });
  afterEach(() => mockNoticeSource.mockReset());

  it("uses one authenticated, unpaginated GET and trusts the two active classifications", async () => {
    await arrange();
    await mount();
    await screen.findByRole("button", { name: /Avisos ativos.*2/i });
    const calls = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes(path),
    );
    expect(calls).toHaveLength(1);
    expect(calls[0][0]).toBe(`${env.apiBaseUrl}${path}`);
    expect(new Headers(calls[0][1]?.headers).get("Authorization")).toBe(
      "Bearer fixture-access-token",
    );
    await fireEvent.press(
      screen.getByRole("tab", { name: /Avisos.*2.*ativos/i }),
    );
    expect(await screen.findByText(/TEST-0/)).toBeOnTheScreen();
    expect(screen.getByText(/TEST-1/)).toBeOnTheScreen();
    expect(
      screen.queryByText(/TEST-[234]|Não lido|Marcar como tratado/),
    ).toBeNull();
  });

  it("updates the shared count and list when the manager consults again", async () => {
    const read = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse({ items: contracts }))
      .mockResolvedValueOnce(jsonResponse({ items: [] }));
    await arrange(read);
    await mount();
    await fireEvent.press(
      await screen.findByRole("button", { name: /Avisos ativos.*2/i }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: /Atualizar avisos/i }),
    );
    expect(await screen.findByText(/Nenhum aviso/i)).toBeOnTheScreen();
    expect(screen.queryByRole("tab", { name: /Avisos.*2/i })).toBeNull();
    await fireEvent.press(screen.getByRole("tab", { name: "Início" }));
    expect(await screen.findByText("Sem avisos ativos")).toBeOnTheScreen();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it.each(["malformed", "http"])(
    "reports %s responses as errors rather than zero",
    async (kind) => {
      const read = jest.fn().mockResolvedValue(
        kind === "http"
          ? jsonResponse({}, { status: 503 })
          : jsonResponse({
              items: [{ ...contracts[0], noticeDeadline: "invalid" }],
            }),
      );
      await arrange(read);
      await mount();
      await fireEvent.press(await screen.findByRole("tab", { name: "Avisos" }));
      expect(
        await screen.findByText(/Não foi possível carregar os avisos/),
      ).toBeOnTheScreen();
      expect(screen.queryByText("Sem avisos ativos")).toBeNull();
      expect(read).toHaveBeenCalledTimes(1);
    },
  );

  it("discards an outstanding response on logout and does not query while signed out", async () => {
    let finish!: (value: ReturnType<typeof jsonResponse>) => void;
    const read = jest.fn(
      () =>
        new Promise<ReturnType<typeof jsonResponse>>((resolve) => {
          finish = resolve;
        }),
    );
    await arrange(read);
    await mount();
    await screen.findByText("Vendas da semana");
    expect(read).toHaveBeenCalledTimes(1);
    const dialog = await openConfirmation();
    await fireEvent.press(dialog.getByRole("button", { name: "Sair" }));
    await screen.findByRole("button", { name: "Entrar" });
    await act(async () => finish(jsonResponse({ items: contracts })));
    expect(screen.queryByText(/TEST-0/)).toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("does not request contracts when the saved session opens offline", async () => {
    await sessionStore.setRefreshToken("fixture-saved-refresh-token");
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    await mount();
    await fireEvent.press(await screen.findByRole("tab", { name: "Avisos" }));
    expect(
      await screen.findByText(/Os avisos precisam de internet/),
    ).toBeOnTheScreen();
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).includes(path)),
    ).toBe(false);
  });
});
