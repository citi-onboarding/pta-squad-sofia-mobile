import * as SplashScreen from "expo-splash-screen";
import { AccessibilityInfo, Text } from "react-native";

import { jsonResponse, mockFetch, type FakeResponse } from "@test/mocks/http";
import {
  act,
  fireEvent,
  renderWithProviders,
  screen,
  TEST_METRICS,
} from "@test/render";

import Index from "@/app";
import { env } from "@/config/env";
import { AppProviders } from "@/providers";
import { useSession } from "@/providers/session-provider";
import { sessionStore } from "@/services/session";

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
const email = "manager@example.test";
const password = "fixture-password";
const refusal = "E-mail ou senha incorretos";
const waitMessage = "Muitas tentativas. Aguarde 15 minutos e tente de novo.";
const offline = "Sem conexão. Confira a internet e tente de novo.";
const restricted = "O app é só da gerência. Use o portal no computador.";
const loginUrl = `${env.apiBaseUrl}/api/v1/auth/login`;
const issued = {
  accessToken: "fixture-access-token",
  accessTokenExpiresAt: "2026-12-08T12:15:00Z",
  refreshToken: "fixture-refresh-token",
  refreshTokenExpiresAt: "2026-12-15T12:00:00Z",
  user: {
    id: "c392f379-5290-4c4c-8cc8-007cd23c56fb",
    name: "Fixture Manager",
    email,
    role: "SALES_MANAGER",
  },
};

function SessionStatus() {
  return <Text testID="session-status">{useSession().status}</Text>;
}

function mount() {
  return renderWithProviders(
    <AppProviders initialMetrics={TEST_METRICS}>
      <Index />
      <SessionStatus />
    </AppProviders>,
  );
}

function enterButton() {
  return screen.getByRole("button", { name: "Entrar" });
}

async function fillCredentials(address = email) {
  await fireEvent.changeText(
    await screen.findByLabelText("E-mail", {}, { timeout: 250 }),
    address,
  );
  await fireEvent.changeText(screen.getByLabelText("Senha"), password);
}

async function refuseLogin() {
  fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 401 }));
  await fireEvent.press(enterButton());
}

async function refuseFourTimes() {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await refuseLogin();
    expect(screen.getByText(refusal)).toBeOnTheScreen();
  }
}

const status = () => screen.getByTestId("session-status");

describe("recorded manager opening", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockResolvedValue(false);
  });

  afterEach(() => jest.restoreAllMocks());

  const skip = () => screen.queryByRole("button", { name: "Pular" });
  const advance = (ms: number) =>
    act(async () => jest.advanceTimersByTimeAsync(ms));

  it("presents the brand before revealing the form at the end of the opening", async () => {
    await mount();
    expect(screen.getByLabelText("DistriLux")).toBeOnTheScreen();
    expect(skip()).toBeOnTheScreen();
    expect(screen.queryByLabelText("Senha")).toBeNull();
    await advance(1250);
    expect(skip()).toBeOnTheScreen();
    expect(screen.queryByLabelText("Senha")).toBeNull();
    await advance(1300);
    expect(skip()).toBeNull();
    expect(screen.getByLabelText("Senha")).toBeOnTheScreen();
  });

  it("skips immediately and keeps the form available during edits and submission", async () => {
    await mount();
    await fireEvent.press(screen.getByRole("button", { name: "Pular" }));
    expect(skip()).toBeNull();
    await fireEvent.changeText(screen.getByLabelText(/E-mail/i), email);
    await fireEvent.changeText(screen.getByLabelText("Senha"), password);
    fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 401 }));
    await fireEvent.press(screen.getByText("Entrar no portal"));
    expect(screen.getByRole("alert")).toHaveTextContent(refusal);
    expect(skip()).toBeNull();
    await advance(2600);
    expect(screen.getByLabelText("Senha")).toHaveProp("value", password);
  });

  it("opens the stationary form immediately with reduced motion", async () => {
    jest
      .mocked(AccessibilityInfo.isReduceMotionEnabled)
      .mockResolvedValue(true);
    await mount();
    expect(skip()).toBeNull();
    expect(screen.getByLabelText("Senha")).toBeOnTheScreen();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("offers the recorded work email, portal action and password visibility control", async () => {
    jest
      .mocked(AccessibilityInfo.isReduceMotionEnabled)
      .mockResolvedValue(true);
    await mount();
    expect(screen.getByText("E-mail de trabalho")).toBeOnTheScreen();
    expect(screen.getByText("Entrar no portal")).toBeOnTheScreen();
    const field = () => screen.getByLabelText("Senha");
    expect(field().props.autoFocus).not.toBe(true);
    await fireEvent.changeText(field(), password);
    await fireEvent.press(screen.getByRole("button", { name: /Mostrar/i }));
    expect(field().props.secureTextEntry).toBeFalsy();
    expect(field()).toHaveProp("value", password);
    await fireEvent.press(screen.getByRole("button", { name: /Ocultar/i }));
    expect(field()).toHaveProp("secureTextEntry", true);
  });

  it("restores a verified manager without advancing the opening clock", async () => {
    await sessionStore.setRefreshToken(issued.refreshToken);
    fetchMock.mockImplementation(async (url: string) =>
      jsonResponse(url.endsWith("/refresh") ? issued : issued.user),
    );
    await mount();
    expect(status()).toHaveTextContent("authenticated");
    expect(skip()).toBeNull();
  });
});

