import AsyncStorage from "@react-native-async-storage/async-storage";
import { ExpoRoot } from "expo-router";
import { getMockContext } from "expo-router/testing-library";

import { jsonResponse, mockFetch, type FakeResponse } from "@test/mocks/http";
import {
  act,
  fireEvent,
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "@test/render";

import { env } from "@/config/env";
import { sessionStore } from "@/services/session";
import { formatInstantDateTime } from "@/shared/utils";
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

const mockNetwork = {
  online: true,
  listeners: new Set<(online: boolean) => void>(),
};

jest.mock("@/shared/hooks/connectivity", () => ({
  connectivity: {
    subscribe: (listener: (online: boolean) => void) => {
      mockNetwork.listeners.add(listener);
      listener(mockNetwork.online);
      return () => mockNetwork.listeners.delete(listener);
    },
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
  riskCalculatedAt: "2026-12-01T09:00:00.000Z" as string | null,
};
const savedAt = "2026-11-19T17:02:00.000Z";
const offlineSaved = "Sem conexão · mostrando dados de 19/11, 14:02";
const offlineEmpty = "Sem conexão e sem dados salvos neste aparelho.";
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

type Reply = () => Promise<FakeResponse>;
const ok =
  (body: unknown): Reply =>
  async () =>
    jsonResponse(body);
const fail =
  (status: number): Reply =>
  async () =>
    jsonResponse({}, { status });
const down: Reply = async () => {
  throw new TypeError("Network request failed");
};

let portal: { refresh: Reply; indicators: Reply };

function deferred() {
  let resolve!: (response: FakeResponse) => void;
  const promise = new Promise<FakeResponse>((complete) => {
    resolve = complete;
  });
  return { reply: () => promise, resolve };
}

const calls = (path: string) =>
  fetchMock.mock.calls.filter(([url]) => String(url).endsWith(path)).length;
const indicatorCalls = () => calls("/api/v1/app/indicators");

async function saved() {
  const raw = await AsyncStorage.getItem(cacheKey);
  return raw === null ? null : JSON.parse(raw);
}

const seedCache = () =>
  AsyncStorage.setItem(cacheKey, JSON.stringify({ indicators, savedAt }));

async function open() {
  await sessionStore.setRefreshToken("fixture-saved-token");
  return renderWithProviders(
    <ExpoRoot
      context={getMockContext("./src/app")}
      location={new URL("/", "https://app.example.test")}
    />,
  );
}

async function openOffline() {
  mockNetwork.online = false;
  portal = { refresh: down, indicators: down };
  await open();
}

async function setOnline(online: boolean) {
  await act(async () => {
    mockNetwork.online = online;
    mockNetwork.listeners.forEach((listener) => listener(online));
  });
}

async function pull() {
  const scroll = await screen.findByTestId("manager-home-scroll");
  await act(async () => scroll.props.refreshControl.props.onRefresh());
}

const figure = (name: string) => within(screen.getByTestId(`figure-${name}`));

beforeEach(async () => {
  mockNetwork.online = true;
  env.useSampleIndicators = false;
  portal = { refresh: ok(issued), indicators: ok(indicators) };
  fetchMock.mockImplementation((url: string) => {
    if (url.endsWith("/auth/refresh")) return portal.refresh();
    if (url.endsWith("/auth/me")) return ok(manager)();
    if (url.endsWith("/app/indicators")) return portal.indicators();
    return Promise.resolve(jsonResponse(null, { status: 204 }));
  });
  await AsyncStorage.clear();
  await sessionStore.clearRefreshToken();
});

describe("weekly indicators", () => {
  it("groups the weekly heading and greeting with the white logo in the navy header", async () => {
    await open();

    await screen.findByText("R$ 184.523,00");
    const content = within(screen.getByTestId("manager-home-scroll"));
    const header = screen.getByTestId("manager-header");
    expect(header).toHaveStyle({ backgroundColor: colors.primary });
    const headerContent = within(header);
    expect(
      headerContent.getByRole("header", { name: "Esta semana" }),
    ).toHaveStyle({
      color: colors["on-primary"],
    });
    expect(headerContent.getByText("Olá, Fixture")).toBeOnTheScreen();
    const logo = headerContent.getByLabelText("DistriLux");
    expect(logo.props.resizeMode).toBe("contain");
    expect(logo).toHaveStyle({ tintColor: colors["on-primary"] });
    expect(
      headerContent.getByTestId("manager-header-accent", {
        includeHiddenElements: true,
      }),
    ).toHaveStyle({ backgroundColor: colors.accent });
    expect(content.queryByRole("tab", { name: "Início" })).toBeNull();
    const account = screen.getByRole("button", { name: "Conta" });
    expect(account).toHaveStyle({ minHeight: 44, minWidth: 44 });
    expect(content.getByRole("button", { name: "Conta" })).toBe(account);
    expect(
      content.getByRole("header", { name: "Esta semana" }),
    ).toBeOnTheScreen();
  });

  it("pairs the informational overdue card with the risk navigation card", async () => {
    await open();
    await screen.findByText("R$ 184.523,00");
    const pair = within(screen.getByTestId("customer-figures-row"));
    expect(screen.getByTestId("customer-figures-row")).toHaveStyle({
      flexDirection: "row",
    });
    expect(
      within(pair.getByTestId("figure-overdue")).queryByRole("button"),
    ).toBeNull();
    await fireEvent.press(
      pair.getByRole("button", { name: /Clientes em risco/ }),
    );
    const riskList = within(await screen.findByTestId("risk-list"));
    const riskHeader = within(riskList.getByTestId("manager-header"));
    expect(
      riskHeader.getByRole("header", { name: "Clientes em risco" }),
    ).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Início" })).toBeOnTheScreen();
  });

  it("announces a successful manual update independently of ERP synchronization", async () => {
    await open();
    await screen.findByText("R$ 184.523,00");
    expect(screen.queryByText(/Números atualizados às/)).toBeNull();
    await fireEvent.press(
      screen.getByRole("button", { name: /Arraste para baixo para atualizar/ }),
    );
    expect(
      await screen.findByText(/Números atualizados às \d{2}:\d{2}/),
    ).toBeOnTheScreen();
    expect(calls("/app/indicators")).toBe(2);
  });

  it("does not announce success when manual update fails", async () => {
    await open();
    await screen.findByText("R$ 184.523,00");
    portal.indicators = fail(503);
    await fireEvent.press(
      screen.getByRole("button", { name: /Arraste para baixo para atualizar/ }),
    );
    expect(
      await screen.findByText("Não foi possível atualizar os indicadores."),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Números atualizados às/)).toBeNull();
  });

  it("presents weekly sales in a rounded white card with tabular figures", async () => {
    await open();

    const value = await screen.findByText("R$ 184.523,00");
    const card = screen.getByTestId("weekly-sales-card");
    expect(card).toHaveStyle({
      backgroundColor: "#FFFFFF",
      borderRadius: 18,
      padding: 18,
    });
    expect(value).toHaveStyle({ fontVariant: ["tabular-nums"] });
    expect(figure("sales").getByText("Vendas da semana")).toBeOnTheScreen();
    const sales = within(card);
    expect(sales.getByText("Semana de 01/12 a 07/12")).toBeOnTheScreen();
    expect(sales.getByText(/▲ 13,8%/)).toBeOnTheScreen();
    const content = within(screen.getByTestId("manager-home-scroll"));
    const updated = content.getByText("Atualizado em 06/12, 11:02");
    const ordered = content.getAllByText(/Atualizado em|Vendas da semana/);
    expect(ordered.indexOf(updated)).toBeLessThan(
      ordered.indexOf(sales.getByText("Vendas da semana")),
    );
  });

  it("shows a placeholder while the first response is pending", async () => {
    const pending = deferred();
    portal.indicators = pending.reply;
    await open();

    expect(
      await screen.findByLabelText("Carregando indicadores"),
    ).toBeOnTheScreen();

    await act(async () => pending.resolve(jsonResponse(indicators)));
    expect(screen.queryByLabelText("Carregando indicadores")).toBeNull();
  });

  it("shows the numbers of the week and saves them", async () => {
    await open();

    expect(await screen.findByText("R$ 184.523,00")).toBeOnTheScreen();
    expect(figure("sales").getByText(/▲ 13,8%/)).toBeOnTheScreen();
    expect(figure("overdue").getByText("7")).toBeOnTheScreen();
    expect(figure("risk").getByText("12")).toBeOnTheScreen();
    expect(screen.getByText("Semana de 01/12 a 07/12")).toBeOnTheScreen();
    expect(screen.getByText("Atualizado em 06/12, 11:02")).toBeOnTheScreen();
    await waitFor(async () =>
      expect(await saved()).toMatchObject({ indicators }),
    );
  });

  it("shows no number for a risk never calculated nor a time never synced", async () => {
    portal.indicators = ok({
      ...indicators,
      atRiskCustomers: 0,
      lastSuccessfulSyncAt: null,
      riskCalculatedAt: null,
    });
    await open();

    expect(
      await screen.findByText("Risco ainda não calculado"),
    ).toBeOnTheScreen();
    expect(figure("risk").queryByText("0")).toBeNull();
    expect(screen.getByText("Atualizado em —")).toBeOnTheScreen();
  });

  it.each([
    ["the portal fails", fail(500)],
    ["the payload is unexpected", ok({ salesCents: "1" })],
  ])("offers a retry when %s and nothing is saved", async (_case, reply) => {
    portal.indicators = reply;
    await open();

    expect(
      await screen.findByText("Não foi possível carregar os indicadores."),
    ).toBeOnTheScreen();
    portal.indicators = ok(indicators);
    await fireEvent.press(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );

    expect(await screen.findByText("R$ 184.523,00")).toBeOnTheScreen();
    expect(indicatorCalls()).toBe(2);
  });

  it("keeps the saved numbers when the portal fails online", async () => {
    await seedCache();
    portal.indicators = fail(500);
    await open();

    expect(
      await screen.findByText("Não foi possível atualizar os indicadores."),
    ).toBeOnTheScreen();
    expect(screen.getByText("R$ 184.523,00")).toBeOnTheScreen();
  });

  it("requests again and replaces the saved numbers on pull to refresh", async () => {
    await seedCache();
    await open();
    await screen.findByText("R$ 184.523,00");
    portal.indicators = ok({ ...indicators, overdueCustomers: 9 });

    await pull();

    expect(figure("overdue").getByText("9")).toBeOnTheScreen();
    expect(indicatorCalls()).toBe(2);
    await waitFor(async () => {
      const record = await saved();
      expect(record.indicators.overdueCustomers).toBe(9);
      expect(record.savedAt).not.toBe(savedAt);
    });
  });

  it("opens the customers at risk from the risk figure", async () => {
    await open();
    await screen.findByText("R$ 184.523,00");
    const card = screen.getByTestId("figure-risk");
    expect(card).toHaveStyle({ minHeight: 44, minWidth: 44 });
    expect(
      screen.getByRole("button", { name: "Clientes em risco: 12" }),
    ).toBeOnTheScreen();

    await fireEvent.press(card);

    expect(
      screen.getByRole("tab", { name: "Clientes em risco" }),
    ).toBeSelected();
  });

  it("neither shows nor saves a response that arrives after sign-out", async () => {
    const pending = deferred();
    portal.indicators = pending.reply;
    await open();
    await waitFor(() => expect(indicatorCalls()).toBe(1));

    await fireEvent.press(await screen.findByRole("button", { name: "Conta" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sair" }));
    const dialog = within(screen.getByTestId("sign-out-confirmation"));
    await fireEvent.press(dialog.getByRole("button", { name: "Sair" }));
    await act(async () => pending.resolve(jsonResponse(indicators)));

    expect(screen.queryByText("R$ 184.523,00")).toBeNull();
    await expect(saved()).resolves.toBeNull();
  });

  it("identifies sample data and neither requests nor saves it", async () => {
    env.useSampleIndicators = true;
    await open();

    expect(await screen.findByText("Dados de exemplo")).toBeOnTheScreen();
    expect(indicatorCalls()).toBe(0);
    await expect(saved()).resolves.toBeNull();
  });
});

describe("offline", () => {
  it("shows the saved time and numbers when the connection drops", async () => {
    await open();
    await screen.findByText("R$ 184.523,00");
    await waitFor(async () => expect(await saved()).not.toBeNull());
    const record = await saved();

    await setOnline(false);

    expect(
      screen.getByText(
        `Sem conexão · mostrando dados de ${formatInstantDateTime(record.savedAt)}`,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText("R$ 184.523,00")).toBeOnTheScreen();
  });

  it("treats a network failure as offline", async () => {
    await seedCache();
    portal.indicators = down;
    await open();

    expect(await screen.findByText(offlineSaved)).toBeOnTheScreen();
  });

  it("says that nothing is saved when the portal cannot be reached", async () => {
    portal.indicators = down;
    await open();

    expect(await screen.findByText(offlineEmpty)).toBeOnTheScreen();
  });

  it("keeps the saved data on pull to refresh without a connection", async () => {
    await seedCache();
    await open();
    await screen.findByText("R$ 184.523,00");
    await setOnline(false);
    await seedCache();
    const requested = indicatorCalls();

    await pull();

    expect(indicatorCalls()).toBe(requested);
    await expect(saved()).resolves.toEqual({ indicators, savedAt });
  });

  it("requests once when the connection returns to an open app", async () => {
    await open();
    await screen.findByText("R$ 184.523,00");
    await setOnline(false);

    await setOnline(true);

    await waitFor(() => expect(indicatorCalls()).toBe(2));
    expect(screen.queryByText(/Sem conexão/)).toBeNull();
  });

  it.each([
    ["with saved numbers", true, offlineSaved],
    ["with nothing saved", false, offlineEmpty],
  ])("starts the native app offline %s", async (_case, seeded, message) => {
    if (seeded) await seedCache();

    await openOffline();

    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(indicatorCalls()).toBe(0);
  });

  it("verifies the session on reconnection and requests current numbers", async () => {
    await seedCache();
    await openOffline();
    await screen.findByText(offlineSaved);
    portal = { refresh: ok(issued), indicators: ok(indicators) };

    await setOnline(true);

    await waitFor(() => expect(indicatorCalls()).toBe(1));
    expect(screen.queryByText(offlineSaved)).toBeNull();
    expect(calls("/auth/refresh")).toBe(2);
  });

  it("ends the session when verification is refused on reconnection", async () => {
    await seedCache();
    await openOffline();
    await screen.findByText(offlineSaved);
    portal.refresh = fail(401);

    await setOnline(true);

    expect(
      await screen.findByText("Sua sessão expirou. Entre de novo."),
    ).toBeOnTheScreen();
    await expect(saved()).resolves.toBeNull();
  });

  it("signs out even while the reconnection check is pending", async () => {
    await seedCache();
    await openOffline();
    await screen.findByText(offlineSaved);
    const pending = deferred();
    portal.refresh = pending.reply;
    await setOnline(true);

    await fireEvent.press(screen.getByRole("button", { name: "Conta" }));
    await fireEvent.press(screen.getByRole("button", { name: "Sair" }));
    const dialog = within(screen.getByTestId("sign-out-confirmation"));
    await fireEvent.press(dialog.getByRole("button", { name: "Sair" }));
    await act(async () => pending.resolve(jsonResponse(issued)));

    expect(
      await screen.findByRole("button", { name: "Entrar" }),
    ).toBeOnTheScreen();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
    await expect(saved()).resolves.toBeNull();
  });

  it("keeps the offline content when verification fails temporarily", async () => {
    await seedCache();
    await openOffline();
    await screen.findByText(offlineSaved);
    portal.refresh = fail(503);

    await setOnline(true);

    expect(calls("/auth/refresh")).toBe(2);
    expect(screen.getByText(offlineSaved)).toBeOnTheScreen();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });
});
