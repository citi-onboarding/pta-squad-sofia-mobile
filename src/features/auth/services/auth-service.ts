import { httpClient } from "@/services/http";

const roles = ["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"] as const;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const emailAddress = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const dateTime =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i;

export type AuthRole = (typeof roles)[number];

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
};

export type AuthSession = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: AuthUser;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRole(value: unknown): value is AuthRole {
  return roles.some((role) => role === value);
}

function parseUser(value: unknown): AuthUser {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !uuid.test(value.id) ||
    typeof value.name !== "string" ||
    typeof value.email !== "string" ||
    !emailAddress.test(value.email) ||
    !isRole(value.role)
  ) {
    throw new Error("Invalid portal user response.");
  }

  const { id, name, email, role } = value;
  return { id, name, email, role };
}

function isDateTime(value: unknown): value is string {
  return (
    typeof value === "string" &&
    dateTime.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

function parseSession(value: unknown): AuthSession {
  if (
    !isRecord(value) ||
    typeof value.accessToken !== "string" ||
    !value.accessToken ||
    !isDateTime(value.accessTokenExpiresAt) ||
    typeof value.refreshToken !== "string" ||
    !value.refreshToken ||
    !isDateTime(value.refreshTokenExpiresAt)
  ) {
    throw new Error("Invalid portal session response.");
  }

  const {
    accessToken,
    accessTokenExpiresAt,
    refreshToken,
    refreshTokenExpiresAt,
  } = value;
  return {
    accessToken,
    accessTokenExpiresAt,
    refreshToken,
    refreshTokenExpiresAt,
    user: parseUser(value.user),
  };
}

export const authService = {
  async login(email: string, password: string): Promise<AuthSession> {
    const response = await httpClient.post<unknown>("/api/v1/auth/login", {
      email: email.trim().toLowerCase(),
      password,
    });
    return parseSession(response);
  },

  async refresh(refreshToken: string): Promise<AuthSession> {
    const response = await httpClient.post<unknown>("/api/v1/auth/refresh", {
      refreshToken,
    });
    return parseSession(response);
  },

  async me(accessToken: string): Promise<AuthUser> {
    const response = await httpClient.get<unknown>("/api/v1/auth/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return parseUser(response);
  },

  async logout(refreshToken: string): Promise<void> {
    await httpClient.post<unknown>("/api/v1/auth/logout", { refreshToken });
  },
};
