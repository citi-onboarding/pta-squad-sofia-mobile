import { env } from "@/config/env";

import { HttpError } from "./http-error";

/**
 * The project's HTTP client.
 *
 * This is the only place allowed to call `fetch` (rule R5). Concentrating it
 * here means base URL, timeout, serialization and error mapping are solved
 * once instead of being reimplemented in every feature.
 */

const DEFAULT_TIMEOUT_MS = 15_000;

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
};

/** A request function, so a feature can receive an authenticated one. */
export type HttpRequest = <T>(
  path: string,
  options?: RequestOptions,
) => Promise<T>;

function isAbsoluteHttpUrl(path: string): boolean {
  if (!/^https?:\/\//i.test(path)) return false;
  try {
    const { protocol, hostname } = new URL(path);
    return Boolean(hostname) && (protocol === "http:" || protocol === "https:");
  } catch {
    return false;
  }
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    headers = {},
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal,
  } = options;

  const controller = new AbortController();
  const url = isAbsoluteHttpUrl(path) ? path : `${env.apiBaseUrl}${path}`;

  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();

  let timeout: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    timeout = setTimeout(() => {
      const cause = new Error("Request deadline exceeded.");
      cause.name = "AbortError";
      reject(cause);
      abort();
    }, timeoutMs);
  });

  let result: { response: Response; payload: unknown };
  try {
    const exchange = fetch(url, {
      method,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).then(async (response) => ({
      response,
      payload: await parseBody(response),
    }));
    result = await Promise.race([exchange, deadline]);
  } catch (cause) {
    const aborted = cause instanceof Error && cause.name === "AbortError";
    throw new HttpError(
      0,
      aborted
        ? `Request to ${url} exceeded ${timeoutMs}ms.`
        : `Network failure while calling ${url}.`,
      cause,
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }

  const { response, payload } = result;

  if (!response.ok) {
    throw new HttpError(
      response.status,
      `${method} ${url} responded ${response.status}.`,
      payload,
    );
  }

  return payload as T;
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;

  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export const httpClient = {
  request,

  get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    request<T>(path, { ...options, method: "GET" }),

  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "POST", body }),

  put: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "PUT", body }),

  patch: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "PATCH", body }),

  delete: <T>(
    path: string,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => request<T>(path, { ...options, method: "DELETE" }),
};
