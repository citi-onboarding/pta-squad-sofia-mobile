## Context

See [the proposal](proposal.md) for the delivery scope. The current entry point
mounts the C0 health demonstration. The approved C0 delta has been synced to the
[main connectivity specification](../../specs/api-connectivity/spec.md). The
current HTTP client already normalizes transport failures and accepts request
headers. The portal API issues opaque tokens and reports the same credential
`401` for wrong credentials, locked and inactive accounts, and unknown emails.

## Goals / Non-Goals

**Goals**

- Keep authentication and navigation testable through the real app boundaries.
- Preserve C0 configuration, error mapping, and network ownership while
  retiring its demonstration.
- Keep platform storage and the distribution decision independent of PR 2
  data and publication.

**Non-Goals**

- The [proposal](proposal.md#out-of-scope) lists the separate data, offline
  cache, publication, and animation work.

## Decisions

### Use the existing portal contract

| Operation           | Request                                                          | Success                      |
| ------------------- | ---------------------------------------------------------------- | ---------------------------- |
| Sign in             | `POST /api/v1/auth/login` with `{ email, password }`             | `200`, token pair and user   |
| Renew               | `POST /api/v1/auth/refresh` with `{ refreshToken }`              | `200`, rotated pair and user |
| Verify current user | `GET /api/v1/auth/me` with `Authorization: Bearer <accessToken>` | `200`, current user          |
| Revoke              | `POST /api/v1/auth/logout` with `{ refreshToken }`               | `204`                        |

The session contains `accessToken`, `accessTokenExpiresAt`, `refreshToken`,
`refreshTokenExpiresAt`, and `user` with `id`, `name`, `email`, and `role`.
The service validates the response before any session transition. Login
normalizes email by trimming and lowercasing, and transmits the password
unchanged. The API accepts passwords of 1 to 256 characters for login. It
defines the 15-minute access lifetime, 7-day refresh lifetime, and renewal
refusal after more than eight hours of inactivity.

Use the existing `httpClient`, `HttpError`, and `env.apiBaseUrl` with relative
portal paths. Extend the client's existing header and error handling as needed
for authenticated requests without changing its behavior for unauthenticated
callers. Keep refresh and logout outside the protected-request retry flow.
A second client or a preliminary health request would duplicate the boundary
without confirming credentials or access.

### Own session orchestration in the app provider

`src/providers/session-provider.tsx` owns session state and composes with
`AppProviders`. The `auth` feature keeps its screens, presentation state, and
API adapter behind its `index.ts`. Use `src/services/session/` for the native
and web storage adapters. Keep dependency flow one-way. If the auth feature and the provider both
need session context, keep its contract below the provider composition.
The HTTP and shared layers do not import the auth feature or providers.

On credential success, check `user.role` before saving a session. On a saved
session, renew first, then verify the current user with `GET /api/v1/auth/me`
before opening authenticated destinations. Only a manager response can
authorize storage. Since renewal rotates the refresh token, replace a saved
manager token from a validated manager renewal response before a subsequent
`/me` transport failure can strand the old token. The renewed access token
remains provisional until the role check completes. If the verified role is
ineligible, revoke the issued session and clear local state. Keep server-side
authorization as the actual boundary.

The provider shares a renewal across concurrent protected requests and
retries each request once with the new token. A delayed response for an
already-rotated token should use the current token within that same retry
limit. Apply P2 to transport failures, timeouts, and `5xx`. Only a `401`
from renewal is a definitive expiration. If a renewal for an active session
returns a non-manager role, stop accepting authenticated work immediately.
Discard the old and issued credentials locally, use the newly issued refresh
token only for revocation, and show the restricted-access message even if
revocation fails. Pending requests cannot replay for the ineligible session.

Release the static splash when local startup is ready. While authentication
is still pending, show in-app status feedback without exposing protected
content or requiring the user to sign in again. Apply the existing HTTP
timeout to each complete authentication exchange so an unresponsive API
reaches the temporary failure state. A labeled `Tentar novamente` action
starts one user-initiated restoration attempt with the latest stored refresh
token. Disable duplicate attempts while it is pending and offer retry again
after another temporary failure. On native, a previously saved manager
session can show the empty offline `Início` with this feedback and action.
A cleared session never takes that path. Network recovery detection and
cached data remain in PR 2. No polling or connectivity dependency is needed
for the user to retry.

Persist only the refresh token via `expo-secure-store` on Android and iOS
and one localStorage key on web. Keep the access token, credential errors,
and account state in memory. Add no device permissions or biometric prompt.
After the A13 confirmation, invalidate the local session immediately, clear
the saved refresh token, and return to sign-in independently of network
completion. Capture the latest refresh token for best-effort revocation in
memory only. If a renewal is in flight, its remaining request deadline
bounds the wait for a rotated token for that revocation. Use the last known
token if none arrives in time, and bound logout itself by the existing
request timeout. Fence session writes, navigation and retry decisions to
the originating session so a late response cannot restore it or affect a
new sign-in. A late rotated token may be used only for time-bounded
revocation of the ending session.

### Estimate temporary blocking from refusals

Track consecutive login `401` responses per normalized email in memory.
Use the same 15-minute message as the portal after the fifth refusal, measured
from that refusal. A subsequent refusal inside that window leaves the estimate
unchanged. A successful login clears the count for that email. Timeouts,
connectivity failures, and `5xx` responses leave it unchanged. Submissions
still go to the API while the warning is visible. No refusal count or email
used for this purpose enters persistent storage or logs.

The API owns the actual account lock and may observe attempts the app never
sees. The client estimate can differ from the server. The endpoint's generic
`401` preserves account privacy. A server-specific lockout response would
change the API contract, and disabling input locally would prevent a request
that the server could accept.

### Apply the DistriLux mobile geometry and composition

Use the web `DESIGN.md` as amended by [PR #13](https://github.com/citi-onboarding/pta-squad-sofia-web/pull/13)
and [PR #16](https://github.com/citi-onboarding/pta-squad-sofia-web/pull/16), plus web ADR-0007.
Adapt the approved PR #13 phone geometry into `src/features/auth/drawing/`
and render it with the installed `react-native-svg`. Use the cropped navy
band, static artwork, and the phone typography. Keep the fields unfocused on
arrival. Existing splash infrastructure shows the logo over navy while local
startup settles. Network restoration continues in the in-app pending state
when needed. Opening motion and field-driven artwork motion are
outside this change.

Use `src/styles/tokens.json` for colors, fonts, and radii, including the
approved `field-border` value `#8494A8`. Load local Manrope 800 and Inter
through `expo-font`. Place the button, text field, banner, empty state, status
badge, and figure card in `src/shared/components/`. Respect safe-area insets,
provide accessible roles and labels, and fit interactive elements to at least
44 by 44. Use a navy tab bar with the approved active styling. Keep the
Expo Router files limited to declaring the public entry and guarded
`Início` and `Clientes em risco` navigation. Tests cover the domain and
provider through `@test/render` and `@test/mocks/http`, with device APIs
and the clock faked where necessary.

### Record distribution separately from implementation

Create ADR-0001 in PR 1 for the decision of December 6, 2026. It records
the installable web app on Vercel, Safari and Chrome installation steps, and
the limitations of browser storage, lack of a service worker, iOS background
work and installation prompts, biometrics, and store exposure. Record the
card's reasons for ruling out Expo Go, an Android-only APK, and TestFlight.
PR 2 owns the published build and deployment configuration. This planning
change adds no manifest, cache, or hosting infrastructure.

## Risks / Trade-offs

- The provided PRD is v1.1. The referenced v2.0 was unavailable. Follow the
  S3-01 card's explicit RN-26 rule that only aggregate indicators can be
  cached and risk-list records never enter persistence.
- A malicious script in the web origin could read localStorage. Keep
  third-party scripts out of the app, keep tokens out of logs, and rely on
  server revocation and expiry. Browser and installed iOS contexts may have
  separate storage, so the ADR describes installing before signing in.
- A transient refresh response can be lost after server-side rotation. Keep
  the locally known token and allow a later attempt. A definitive `401`
  means that the locally held token is no longer usable.
- Offline sign-out clears the client even if it cannot revoke the server
  session. Server expiry and revocation remain authoritative.
- Android and web can be checked locally on Windows. A native iOS check
  requires an appropriate build and an iOS device or simulator environment.
  Web installation checks belong to the published PR 2 delivery.

## Migration Plan

1. Use the synced C0 spec as the baseline. Retire the display-only status
   feature at implementation and preserve `httpClient`, `HttpError`,
   `EXPO_PUBLIC_API_URL`, and the portal-only boundary. Update the
   connectivity Purpose when consolidating the implemented change and retain
   the direct `GET /health/live` local setup check in the README.
2. Install `expo-secure-store` through `pnpm exec expo install` with an exact
   Expo SDK 57-compatible pin. Run `pnpm run doctor`. The native dependency
   and any static splash configuration require a new Android and iOS build.
3. Revert the PR to restore the C0 entry point if needed. Treat the
   manager-session storage key as owned by the app. Existing pre-auth
   installations have no session data to migrate.
