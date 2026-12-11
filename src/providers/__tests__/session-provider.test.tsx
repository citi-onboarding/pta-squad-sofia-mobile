import * as SplashScreen from "expo-splash-screen";
import { type ReactNode, useEffect } from "react";
import { Platform, Pressable, Text } from "react-native";

import { jsonResponse, mockFetch, type FakeResponse } from "@test/mocks/http";
import {
  act,
  fireEvent,
  renderWithProviders,
  screen,
  TEST_METRICS,
  waitFor,
} from "@test/render";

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

const fetchMock = mockFetch();
const savedToken = "fixture-saved-token";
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
const originalPlatform = Platform.OS;

function mount(onSession?: (value: ReturnType<typeof useSession>) => void) {
  function SessionProbe(): ReactNode {
    const session = useSession();
    const { status, retryRestoration } = session;
    useEffect(() => onSession?.(session), [session]);
    return (
      <>
        <Text>{status}</Text>
        {status === "authenticated" && <Text>Protected content</Text>}
        {(status === "offline" || status === "retryable") && (
          <Pressable
            accessibilityRole="button"
            onPress={() => void retryRestoration()}
          >
            <Text>Tentar novamente</Text>
          </Pressable>
        )}
      </>
    );
  }

  return renderWithProviders(
    <AppProviders initialMetrics={TEST_METRICS}>
      <SessionProbe />
    </AppProviders>,
  );
}

function deferredResponse() {
  let resolve!: (response: FakeResponse) => void;
  const pending = new Promise<FakeResponse>((complete) => {
    resolve = complete;
  });
  return { pending, resolve };
}

function requestBody(endpoint: string, refreshToken: string) {
  return [
    `${env.apiBaseUrl}/api/v1/auth/${endpoint}`,
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    }),
  ] as const;
}

beforeEach(async () => {
  Object.defineProperty(Platform, "OS", { value: "android" });
  await sessionStore.clearRefreshToken();
});

afterEach(() => {
  Object.defineProperty(Platform, "OS", { value: originalPlatform });
  jest.useRealTimers();
});

