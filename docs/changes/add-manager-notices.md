---
change_id: add-manager-notices
date: 2026-12-11
status: in-progress
owners: []
tags: [US-017]
related_adrs: []
openspec_change: openspec/changes/add-manager-notices/
---

# Manager notices

## Objective

Surface contract notice deadlines to sales managers from Home and Avisos.

## Change made

The partial US-017 integration uses the authenticated session request for
`GET /api/v1/contracts`. The source validates the unpaginated `{ items }`
response and maps `NOTICE_DUE` and `NOTICE_OVERDUE` in API order.

## Resulting behavior

- Home, the bell badge and Avisos share one active contract count and refresh.
- Invalid responses and request failures have an error state distinct from an empty list.
- Offline mode hides contract data. Logout discards the in-memory snapshot and late results.
- The explicitly labeled web development preview accepts `noticeDemo=new` or `noticeDemo=empty`.

## Impact

The mobile app adds an Avisos tab and uses the existing contracts endpoint.
The change uses JavaScript and adds no native dependencies. A separate ADR is
not applicable because the existing session transport and storage policies
already cover this reversible integration.

## Validations executed

- `pnpm format:check` and `git diff --check` passed.
- `pnpm verify` passed typecheck, lint, 271 Jest tests, 18 tooling tests,
  strict OpenSpec validation for seven items and the agent skills check.
- `pnpm test:coverage` passed 271 tests across 26 suites with 97.46% line coverage.
- `pnpm exec expo export --platform web --output-dir dist` produced the Web export.
- Automated contract tests use simulated HTTP. Live SALES_MANAGER validation
  and manual comparison of the integrated screens with the prototype remain pending.

## Related artifacts

[Proposal](../../openspec/changes/add-manager-notices/proposal.md),
[design](../../openspec/changes/add-manager-notices/design.md),
[specification](../../openspec/changes/add-manager-notices/specs/manager-notices/spec.md),
[checklist](../../openspec/changes/add-manager-notices/tasks.md).

## Usage

Set `EXPO_PUBLIC_API_URL` in the Expo process environment to the base URL of
an existing DistriLux API that serves the contracts endpoint. Start Expo Web
on an origin already allowed by that instance's CORS policy, then sign in
with an authorized SALES_MANAGER test account and open Avisos. Use HTTPS for
production. The backend example allows `http://localhost:8081`, so check the
instance's allowed origins before choosing port 8090.

## Implementation notes

Financial notices, read tracking and notice resolution await backend contracts.
The active-count label reflects the available contract data. The local port
3001 had no listener and the Docker engine did not respond to diagnostic
queries. The development demo is available independently of a live contracts API.
