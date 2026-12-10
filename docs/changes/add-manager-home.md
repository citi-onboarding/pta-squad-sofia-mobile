---
change_id: add-manager-home
date: 2026-12-10
status: in-progress
owners: [Gabriela]
tags: [mobile, distrilux, offline, web]
related_adrs: [ADR-0001, ADR-0002]
openspec_change: openspec/changes/add-manager-home/
---

# Manager home, customers at risk and installable web app

## Objective

Give the DistriLux sales manager the weekly numbers and the customers at risk
on a phone, keep the last numbers when the connection drops, and make the web
export installable.

## Change made

- New features `manager-home` and `risk-customers`, connected to the session by
  entry components in `src/providers`, with the authenticated request injected.
- Indicator cache on AsyncStorage with the aggregate fields and the saved time,
  one operation at a time and a generation that rejects stale writes.
- Network state from NetInfo and one quiet session check on reconnection.
- Web manifest, icons, document tags, `vercel.json` and tab icons and colors.
- The manager app follows the approved video reference: a compact white
  header with a proportional logo and a navy account avatar, navy titles and
  update information within the scrolling content, and a fixed navy tab bar.
  Risk cards show a customer monogram, details and severity. The two tabs
  remain accessible, with a white active label and an orange active icon.
  Desktop web centers the app in a 420-pixel frame. Narrow web and native
  layouts remain full screen.
- A local cache failure leaves fresh indicators visible without a query
  error. The HTTP client recognizes valid absolute HTTP and HTTPS URLs
  while authenticated requests still require relative portal paths.
- Decorative sign-in SVGs retain `aria-hidden` without forwarding the
  unsupported `accessible` attribute to the web DOM.

## Resulting behavior

- The home view shows week sales and their change, customers overdue and at
  risk, the week and the synchronization time, with loading, retry and pull to
  refresh.
- Offline, it shows the saved numbers with the saved time, or says that nothing
  is saved. A native app with a saved session also starts offline.
- The customers at risk are listed in the portal order, only online. A null
  calculation date shows "Risco ainda não calculado".
- Sign-out, expiry and loss of the manager role remove the saved indicators.
  Sign-in is blocked when they cannot be removed.
- Sample indicators appear only in a development build with the option set.

## Impact

- **Platforms.** Android, iOS and web. A new native build is required for
  `@react-native-community/netinfo` 12.0.1 and
  `@react-native-async-storage/async-storage` 2.2.0.
- **API.** `GET /api/v1/app/indicators` and `GET /api/v1/risk/customers`. The
  indicators endpoint was not on the API `develop` branch when this was
  written, so a published app shows the error state until it is deployed.
- **Authentication.** The session provider gained cache removal, the offline
  verification and a sign-out that attempts every step. Sign-out waits for a
  verification in progress, up to the request timeout.
- **Environment.** New `EXPO_PUBLIC_USE_SAMPLE_DATA`, ignored outside
  development. Rolling back means redeploying the previous web build.
- **Privacy.** No customer data is written to the device.

## Validations executed

Run on 2026-12-10, in a copy outside OneDrive unless noted.

