---
change_id: add-manager-sign-in
date: 2026-12-09
status: in-progress
owners: [Gabriela]
tags: [mobile, auth, distrilux]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-manager-sign-in/
---

# DistriLux manager sign-in

## Objective

Let DistriLux sales managers access the mobile portal with their existing
accounts and establish a secure session before the indicators and risk-list
delivery.

## Change made

Applied the DistriLux tokens, bundled licensed local fonts, and reused the
approved phone geometry in a static sign-in composition. Replaced the
startup health demonstration with session-driven entry and routing.
Authentication uses the existing HTTP client and the portal's login,
refresh, current-user, and logout operations.

Production configuration now requires a valid HTTPS `EXPO_PUBLIC_API_URL`,
while development retains the local API fallback. Jest uses a 30-second test
timeout. The distribution ADR documents the manager audience and the XSS risk
to the web refresh token; setup instructions pin pnpm through Corepack.

## Resulting behavior

- A signed-out visitor opens Entrar with neither field focused. A pending
  sign-in keeps the button accessible and blocks duplicate submission.
- Credential refusals use a generic message. Five consecutive login refusals
  for an address show a 15-minute estimate while submissions remain available.
  The estimate lives in memory and clears after expiry or successful credentials.
- Only a verified sales manager can open Início and Clientes em risco. Both
  tabs are empty. Other portal roles see Sem acesso and the issued session is
  revoked.
- Session restoration keeps the latest refresh token during temporary
  failures and offers a manual retry. Native offline startup can show the
  empty home while authenticated requests stay blocked.
- Concurrent protected refusals share one renewal. Each request can be
  replayed once, including a delayed refusal from an older access token.
- Confirmed sign-out clears local access immediately. Remote revocation is
  bounded and late responses cannot reestablish the ended session.

## Impact

- Android, iOS, and web use the same login and guarded routes. SecureStore and
  the branded splash require a new Android and iOS build.
- Android and iOS persist the refresh token in SecureStore. Web uses one
  localStorage key. The access token stays in memory. Customer data is outside
  this delivery.
- The portal contract and environment variable names are unchanged. Production
  builds require a valid HTTPS API URL; development retains its local
  fallback. The direct `GET /health/live` check remains available during local
  setup.
- ADR-0001 covers the distribution decision. The session privacy invariant
  and platform-specific persistence are documented in OpenSpec. A separate
  session ADR awaits approval.

## Validations executed

| Command or check                                                  | Result                                                                                                                                                                                                                  |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `corepack pnpm run format:check`                                  | All matched files use Prettier code style.                                                                                                                                                                              |
| `corepack pnpm run verify`                                        | Typecheck and lint passed. 122 app tests in 14 suites and 18 tooling tests passed. Strict OpenSpec validated four items with zero failures. Skill discovery passed.                                                     |
| `corepack pnpm run test:coverage`                                 | 122 tests passed. Coverage reached 95.98% statements, 91.01% branches, 91.89% functions, and 97.26% lines.                                                                                                              |
| `corepack pnpm run build`                                         | Exported Android and iOS Hermes bundles and seven web static routes in a clean copy outside OneDrive with the unchanged lockfile. The original checkout's Metro run failed to resolve `react-is/index.js`.              |
| `corepack pnpm run doctor`                                        | 20 of 21 checks passed after the last native configuration change. The six preexisting patch mismatches were in `@expo/metro-runtime`, `expo`, `expo-asset`, `expo-constants`, `expo-router`, and `expo-splash-screen`. |
| `pnpm test -- src/config/__tests__/env.test.ts`                   | 6 focused environment tests passed, including production URL validation and the development fallback.                                                                                                                   |
| `pnpm test -- src/features/auth/__tests__/sign-in-entry.test.tsx` | 12 focused sign-in tests passed; refusal assertions remain unchanged.                                                                                                                                                   |
| `pnpm exec openspec validate add-manager-sign-in --strict`        | Change is valid.                                                                                                                                                                                                        |
| Chromium against the local portal fixture                         | At 390 × 844 and 768 × 1024, the exported web app passed the static crop, keyboard focus, role denial, protected tabs, and sign-out cancellation checks. Confirmed sign-out passed online and with the API unreachable. |
| Native runtime check                                              | Android is pending because this machine has no available Android SDK, emulator, or device. iOS runtime checks require a compatible native environment.                                                                  |

## Related artifacts

- [Proposal](../../openspec/changes/add-manager-sign-in/proposal.md)
- [Authentication specification](../../openspec/changes/add-manager-sign-in/specs/auth/spec.md)
- [Connectivity delta](../../openspec/changes/add-manager-sign-in/specs/api-connectivity/spec.md)
- [Design](../../openspec/changes/add-manager-sign-in/design.md)
- [Tasks](../../openspec/changes/add-manager-sign-in/tasks.md)
- [ADR-0001](../adr/0001-app-distribution.md)

## Usage

Set `EXPO_PUBLIC_API_URL` to the portal API for the target, run the web app or
install the new native build, and sign in with a sales manager account.

## Implementation notes

Web installation, publication, and the indicator and risk-list data flows
are part of PR 2. This change remains active in OpenSpec.
