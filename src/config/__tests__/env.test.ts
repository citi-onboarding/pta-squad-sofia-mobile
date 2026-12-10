import type { Env } from "../env";

function loadEnv(): Env {
  jest.resetModules();
  return jest.requireActual<{ env: Env }>("../env").env;
}

describe("env", () => {
  const originalApiUrl = process.env.EXPO_PUBLIC_API_URL;
  const originalEnvironment = process.env.EXPO_PUBLIC_ENV;

  afterEach(() => {
    if (originalApiUrl === undefined) {
      delete process.env.EXPO_PUBLIC_API_URL;
    } else {
      process.env.EXPO_PUBLIC_API_URL = originalApiUrl;
    }
    if (originalEnvironment === undefined) {
      delete process.env.EXPO_PUBLIC_ENV;
    } else {
      process.env.EXPO_PUBLIC_ENV = originalEnvironment;
    }
    jest.resetModules();
  });

  it("falls back to the local portal API when EXPO_PUBLIC_API_URL is unset", () => {
    delete process.env.EXPO_PUBLIC_API_URL;

    expect(loadEnv().apiBaseUrl).toBe("http://localhost:3001");
  });

  it("uses EXPO_PUBLIC_API_URL when it is set", () => {
    process.env.EXPO_PUBLIC_API_URL = "http://10.0.2.2:3001";

    expect(loadEnv().apiBaseUrl).toBe("http://10.0.2.2:3001");
  });

  it("requires EXPO_PUBLIC_API_URL in production", () => {
    process.env.EXPO_PUBLIC_ENV = "production";
    delete process.env.EXPO_PUBLIC_API_URL;

    expect(() => loadEnv()).toThrow(
      "Missing required environment variable: EXPO_PUBLIC_API_URL.",
    );
  });

  it("rejects an HTTP API URL in production", () => {
    process.env.EXPO_PUBLIC_ENV = "production";
    process.env.EXPO_PUBLIC_API_URL = "http://api.example.com";

    expect(() => loadEnv()).toThrow("EXPO_PUBLIC_API_URL must use HTTPS.");
  });

  it("rejects an invalid API URL in production", () => {
    process.env.EXPO_PUBLIC_ENV = "production";
    process.env.EXPO_PUBLIC_API_URL = "not a URL";

    expect(() => loadEnv()).toThrow("EXPO_PUBLIC_API_URL must be a valid URL.");
  });

  it("accepts an HTTPS API URL in production", () => {
    process.env.EXPO_PUBLIC_ENV = "production";
    process.env.EXPO_PUBLIC_API_URL = "https://api.example.com";

    expect(loadEnv().apiBaseUrl).toBe("https://api.example.com");
  });
});