describe("startup session restoration", () => {
  it("opens signed out without making requests when there is no saved token", async () => {
    await mount();

    expect(await screen.findByText("signedOut")).toBeOnTheScreen();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("releases the splash while pending and grants access only after current-user verification", async () => {
    await sessionStore.setRefreshToken(savedToken);
    const verification = deferredResponse();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(issued))
      .mockReturnValueOnce(verification.pending);

    await mount();

    expect(screen.getByText("restoring")).toBeOnTheScreen();
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
    expect(screen.queryByText("signedOut")).toBeNull();
    expect(screen.queryByText("Protected content")).toBeNull();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      ...requestBody("refresh", savedToken),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${env.apiBaseUrl}/api/v1/auth/me`,
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: `Bearer ${issued.accessToken}`,
        }),
      }),
    );
    await expect(sessionStore.getRefreshToken()).resolves.toBe(
      issued.refreshToken,
    );

    await act(() => verification.resolve(jsonResponse(manager)));
    expect(await screen.findByText("Protected content")).toBeOnTheScreen();
  });

  it("clears the stored session when renewal responds with 401", async () => {
    await sessionStore.setRefreshToken(savedToken);
    fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 401 }));

    await mount();

    expect(await screen.findByText("expired")).toBeOnTheScreen();
    expect(screen.queryByText("Protected content")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
  });

  it.each(["android", "ios"])(
    "keeps the saved token when %s starts offline",
    async (platform) => {
      Object.defineProperty(Platform, "OS", { value: platform });
      await sessionStore.setRefreshToken(savedToken);
      fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));

      await mount();

      expect(await screen.findByText("offline")).toBeOnTheScreen();
      expect(
        screen.getByRole("button", { name: "Tentar novamente" }),
      ).toBeOnTheScreen();
      expect(screen.queryByText("Protected content")).toBeNull();
      await expect(sessionStore.getRefreshToken()).resolves.toBe(savedToken);
    },
  );

  it.each(["before rotation", "after rotation"])(
    "allows manual retry with the latest token after temporary failures %s",
    async (failurePoint) => {
      await sessionStore.setRefreshToken(savedToken);
      const retry = deferredResponse();
      const afterRotation = failurePoint === "after rotation";
      if (afterRotation) fetchMock.mockResolvedValueOnce(jsonResponse(issued));
      fetchMock
        .mockResolvedValueOnce(jsonResponse({}, { status: 503 }))
        .mockReturnValueOnce(retry.pending)
        .mockResolvedValueOnce(jsonResponse(issued))
        .mockResolvedValueOnce(jsonResponse(manager));

      await mount();

      expect(await screen.findByText("retryable")).toBeOnTheScreen();
      expect(screen.queryByText("Protected content")).toBeNull();
      const latest = afterRotation ? issued.refreshToken : savedToken;
      await expect(sessionStore.getRefreshToken()).resolves.toBe(latest);

      const callsBeforeRetry = afterRotation ? 2 : 1;
      const button = screen.getByRole("button", { name: "Tentar novamente" });
      await act(async () => {
        await fireEvent.press(button);
        await fireEvent.press(button);
      });
      expect(screen.getByText("restoring")).toBeOnTheScreen();
      expect(fetchMock).toHaveBeenCalledTimes(callsBeforeRetry + 1);
      expect(fetchMock).toHaveBeenLastCalledWith(
        ...requestBody("refresh", latest),
      );

      await act(() => retry.resolve(jsonResponse({}, { status: 503 })));
      expect(await screen.findByText("retryable")).toBeOnTheScreen();
      await fireEvent.press(
        screen.getByRole("button", { name: "Tentar novamente" }),
      );
      expect(await screen.findByText("Protected content")).toBeOnTheScreen();
    },
  );

  it("bounds an unresponsive response body and preserves the saved token", async () => {
    jest.useFakeTimers();
    await sessionStore.setRefreshToken(savedToken);
    fetchMock.mockImplementationOnce(
      async (_url: string, options: { signal: AbortSignal }) => ({
        ...jsonResponse(issued),
        text: () =>
          new Promise<string>((_resolve, reject) => {
            options.signal.addEventListener(
              "abort",
              () => {
                reject(
                  Object.assign(new Error("aborted"), { name: "AbortError" }),
                );
              },
              { once: true },
            );
          }),
      }),
    );

    await mount();
    expect(screen.getByText("restoring")).toBeOnTheScreen();
    expect(SplashScreen.hideAsync).toHaveBeenCalled();

    await act(async () => jest.advanceTimersByTimeAsync(15_000));

    expect(screen.getByText("retryable")).toBeOnTheScreen();
    expect(screen.queryByText("Protected content")).toBeNull();
    await expect(sessionStore.getRefreshToken()).resolves.toBe(savedToken);
  });

  it.each([
    ["refresh", "SELLER"],
    ["me", "FINANCE"],
    ["me", "ADMIN"],
  ])(
    "rejects role %s / %s and revokes the issued refresh token",
    async (operation, role) => {
      await sessionStore.setRefreshToken(savedToken);
      const ineligible = { ...manager, role };
      fetchMock.mockResolvedValueOnce(
        jsonResponse(
          operation === "refresh" ? { ...issued, user: ineligible } : issued,
        ),
      );
      if (operation === "me")
        fetchMock.mockResolvedValueOnce(jsonResponse(ineligible));
      fetchMock.mockResolvedValueOnce(jsonResponse(null, { status: 204 }));

      await mount();

      expect(await screen.findByText("restricted")).toBeOnTheScreen();
      expect(screen.queryByText("Protected content")).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(operation === "refresh" ? 2 : 3);
      expect(fetchMock).toHaveBeenLastCalledWith(
        ...requestBody("logout", issued.refreshToken),
      );
      await waitFor(async () =>
        expect(await sessionStore.getRefreshToken()).toBeNull(),
      );
    },
  );
});

const renewed = {
  ...issued,
  accessToken: "fixture-renewed-access",
  refreshToken: "fixture-renewed-refresh",
};
const firstPath = "/api/v1/protected/first";
const secondPath = "/api/v1/protected/second";

async function startManagerSession(
  onSession?: (value: ReturnType<typeof useSession>) => void,
) {
  await sessionStore.setRefreshToken(savedToken);
  fetchMock
    .mockResolvedValueOnce(jsonResponse(issued))
    .mockResolvedValueOnce(jsonResponse(manager));
  await mount((session) => {
    currentRequest = session.request;
    onSession?.(session);
  });
  expect(await screen.findByText("Protected content")).toBeOnTheScreen();
  fetchMock.mockClear();
}

let currentRequest: ReturnType<typeof useSession>["request"];

function requestProtected(path: string) {
  return currentRequest(path);
}

function protectedRequest(path: string, token: string) {
  return [
    `${env.apiBaseUrl}${path}`,
    expect.objectContaining({
      method: "GET",
      headers: expect.objectContaining({ Authorization: `Bearer ${token}` }),
    }),
  ] as const;
}

describe("on-demand session renewal", () => {
  it.each(["concurrent", "late old-token"])(
    "renews only once for %s refusals and retries each request with the rotated token",
    async (timing) => {
      await startManagerSession();
      const firstRefusal = deferredResponse();
      const secondRefusal = deferredResponse();
      const renewal = deferredResponse();
      const unauthorized = jsonResponse({}, { status: 401 });

      fetchMock
        .mockReturnValueOnce(firstRefusal.pending)
        .mockReturnValueOnce(secondRefusal.pending)
        .mockReturnValueOnce(renewal.pending)
        .mockResolvedValue(jsonResponse({ ok: true }));

      const first = requestProtected(firstPath);
      const second = requestProtected(secondPath);
      await act(() => firstRefusal.resolve(unauthorized));
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        ...requestBody("refresh", issued.refreshToken),
      );

      if (timing === "concurrent") {
        await act(() => secondRefusal.resolve(unauthorized));
        expect(fetchMock).toHaveBeenCalledTimes(3);
      }

      await act(async () => {
        renewal.resolve(jsonResponse(renewed));
        await first;
      });
      if (timing === "late old-token") {
        await act(() => secondRefusal.resolve(unauthorized));
      }
      await expect(second).resolves.toEqual({ ok: true });
      await expect(first).resolves.toEqual({ ok: true });
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        ...protectedRequest(firstPath, issued.accessToken),
      );
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        ...protectedRequest(secondPath, issued.accessToken),
      );
      expect(fetchMock).toHaveBeenCalledWith(
        ...protectedRequest(firstPath, renewed.accessToken),
      );
      expect(fetchMock).toHaveBeenCalledWith(
        ...protectedRequest(secondPath, renewed.accessToken),
      );
      expect(fetchMock).toHaveBeenCalledTimes(5);
      await expect(sessionStore.getRefreshToken()).resolves.toBe(
        renewed.refreshToken,
      );
    },
  );

  it("surfaces a replayed 401 without attempting a second renewal", async () => {
    await startManagerSession();
    const unauthorized = jsonResponse({}, { status: 401 });
    fetchMock
      .mockResolvedValueOnce(unauthorized)
      .mockResolvedValueOnce(jsonResponse(renewed))
      .mockResolvedValueOnce(unauthorized);

    await act(async () => {
      await expect(requestProtected(firstPath)).rejects.toMatchObject({
        status: 401,
      });
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await expect(sessionStore.getRefreshToken()).resolves.toBe(
      renewed.refreshToken,
    );
    expect(screen.getByText("Protected content")).toBeOnTheScreen();
  });

  it.each(["503", "connection failure", "timeout"])(
    "preserves the saved session and permits a later renewal after %s",
    async (failure) => {
      await startManagerSession();
      fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 401 }));
      if (failure === "503") {
        fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 503 }));
      } else {
        const error =
          failure === "timeout"
            ? Object.assign(new Error("aborted"), { name: "AbortError" })
            : new TypeError("Network request failed");
        fetchMock.mockRejectedValueOnce(error);
      }

      await act(async () => {
        await expect(requestProtected(firstPath)).rejects.toMatchObject({
          status: failure === "503" ? 503 : 0,
        });
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
      await expect(sessionStore.getRefreshToken()).resolves.toBe(
        issued.refreshToken,
      );
      expect(screen.getByText("Protected content")).toBeOnTheScreen();

      fetchMock
        .mockResolvedValueOnce(jsonResponse({}, { status: 401 }))
        .mockResolvedValueOnce(jsonResponse(renewed))
        .mockResolvedValueOnce(jsonResponse({ ok: true }));
      await act(async () => {
        await expect(requestProtected(secondPath)).resolves.toEqual({
          ok: true,
        });
      });
      expect(fetchMock).toHaveBeenNthCalledWith(
        4,
        ...requestBody("refresh", issued.refreshToken),
      );
    },
  );

  it("expires the session if renewal returns 401 and blocks later requests", async () => {
    await startManagerSession();
    fetchMock.mockResolvedValue(jsonResponse({}, { status: 401 }));
    const requestFromOldSession = currentRequest;

    await act(async () => {
      await expect(requestProtected(firstPath)).rejects.toMatchObject({
        status: 401,
      });
    });
    expect(screen.getByText("expired")).toBeOnTheScreen();
    expect(screen.queryByText("Protected content")).toBeNull();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
    await expect(requestFromOldSession(secondPath)).rejects.toBeInstanceOf(
      Error,
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("revokes the newly issued token and refuses replays if the manager loses access", async () => {
    await startManagerSession();
    fetchMock
      .mockResolvedValueOnce(jsonResponse({}, { status: 401 }))
      .mockResolvedValueOnce(
        jsonResponse({ ...renewed, user: { ...manager, role: "SELLER" } }),
      )
      .mockResolvedValueOnce(jsonResponse({}, { status: 503 }));
    const requestFromOldSession = currentRequest;

    await act(async () => {
      await expect(requestProtected(firstPath)).rejects.toBeInstanceOf(Error);
    });
    expect(screen.getByText("restricted")).toBeOnTheScreen();
    expect(screen.queryByText("Protected content")).toBeNull();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
    await expect(requestFromOldSession(secondPath)).rejects.toBeInstanceOf(
      Error,
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock).toHaveBeenLastCalledWith(
      ...requestBody("logout", renewed.refreshToken),
    );
  });

  it("blocks authenticated requests during offline restoration", async () => {
    await sessionStore.setRefreshToken(savedToken);
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));
    await mount((session) => {
      currentRequest = session.request;
    });
    expect(await screen.findByText("offline")).toBeOnTheScreen();

    await expect(requestProtected(firstPath)).rejects.toBeInstanceOf(Error);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(sessionStore.getRefreshToken()).resolves.toBe(savedToken);
  });

  it("never refreshes an idle session periodically", async () => {
    jest.useFakeTimers();
    await startManagerSession();
    await act(async () => jest.advanceTimersByTimeAsync(30 * 60_000));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects requests to an external origin without sending the access token", async () => {
    await startManagerSession();

    await expect(
      requestProtected("https://external.example.test/protected"),
    ).rejects.toBeInstanceOf(Error);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("sign-out during renewal", () => {
  let signOut: ReturnType<typeof useSession>["signOut"];

  async function beginSession() {
    await startManagerSession((session) => {
      signOut = session.signOut;
    });
  }

  it("clears immediately, revokes the late rotated token and rejects responses from the ended session", async () => {
    await beginSession();
    const renewal = deferredResponse();
    const oldRequest = deferredResponse();
    fetchMock
      .mockReturnValueOnce(oldRequest.pending)
      .mockResolvedValueOnce(jsonResponse({}, { status: 401 }))
      .mockReturnValueOnce(renewal.pending)
      .mockResolvedValueOnce(jsonResponse(null, { status: 204 }));

    const oldResult = requestProtected(secondPath).catch(
      (error: unknown) => error,
    );
    const renewingResult = requestProtected(firstPath).catch(
      (error: unknown) => error,
    );
    await waitFor(() =>
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        ...requestBody("refresh", issued.refreshToken),
      ),
    );

    await act(async () => signOut());
    expect(screen.getByText("signedOut")).toBeOnTheScreen();
    expect(screen.queryByText("Protected content")).toBeNull();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);

    await act(() => {
      renewal.resolve(jsonResponse(renewed));
      oldRequest.resolve(jsonResponse({ ok: true }));
    });
    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        ...requestBody("logout", renewed.refreshToken),
      ),
    );
    await expect(renewingResult).resolves.toBeInstanceOf(Error);
    await expect(oldResult).resolves.toBeInstanceOf(Error);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(screen.getByText("signedOut")).toBeOnTheScreen();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
  });

  it("uses the last known token by the renewal deadline and bounds the logout exchange", async () => {
    jest.useFakeTimers();
    await beginSession();
    const pendingSignals: AbortSignal[] = [];
    function hang(_url: string, options: { signal: AbortSignal }) {
      pendingSignals.push(options.signal);
      return new Promise<FakeResponse>(() => {});
    }

    fetchMock
      .mockResolvedValueOnce(jsonResponse({}, { status: 401 }))
      .mockImplementationOnce(hang)
      .mockImplementationOnce(hang);
    const requestResult = requestProtected(firstPath).catch(
      (error: unknown) => error,
    );
    await act(async () => jest.advanceTimersByTimeAsync(0));
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      ...requestBody("refresh", issued.refreshToken),
    );

    await act(async () => signOut());
    expect(screen.getByText("signedOut")).toBeOnTheScreen();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(async () => jest.advanceTimersByTimeAsync(15_000));
    expect(pendingSignals[0]?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      ...requestBody("logout", issued.refreshToken),
    );
    await expect(requestResult).resolves.toBeInstanceOf(Error);

    await act(async () => jest.advanceTimersByTimeAsync(15_000));
    expect(pendingSignals[1]?.aborted).toBe(true);
    expect(screen.getByText("signedOut")).toBeOnTheScreen();
    await expect(sessionStore.getRefreshToken()).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

// Session regression tests drive the real provider through the storage and HTTP boundaries.
const storageBoundary = jest.requireMock<{
  setItemAsync: jest.Mock;
  deleteItemAsync: jest.Mock;
}>("expo-secure-store");

describe("S3-18 refresh token persistence", () => {
  it("verifies the restored manager and keeps the rotated token after a write failure", async () => {
    await sessionStore.setRefreshToken(savedToken);
    storageBoundary.setItemAsync.mockRejectedValueOnce(
      new Error("Write failed"),
    );
    fetchMock
      .mockResolvedValueOnce(jsonResponse(issued))
      .mockResolvedValueOnce(jsonResponse(manager));
    let session!: ReturnType<typeof useSession>;
    await mount((value) => {
      session = value;
    });

    expect(session.status).toBe("authenticated");
    fetchMock.mockResolvedValue(jsonResponse(null, { status: 204 }));
    await act(() => session.signOut());
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        ...requestBody("logout", issued.refreshToken),
      ),
    );
  });

  it("replays with the rotated credentials when renewal cannot persist them", async () => {
    await startManagerSession();
    storageBoundary.setItemAsync.mockRejectedValueOnce(
      new Error("Write failed"),
    );
    fetchMock
      .mockResolvedValueOnce(jsonResponse({}, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse(renewed))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    let result: unknown;
    await act(async () => {
      result = await requestProtected(firstPath).catch(
        (error: unknown) => error,
      );
    });
    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenLastCalledWith(
      ...protectedRequest(firstPath, renewed.accessToken),
    );
    fetchMock
      .mockResolvedValueOnce(jsonResponse({}, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse(renewed))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    await act(async () => {
      await requestProtected(secondPath);
    });
    expect(fetchMock).toHaveBeenCalledWith(
      ...requestBody("refresh", renewed.refreshToken),
    );
  });

  it("keeps the issued manager session when the login token cannot be persisted", async () => {
    let session!: ReturnType<typeof useSession>;
    await mount((value) => {
      session = value;
    });
    storageBoundary.setItemAsync.mockRejectedValueOnce(
      new Error("Write failed"),
    );
    fetchMock.mockResolvedValueOnce(jsonResponse(issued));
    await act(async () => {
      await session.submitSignIn(manager.email, "fixture-password");
    });

    expect(session.status).toBe("authenticated");
    fetchMock.mockResolvedValue(jsonResponse(null, { status: 204 }));
    await act(() => session.signOut());
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        ...requestBody("logout", issued.refreshToken),
      ),
    );
  });
});

describe("S3-18 session cleanup races", () => {
  it.each([
    { end: "expiry", rejectsRemoval: false },
    { end: "role loss", rejectsRemoval: false },
    { end: "expiry", rejectsRemoval: true },
    { end: "sign-out", rejectsRemoval: false },
  ])(
    "coordinates login with $end when removal fails: $rejectsRemoval",
    async ({ end, rejectsRemoval }) => {
      let session!: ReturnType<typeof useSession>;
      await startManagerSession((value) => {
        session = value;
      });
      let release!: () => void;
      const removal = new Promise<void>((resolve) => {
        release = resolve;
      });
      const remove = storageBoundary.deleteItemAsync.getMockImplementation()!;
      const deleteCalls = storageBoundary.deleteItemAsync.mock.calls.length;
      storageBoundary.deleteItemAsync.mockImplementationOnce(
        async (key: string) => {
          await removal;
          if (rejectsRemoval) throw new Error("Removal failed");
          await remove(key);
        },
      );
      const loginPath = `${env.apiBaseUrl}/api/v1/auth/login`;
      const loginCalls = () =>
        fetchMock.mock.calls.filter(([url]) => url === loginPath).length;
      fetchMock.mockImplementation(async (url: string) => {
        if (url === loginPath) return jsonResponse(renewed);
        if (url.endsWith("/auth/logout"))
          return jsonResponse(null, { status: 204 });
        if (url.endsWith("/auth/refresh") && end === "role loss")
          return jsonResponse({
            ...renewed,
            user: { ...manager, role: "SELLER" },
          });
        return jsonResponse({}, { status: 401 });
      });

      let ending!: Promise<unknown>;
      let login!: Promise<boolean>;
      let callsBeforeRemoval!: number;
      try {
        await act(() => {
          ending = (
            end === "sign-out" ? session.signOut() : requestProtected(firstPath)
          ).catch((error: unknown) => error);
        });
        expect(storageBoundary.deleteItemAsync).toHaveBeenCalledTimes(
          deleteCalls + 1,
        );
        await act(() => {
          login = session.submitSignIn(manager.email, "fixture-password");
        });
        callsBeforeRemoval = loginCalls();
      } finally {
        await act(async () => {
          release();
          await ending;
          await login;
        });
      }

      expect(callsBeforeRemoval).toBe(0);
      expect(loginCalls()).toBe(rejectsRemoval ? 0 : 1);
      expect(session.status === "authenticated").toBe(!rejectsRemoval);
      if (!rejectsRemoval)
        await expect(sessionStore.getRefreshToken()).resolves.toBe(
          renewed.refreshToken,
        );
    },
  );
});
