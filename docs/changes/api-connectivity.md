---
change_id: api-connectivity
date: 2026-11-26
status: in-progress
owners: [giovannareis7]
tags: [mobile, api, sprint-1]
related_adrs: []
openspec_change: openspec/changes/api-connectivity/
---

# Mobile app connected to the portal API

## Objective

Prove that the DistriLux mobile app reaches the portal API before any business
screen is built, and adapt the boilerplate to the project (task C0, TEC-01).

## Change made

- Added the `api-connectivity` feature: a health type with a payload check, a
  service that calls `GET /health/live` through `httpClient`, a `useReducer`
  hook with `checking`, `online`, and `offline` states plus retry, and a
  status screen exported through `index.ts`.
- The index route renders the new screen.
- Removed the example feature and its tests.
- Pointed `.env.example` at the portal API and documented the address for
  each platform in the README.

## Resulting behavior

- The first screen shows "Verificando API..." while the check is pending.
- It shows "API online" when the API answers `{"status":"ok"}`.
- It shows "API fora do ar" and a "Tentar novamente" button when the API
  answers with an error, cannot be reached, times out, or returns an
  unexpected payload.
- "Tentar novamente" checks the API again and shows the new result.

## Impact

- Consumes the existing `GET /health/live`; no API change.
- JavaScript only: no change to `app.json`, config plugins, permissions, or
  native dependencies, so no new native build.
- In the browser, the API must allow `http://localhost:8081` in
  `CORS_ORIGINS`; the API's `docker-compose.yml` currently fixes it to the web
  origin.
- No secrets in `.env.example`, `app.json`, or the source.

## Validations executed

- Red: `pnpm test -- src/features/api-connectivity` failed, 2 suites, because
  the service and screen modules did not exist yet.
- Green: `pnpm test` passed, 6 suites and 36 tests.
- `pnpm verify` (typecheck, lint, tests, tooling tests, OpenSpec, skills):
  passed.
- `pnpm format:check`: passed.
- `pnpm test:coverage`: passed.
- `pnpm build`: passed; `dist/` searched for the ERP key value and ERP URLs
  with no match.
- `pnpm spec:validate`: valid.
- Manual check on web with the local API: "API online" with the API running,
  "API fora do ar" with the API container stopped, and "Tentar novamente"
  back to "API online" after restarting it.

## Related artifacts

- Proposal: `openspec/changes/api-connectivity/proposal.md`
- Specification: `openspec/changes/api-connectivity/specs/api-connectivity/spec.md`
- Design: `openspec/changes/api-connectivity/design.md`
- Tasks: `openspec/changes/api-connectivity/tasks.md`
- ADRs: Not applicable (local, reversible change).

## Usage

Follow "Run the DistriLux app locally" in the README: start the API, copy
`.env.example` to `.env`, set `EXPO_PUBLIC_API_URL` for the platform, and run
`pnpm web` or `pnpm start`.

## Implementation notes

- Not verified on Android or on a physical iPhone yet: the iPhone could not
  reach the computer over the local Wi-Fi (firewall or router isolation).
- A hung API takes up to the client's 15-second timeout before "API fora do
  ar" appears.
- The app is still named "nativewind-boilerplate" in `app.json` and
  `package.json`; renaming it changes native identifiers and is left for a
  squad decision.
