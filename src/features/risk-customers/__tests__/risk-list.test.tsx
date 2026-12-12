import AsyncStorage from "@react-native-async-storage/async-storage";
import { ExpoRoot } from "expo-router";
import { getMockContext } from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";

import { jsonResponse, mockFetch, type FakeResponse } from "@test/mocks/http";
import {
  act,
  fireEvent,
  renderWithProviders,
  screen,
  within,
} from "@test/render";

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
const first = {
  customerCode: "C0099",
  customerName: "Construtora Maracatu Ltda",
  sellerName: "Patrícia Lins",
  band: "HIGH",
  reason: "Sem compras há 74 dias; antes comprava a cada 20",
  segment: "Segmento oculto",
};
const second = {
  customerCode: "C0001",
  customerName: "Obras Capibaribe SA",
  sellerName: null,
  band: "MEDIUM",
  reason: "Atrasos mais frequentes",
};
const list = {
  calculatedAt: "2026-12-01T09:00:00.000Z",
  items: [first, second],
};
const offline =
  "Sem conexão. A lista de clientes em risco precisa de internet.";

type Reply = () => Promise<FakeResponse>;
const ok =
  (body: unknown): Reply =>
  async () =>
    jsonResponse(body);
const fail: Reply = async () => jsonResponse({}, { status: 500 });
const down: Reply = async () => {
  throw new TypeError("Network request failed");
};

let risk: Reply;

const riskCalls = () =>
  fetchMock.mock.calls.filter(([url]) =>
    String(url).endsWith("/api/v1/risk/customers"),
  ).length;

async function open() {
  await sessionStore.setRefreshToken("fixture-saved-token");
  return renderWithProviders(
    <ExpoRoot
      context={getMockContext("./src/app")}
      location={new URL("/clientes-em-risco", "https://app.example.test")}
    />,
  );
}

async function setOnline(online: boolean) {
  await act(async () => {
    mockNetwork.online = online;
    mockNetwork.listeners.forEach((listener) => listener(online));
  });
}

beforeEach(async () => {
  mockNetwork.online = true;
  risk = ok(list);
  fetchMock.mockImplementation((url: string) => {
    if (url.endsWith("/auth/refresh")) return ok(issued)();
    if (url.endsWith("/auth/me")) return ok(manager)();
    if (url.endsWith("/risk/customers")) return risk();
    return fail();
  });
  await AsyncStorage.clear();
  await sessionStore.clearRefreshToken();
});

