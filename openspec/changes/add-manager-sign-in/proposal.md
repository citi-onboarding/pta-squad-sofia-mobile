## Why

The current entry point only displays API health, so the DistriLux manager
cannot enter the mobile app with her portal account. S3-01 PR 1 establishes the
DistriLux visual foundation and the manager-only session flow so the two tabs
are ready for the data delivery in PR 2.

## What Changes

- Apply the approved DistriLux theme and build the accessible primitives
  listed in the card. Show the static phone sign-in composition without
  automatically focusing either field.
- Use the portal credentials and restrict the authenticated app to
  `SALES_MANAGER`. Restore a saved session, renew on demand, and handle
  credential errors, temporary failures, restricted access, and expiration.
- Add the empty `Início` and `Clientes em risco` tabs and an account action
  with the A13 confirmation `Sair do app?`.
- Replace the startup API status demonstration with the authentication flow.
  Keep the existing API address, HTTP boundary, and public-configuration
  requirement.
- Record the decision to deliver an installable web app in
  `docs/adr/0001-app-distribution.md` during PR 1.

### Out of Scope

- PR 2 owns live indicators, the risk list, pull-to-refresh, network detection
  with NetInfo, aggregate caching with AsyncStorage, cleanup of that cache,
  and the installable web deliverable (manifest, icons, export for deployment
  and Vercel publication).
- The S3-X1 opening animation, `Avisos`, push notifications, a service worker,
  and APK or store distribution are outside this change. The web and API
  repositories retain their existing implementations.

## Capabilities

### New Capabilities

- `auth` establishes manager sign-in, session restoration, on-demand renewal,
  role-restricted access, and sign-out.

### Modified Capabilities

- `api-connectivity` stops showing the startup health demonstration. Portal
  authentication requests use the configured address, and the public
  configuration keeps its protection against ERP secrets.

## Impact

- **Navigation and deep links.** Public `Entrar` and restricted-access
  experiences precede the two guarded tabs. Direct links into either tab
  respect the same session check. The initial destination after approval is
  `Início`.
- **API contract and environment.** Consume `POST /api/v1/auth/login`,
  `POST /api/v1/auth/refresh`, `GET /api/v1/auth/me`, and
  `POST /api/v1/auth/logout` through the existing `httpClient` and
  `EXPO_PUBLIC_API_URL`. There are no API contract changes or new
  environment variables. The app contacts the portal API only.
- **Security and privacy.** Persist only the refresh token, in SecureStore
  on Android and iOS and in one localStorage key on web. Keep the access
  token and login refusal counts in memory. The refusal message is a local
  estimate. The API remains authoritative for authentication and lockout.
  Credentials and tokens stay out of logs and public configuration.
- **Accessibility.** Preserve safe areas, labeled controls, discernible
  pending and error feedback, and touch targets of at least 44 by 44.
- **Native build.** A new Android and iOS build is required because PR 1
  adds `expo-secure-store` and updates the existing static splash if needed
  for the approved branding. Distribution to the manager remains web.
- **Documentation.** Document the existing API setup for the new entry
  point, the platform-specific session behavior, and the distribution
  decision. The available PRD is v1.1. The S3-01 card supplies the RN-26
  storage rule absent from that copy.
