/**
 * Typed, centralized environment configuration.
 *
 * Variables prefixed with `EXPO_PUBLIC_` are inlined at build time and readable
 * inside the bundle: they are public by definition. Never put a secret here —
 * API keys, tokens and credentials belong on the backend.
 *
 * Declare the values in `.env` (not versioned) or in the EAS Build variables.
 */

export type Environment = "development" | "staging" | "production";

export type Env = {
  apiBaseUrl: string;
  environment: Environment;
  isProduction: boolean;
  useSampleIndicators: boolean;
};

export function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Define it in .env or in the EAS Build variables.`,
    );
  }
  return value;
}

const environment = (process.env.EXPO_PUBLIC_ENV ??
  "development") as Environment;
const isProduction = environment === "production";
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL;
const apiBaseUrl = isProduction
  ? required("EXPO_PUBLIC_API_URL", configuredApiUrl)
  : (configuredApiUrl ?? "http://localhost:3001");

if (isProduction) {
  let parsedApiUrl: URL;
  try {
    parsedApiUrl = new URL(apiBaseUrl);
  } catch {
    throw new Error("EXPO_PUBLIC_API_URL must be a valid URL.");
  }
  if (parsedApiUrl.protocol !== "https:") {
    throw new Error("EXPO_PUBLIC_API_URL must use HTTPS.");
  }
}

export const env: Env = {
  apiBaseUrl,
  environment,
  isProduction,
  // `__DEV__` too: EXPO_PUBLIC_ENV defaults to development if a build forgets it.
  useSampleIndicators:
    __DEV__ && process.env.EXPO_PUBLIC_USE_SAMPLE_DATA === "true",
};
