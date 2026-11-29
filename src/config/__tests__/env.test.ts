import type { Env } from "../env";

function loadEnv(): Env {
  jest.resetModules();
  return jest.requireActual<{ env: Env }>("../env").env;
}

describe("env", () => {
  const originalApiUrl = process.env.EXPO_PUBLIC_API_URL;

  afterEach(() => {
    if (originalApiUrl === undefined) {
      delete process.env.EXPO_PUBLIC_API_URL;
    } else {
      process.env.EXPO_PUBLIC_API_URL = originalApiUrl;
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
});
