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

  it.each([
    ["a development build enables it", true, "true", true],
    ["the option is unset", true, undefined, false],
    ["a production build has the option set", false, "true", false],
  ])("uses sample data only when %s", (_case, dev, option, expected) => {
    const globals = globalThis as unknown as { __DEV__: boolean };
    const originalDev = globals.__DEV__;
    globals.__DEV__ = dev;
    if (option === undefined) delete process.env.EXPO_PUBLIC_USE_SAMPLE_DATA;
    else process.env.EXPO_PUBLIC_USE_SAMPLE_DATA = option;

    try {
      expect(loadEnv().useSampleIndicators).toBe(expected);
    } finally {
      globals.__DEV__ = originalDev;
      delete process.env.EXPO_PUBLIC_USE_SAMPLE_DATA;
    }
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