| Command or check               | Result                                                                                                                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`            | Passed.                                                                                                                                                                                                  |
| `pnpm verify`                  | Typecheck and lint passed; 236 app tests in 23 suites and 18 tooling tests passed; strict OpenSpec validation 5 of 5; skills check passed.                                                               |
| `pnpm test:coverage`           | 236 passed; 97.41% statements, 94.03% branches, 94.59% functions, 98.42% lines. Jest reported a worker that did not exit gracefully.                                                                     |
| `pnpm run doctor`              | 20 of 21; exit 1 for six patch mismatches that predate this change.                                                                                                                                      |
| `pnpm build`                   | Passed for Android, iOS and web in the original checkout. Failed in clean clones: Metro could not resolve `expo-router`. A clean clone of `develop` (58ff2d3), without this change, failed the same way. |
| `pnpm exec expo export -p web` | Passed in the original checkout; `dist` holds the manifest, both icons and the install tags, and no service worker registration.                                                                         |
| Device and browser checks      | Not run. Android, iPhone Safari, Android Chrome and two web sizes are pending.                                                                                                                           |
| Vercel publication             | Not run. The route rules are unverified on a deployment.                                                                                                                                                 |

PR #8 follow-up checks in the working checkout:

| Command or check                       | Result                                                                                                                                                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                    | Passed.                                                                                                                                                                                                                    |
| `pnpm verify`                          | Typecheck and ESLint passed. Jest passed 248 tests in 25 suites. Tooling passed 18 tests. Strict OpenSpec passed 5 items, and skill discovery passed. Jest reported a worker that did not exit gracefully.                 |
| `pnpm exec expo export --platform web` | The first visual Green export passed with seven static routes. The video follow-up was served through Metro.                                                                                                               |
| Local Metro and mock API               | Metro status and the app document returned HTTP 200. The app document contained the 420-pixel frame rule. The mock returned the expected HTTP 401 for an unauthenticated current-user request and allowed the Expo origin. |
| Visual comparison                      | Pending manual review at 390 × 844 and 1920 × 1080.                                                                                                                                                                        |

## Related artifacts

- [Proposal](../../openspec/changes/add-manager-home/proposal.md)
- Specifications:
  [manager home](../../openspec/changes/add-manager-home/specs/manager-home/spec.md),
  [risk customers](../../openspec/changes/add-manager-home/specs/risk-customers/spec.md),
  [auth](../../openspec/changes/add-manager-home/specs/auth/spec.md)
- [Design](../../openspec/changes/add-manager-home/design.md)
- [Tasks](../../openspec/changes/add-manager-home/tasks.md)
- [ADR-0001](../adr/0001-app-distribution.md)
- [ADR-0002](../adr/0002-saved-indicators-session-lifecycle.md), accepted: session-scoped offline aggregate indicators, online-only sign-in, and online-only risk-customer data.

## Usage

For a local web review, use Node 24 and pnpm 10.24.0 through Corepack. Start
an API instance that exposes the PR #34 contracts and allows
`http://localhost:8090` through CORS. In PowerShell, set the API URL for the
Expo process and launch web:

```powershell
$env:EXPO_PUBLIC_API_URL = "http://localhost:3001"
$env:EXPO_PUBLIC_ENV = "development"
$env:EXPO_PUBLIC_USE_SAMPLE_DATA = "false"
corepack pnpm exec expo start --web --port 8090
```

Open `http://localhost:8090` and sign in with a sales manager test account.
This review used a temporary mock on `127.0.0.1:8308` outside the repository.
If that mock is running in this workspace, set `EXPO_PUBLIC_API_URL` to
`http://127.0.0.1:8308` and use the test account configured by the mock
operator. On another machine, use the portal API through the README setup
procedure. See the README for native targets and installation.

## Implementation notes

- End-to-end integration with the portal depends on API PR #34 being
  integrated and deployed to the target environment. Mock checks do not
  establish that the portal serves those contracts.
- Compare the video reference in a real browser at 390 × 844 and
  1920 × 1080. Check the logo, headings, card hierarchy, complete tab labels
  and independently scrolling content. This comparison remains pending.
- Complete the manual functional walkthrough for sign-in, both tabs,
  refresh, offline cache, sign-out and reconnection. Record any further
  adjustments identified during the visual comparison.
- Offline web behavior requires the app to be open. It has no service
  worker for offline reload or startup, and the risk list requires a connection.
- A new sign-in does not wait for a pending refresh token removal left by an
  expiry or role loss, and a rotated token that fails to save is lost. Both
  need a separate fix.
- The service worker requested by a later checklist is pending a decision.
- `add-manager-sign-in` must be archived first; the `auth` requirements added
  here then need to become modifications of its offline and empty-tab ones.
