## Context

See proposal.md - Why. The mobile boilerplate already has an HTTP client
(`src/services/http`, the only place allowed to call `fetch`, rule R5) with a
15-second timeout and `HttpError` with `isNetworkError`. `src/config/env.ts`
reads `EXPO_PUBLIC_API_URL`. The example feature shows the expected layering:
service → hook → screen, exported through `index.ts` (R3). There is no Zod in
this repository.

## Goals / Non-Goals

**Goals:**

- Reuse the existing HTTP client and env module; add no dependencies.
- Follow R1–R7: route without logic, feature behind `index.ts`, `fetch` only
  in `src/services/http`, tokens for visual values, tests under `__tests__/`.
- Make every scenario testable by faking `fetch` with `@test/mocks/http`.

**Non-Goals:**

- Periodic or live monitoring of the API status.
- Reporting database health or other API internals.

## Decisions

### Use `GET /health/live`

The app only needs to know whether it can reach the API. `/health/ready`
also reports database health, an API concern.

### Validate the payload in the service

Without Zod, the service checks that the payload is exactly
`{"status":"ok"}` and throws otherwise, so the hook treats it as offline.

- Rejected: adding Zod. A new dependency for one field is not justified now;
  revisit when business payloads arrive.

### Hook owns the state, with retry

A `useReducer` hook holds `checking`, `online`, and `offline`, aborts the
request on unmount, and exposes `retry`, following the example's pattern.

- Rejected: a data-fetching library. Not present in this repository.

### Tests fake `fetch`, never the HTTP client

Screen and service tests use `mockFetch()` from `@test/mocks/http`, so URL
building and error mapping stay under test (AGENTS.md).

### User-facing text in Portuguese

Messages are shown in Portuguese; code and tests stay in English.

### No ADR

Local and reversible; it does not meet the ADR criteria.

## Risks / Trade-offs

- [A physical device cannot reach `localhost`; Windows firewall or Wi-Fi
  isolation may block the LAN IP] → README documents the address per platform
  and the firewall steps; web and the Android emulator (`10.0.2.2`) work
  without LAN access.
- [In the browser, the API's CORS must allow `http://localhost:8081`] → The
  API's `docker-compose.yml` fixes `CORS_ORIGINS` to the web origin; reported
  to the API owner, with a local override as a workaround.
- [A hung API takes up to 15 seconds before "API fora do ar"] → Accepted; a
  refused connection fails immediately.

## Migration Plan

JavaScript only; no native build. Rollback is reverting the pull request.