describe("customers at risk", () => {
  it("shows the risk heading in the navy header and one calculation date in the list", async () => {
    await open();

    await screen.findByText(first.customerName);
    const content = within(screen.getByTestId("risk-list"));
    expect(
      content.getByRole("header", { name: "Clientes em risco" }),
    ).toBeOnTheScreen();
    const header = within(screen.getByTestId("manager-header"));
    const heading = header.getByRole("header", {
      name: "Clientes em risco",
    });
    expect(heading).toHaveStyle({ color: colors["on-primary"] });
    const calculated = content.getByText("Risco calculado em 01/12");
    const ordered = content.getAllByText(
      /Risco calculado em|Construtora Maracatu/,
    );
    expect(ordered.indexOf(calculated)).toBeLessThan(
      ordered.indexOf(content.getByText(first.customerName)),
    );
    expect(content.queryByText(/^Atualizado em /)).toBeNull();
    expect(
      content.queryByRole("tab", { name: "Clientes em risco" }),
    ).toBeNull();
  });

  it("groups the customer and severity in a rounded card above the details", async () => {
    await open();

    const card = await screen.findByTestId("risk-item-C0099");
    expect(card).toHaveStyle({
      backgroundColor: "#FFFFFF",
      borderRadius: 18,
      padding: 18,
    });
    const customer = within(card).getByText(first.customerName);
    const top = within(customer.parent!);
    expect(top.getByText("Alto")).toBeOnTheScreen();
    expect(top.queryByText(first.reason)).toBeNull();
    expect(within(card).getByText(first.reason)).toBeOnTheScreen();
    expect(within(card).getByText(first.sellerName)).toBeOnTheScreen();
  });

  it("lists the customers in the portal order with the calculation day", async () => {
    await open();

    expect(
      await screen.findByText("Risco calculado em 01/12"),
    ).toBeOnTheScreen();
    expect(
      screen.getAllByTestId(/^risk-item-/).map((item) => item.props.testID),
    ).toEqual(["risk-item-C0099", "risk-item-C0001"]);
    for (const text of [
      first.customerName,
      first.sellerName,
      first.reason,
      "Alto",
      second.customerName,
      "Sem vendedor",
      second.reason,
      "Médio",
    ]) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
    expect(screen.queryByText(first.segment)).toBeNull();
  });

  it("says that risk was never calculated, without a date", async () => {
    risk = ok({ calculatedAt: null, items: [] });
    await open();

    expect(
      await screen.findByText("Risco ainda não calculado"),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Risco calculado em/)).toBeNull();
    expect(screen.queryByText("Nenhum cliente em risco agora.")).toBeNull();
  });

  it("says that no customer is at risk", async () => {
    risk = ok({ ...list, items: [] });
    await open();

    expect(
      await screen.findByText("Nenhum cliente em risco agora."),
    ).toBeOnTheScreen();
  });

  it("shows a placeholder while the list is pending", async () => {
    let resolve!: (response: FakeResponse) => void;
    risk = () => new Promise((complete) => (resolve = complete));
    await open();

    expect(
      await screen.findByLabelText("Carregando clientes em risco"),
    ).toBeOnTheScreen();

    await act(async () => resolve(jsonResponse(list)));
    expect(screen.queryByLabelText("Carregando clientes em risco")).toBeNull();
  });

  it.each([
    ["the portal fails", fail],
    ["the payload is unexpected", ok({ items: "none" })],
  ])("offers a retry when %s", async (_case, reply) => {
    risk = reply;
    await open();

    expect(
      await screen.findByText(
        "Não foi possível carregar os clientes em risco.",
      ),
    ).toBeOnTheScreen();
    risk = ok(list);
    await fireEvent.press(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );

    expect(await screen.findByText(first.customerName)).toBeOnTheScreen();
    expect(riskCalls()).toBe(2);
  });

  it("removes the list offline and requests it again on return", async () => {
    await open();
    await screen.findByText(first.customerName);

    await setOnline(false);

    expect(screen.getByText(offline)).toBeOnTheScreen();
    expect(screen.queryByText(first.customerName)).toBeNull();

    await setOnline(true);

    expect(await screen.findByText(first.customerName)).toBeOnTheScreen();
    expect(riskCalls()).toBe(2);
  });

  it.each(["the device is offline", "the request cannot reach the portal"])(
    "explains that the list needs internet when %s",
    async (reason) => {
      if (reason === "the device is offline") mockNetwork.online = false;
      else risk = down;
      await open();

      expect(await screen.findByText(offline)).toBeOnTheScreen();
    },
  );

  it("requests the list again each time it is opened", async () => {
    await open();
    await screen.findByText(first.customerName);

    await fireEvent.press(screen.getByRole("tab", { name: "Início" }));
    await fireEvent.press(
      screen.getByRole("tab", { name: "Clientes em risco" }),
    );

    expect(await screen.findByText(first.customerName)).toBeOnTheScreen();
    expect(riskCalls()).toBe(2);
  });

  it("writes no part of the list to the device", async () => {
    await open();
    await screen.findByText(first.customerName);

    const keys = await AsyncStorage.getAllKeys();
    const stored = await Promise.all(
      keys.map((key) => AsyncStorage.getItem(key)),
    );
    const written = JSON.stringify([
      stored,
      jest.mocked(SecureStore.setItemAsync).mock.calls,
    ]);
    for (const item of list.items) {
      expect(written).not.toContain(item.customerName);
      expect(written).not.toContain(item.reason);
    }
  });
});