beforeEach(async () => {
  await sessionStore.clearRefreshToken();
  fetchMock.mockResolvedValue(jsonResponse({ status: "ok" }));
});

afterEach(() => jest.useRealTimers());

describe("manager sign-in entry", () => {
  it("shows the static phone crop with no initial focus or health request", async () => {
    await mount();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
    const getArtwork = () =>
      screen.getByTestId("sign-in-artwork", { includeHiddenElements: true });
    const artwork = getArtwork();
    expect(artwork).toHaveProp("minX", -83);
    expect(artwork).toHaveProp("minY", 34);
    expect(artwork).toHaveProp("vbWidth", 700);
    expect(artwork).toHaveProp("vbHeight", 700);
    const readPaths = () =>
      getArtwork()
        .queryAll((node) => typeof node.props.d === "string")
        .map((node) => node.props.d);
    const restingPaths = readPaths();
    expect(restingPaths.length).toBeGreaterThan(0);

    const emailField = await screen.findByLabelText("E-mail");
    const passwordField = screen.getByLabelText("Senha");
    expect(emailField.props.autoFocus).not.toBe(true);
    expect(passwordField.props.autoFocus).not.toBe(true);
    expect(passwordField).toHaveProp("secureTextEntry", true);
    expect(enterButton()).toHaveStyle({ minWidth: 44, minHeight: 44 });

    await fillCredentials();
    expect(readPaths()).toEqual(restingPaths);
  });

  it("keeps Entrar accessible and submits only once while the request is pending", async () => {
    await mount();
    await fillCredentials();
    let resolve!: (response: FakeResponse) => void;
    fetchMock.mockReturnValueOnce(
      new Promise<FakeResponse>((complete) => {
        resolve = complete;
      }),
    );

    await fireEvent.press(enterButton());
    expect(enterButton()).toBeBusy();
    expect(enterButton()).toBeDisabled();
    await fireEvent.press(enterButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      loginUrl,
      expect.objectContaining({ method: "POST" }),
    );
    expect(status()).not.toHaveTextContent("authenticated");

    await act(() => resolve(jsonResponse(issued)));
    expect(status()).toHaveTextContent("authenticated");
    await expect(sessionStore.getRefreshToken()).resolves.toBe(
      issued.refreshToken,
    );
  });

  it("shows a generic first refusal and estimates a wait only on the fifth normalized refusal", async () => {
    await mount();
    await fillCredentials("  MANAGER@EXAMPLE.TEST  ");
    await refuseFourTimes();
    await fillCredentials(email);
    await refuseLogin();
    expect(screen.getByRole("alert")).toHaveTextContent(waitMessage);
    expect(enterButton()).not.toBeDisabled();

    await refuseLogin();
    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(fetchMock).toHaveBeenLastCalledWith(
      loginUrl,
      expect.objectContaining({ body: JSON.stringify({ email, password }) }),
    );
  });

  it("clears the estimate 15 minutes after the fifth refusal without extending it", async () => {
    jest.useFakeTimers({ now: new Date("2026-12-08T12:00:00Z") });
    await mount();
    await fillCredentials();
    await refuseFourTimes();
    await refuseLogin();
    expect(screen.getByText(waitMessage)).toBeOnTheScreen();

    await act(async () => jest.advanceTimersByTimeAsync(14 * 60_000));
    await refuseLogin();
    expect(screen.getByText(waitMessage)).toBeOnTheScreen();

    await act(async () => jest.advanceTimersByTimeAsync(60_000));
    expect(screen.queryByText(waitMessage)).toBeNull();
    await refuseLogin();
    expect(screen.getByText(refusal)).toBeOnTheScreen();
  });

  it.each(["connection", "timeout", "server"])(
    "does not count a temporary %s failure or another address as a refusal for the first address",
    async (failure) => {
      await mount();
      await fillCredentials();
      await refuseFourTimes();
      if (failure === "server") {
        fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 503 }));
      } else {
        fetchMock.mockRejectedValueOnce(
          failure === "timeout"
            ? Object.assign(new Error("aborted"), { name: "AbortError" })
            : new TypeError("Network request failed"),
        );
      }
      await fireEvent.press(enterButton());
      expect(screen.getByRole("alert")).not.toHaveTextContent(refusal);
      expect(screen.queryByText(waitMessage)).toBeNull();
      expect(status()).toHaveTextContent("signedOut");
      if (failure === "connection")
        expect(screen.getByText(offline)).toBeOnTheScreen();

      await fillCredentials("other@example.test");
      await refuseLogin();
      expect(screen.getByText(refusal)).toBeOnTheScreen();
      await fillCredentials();
      await refuseLogin();
      expect(screen.getByText(waitMessage)).toBeOnTheScreen();
    },
  );

  it("starts a new provider lifetime without the previous refusal count", async () => {
    const app = await mount();
    await fillCredentials();
    await refuseFourTimes();
    await app.unmount();

    await mount();
    await fillCredentials();
    await refuseLogin();
    expect(screen.getByText(refusal)).toBeOnTheScreen();
    expect(screen.queryByText(waitMessage)).toBeNull();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
  });

  it.each(["SELLER", "FINANCE", "ADMIN"])(
    "denies %s, revokes the issued token and clears earlier refusals after credential success",
    async (role) => {
      await mount();
      await fillCredentials();
      await refuseFourTimes();
      await refuseLogin();
      expect(screen.getByText(waitMessage)).toBeOnTheScreen();
      fetchMock
        .mockResolvedValueOnce(
          jsonResponse({ ...issued, user: { ...issued.user, role } }),
        )
        .mockResolvedValueOnce(jsonResponse(null, { status: 204 }));

      await fireEvent.press(enterButton());
      expect(await screen.findByText(restricted)).toBeOnTheScreen();
      expect(status()).toHaveTextContent("restricted");
      expect(screen.queryByRole("button", { name: "Entrar" })).toBeNull();
      expect(fetchMock).toHaveBeenLastCalledWith(
        `${env.apiBaseUrl}/api/v1/auth/logout`,
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ refreshToken: issued.refreshToken }),
        }),
      );
      await expect(sessionStore.getRefreshToken()).resolves.toBeNull();

      const exit = screen.getByRole("button", { name: "Sair" });
      expect(exit).toHaveStyle({ minWidth: 44, minHeight: 44 });
      await fireEvent.press(exit);
      await fillCredentials();
      await refuseLogin();
      expect(screen.getByText(refusal)).toBeOnTheScreen();
      expect(screen.queryByText(waitMessage)).toBeNull();
    },
  );

  it("shows the access denial after restoring an ineligible saved session", async () => {
    await sessionStore.setRefreshToken("fixture-saved-token");
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith("/api/v1/auth/refresh")) {
        return jsonResponse({
          ...issued,
          user: { ...issued.user, role: "FINANCE" },
        });
      }
      if (url.endsWith("/api/v1/auth/logout")) {
        return jsonResponse(null, { status: 204 });
      }
      return jsonResponse({ status: "ok" });
    });

    await mount();

    expect(
      await screen.findByText(restricted, {}, { timeout: 250 }),
    ).toBeOnTheScreen();
    expect(status()).toHaveTextContent("restricted");
    expect(screen.getByRole("button", { name: "Sair" })).toBeOnTheScreen();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
  });
});
