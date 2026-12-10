import { jsonResponse, mockFetch } from "@test/mocks/http";

import { env } from "@/config/env";
import { httpClient } from "@/services/http";

import { authService } from "..";

const fetchMock = mockFetch();
const user = {
  id: "c392f379-5290-4c4c-8cc8-007cd23c56fb",
  name: "Fixture Manager",
  email: "manager@example.test",
  role: "SALES_MANAGER",
};
const session = {
  accessToken: "fixture-access-token",
  accessTokenExpiresAt: "2026-12-08T12:15:00Z",
  refreshToken: "fixture-refresh-token",
  refreshTokenExpiresAt: "2026-12-15T12:00:00Z",
  user,
};
const password = "  fixture Password  ";
const previousToken = "fixture-previous-refresh-token";

function expectPost(endpoint: string, body: object) {
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(
    `${env.apiBaseUrl}/api/v1/auth/${endpoint}`,
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify(body),
      headers: expect.objectContaining({ "Content-Type": "application/json" }),
    }),
  );
}

afterEach(() => jest.restoreAllMocks());

describe("authService", () => {
  it("normalizes the login email and sends the original password through the HTTP client", async () => {
    const post = jest.spyOn(httpClient, "post");
    fetchMock.mockResolvedValueOnce(jsonResponse(session));

    await expect(
      authService.login("  MANAGER@EXAMPLE.TEST  ", password),
    ).resolves.toEqual(session);
    expect(post).toHaveBeenCalledTimes(1);
    expectPost("login", { email: user.email, password });
  });

  it("exchanges the refresh token for the rotated session", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(session));

    await expect(authService.refresh(previousToken)).resolves.toEqual(session);
    expectPost("refresh", { refreshToken: previousToken });
  });

  it("gets the current user with the bearer access token", async () => {
    const get = jest.spyOn(httpClient, "get");
    fetchMock.mockResolvedValueOnce(jsonResponse(user));

    await expect(authService.me(session.accessToken)).resolves.toEqual(user);
    expect(get).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${env.apiBaseUrl}/api/v1/auth/me`,
      expect.objectContaining({
        method: "GET",
        body: undefined,
        headers: expect.objectContaining({
          Authorization: `Bearer ${session.accessToken}`,
        }),
      }),
    );
  });

  it("revokes the refresh token without reading the body of a 204", async () => {
    const text = jest.fn(() => {
      throw new Error("A 204 response has no body");
    });
    fetchMock.mockResolvedValueOnce({
      ...jsonResponse(null, { status: 204 }),
      text,
    });

    await authService.logout(session.refreshToken);
    expectPost("logout", { refreshToken: session.refreshToken });
    expect(text).not.toHaveBeenCalled();
  });

  it.each(["SELLER", "FINANCE", "ADMIN"])(
    "returns the valid portal role %s for the caller to evaluate",
    async (role) => {
      const issuedSession = { ...session, user: { ...user, role } };
      fetchMock.mockResolvedValueOnce(jsonResponse(issuedSession));

      await expect(authService.login(user.email, password)).resolves.toEqual(
        issuedSession,
      );
    },
  );

  it.each([
    ["login", { ...session, accessToken: "" }],
    ["login", { ...session, user: null }],
    ["refresh", { ...session, refreshToken: undefined }],
    ["refresh", { ...session, refreshTokenExpiresAt: "invalid" }],
    ["me", { ...user, role: "UNKNOWN" }],
    ["me", { ...user, id: 42 }],
  ] as const)(
    "rejects an invalid %s response %#",
    async (operation, payload) => {
      fetchMock.mockResolvedValueOnce(jsonResponse(payload));
      const request = {
        login: () => authService.login(user.email, password),
        refresh: () => authService.refresh(previousToken),
        me: () => authService.me(session.accessToken),
      };

      await expect(request[operation]()).rejects.toBeInstanceOf(Error);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["login", "refresh"] as const)(
    "preserves a 401 refusal from %s",
    async (operation) => {
      fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 401 }));

      await expect(
        operation === "login"
          ? authService.login(user.email, password)
          : authService.refresh(previousToken),
      ).rejects.toMatchObject({ status: 401 });
    },
  );

  it("preserves the server status for a temporary 503", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 503 }));

    await expect(authService.refresh(previousToken)).rejects.toMatchObject({
      status: 503,
    });
  });

  it.each([
    ["network failure", new TypeError("Network request failed")],
    ["timeout", Object.assign(new Error("aborted"), { name: "AbortError" })],
  ])("reports status 0 for a %s", async (_scenario, failure) => {
    fetchMock.mockRejectedValueOnce(failure);

    await expect(authService.login(user.email, password)).rejects.toMatchObject(
      {
        status: 0,
      },
    );
  });

  it("keeps credentials and runtime tokens out of logs on success and failure", async () => {
    const logs = (
      ["log", "info", "debug", "warn", "error", "trace"] as const
    ).map((method) => jest.spyOn(console, method).mockImplementation(() => {}));
    fetchMock
      .mockResolvedValueOnce(jsonResponse(session))
      .mockResolvedValueOnce(jsonResponse(session))
      .mockResolvedValueOnce(jsonResponse(user))
      .mockResolvedValueOnce(jsonResponse(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse({ message: password }, { status: 401 }),
      );

    await authService.login(user.email, password);
    await authService.refresh(previousToken);
    await authService.me(session.accessToken);
    await authService.logout(session.refreshToken);
    await expect(authService.login(user.email, password)).rejects.toMatchObject(
      {
        status: 401,
      },
    );

    const output = JSON.stringify(logs.flatMap((log) => log.mock.calls));
    for (const value of [
      user.email,
      password.trim(),
      session.accessToken,
      session.refreshToken,
      previousToken,
    ]) {
      expect(output).not.toContain(value);
    }
  });
});
