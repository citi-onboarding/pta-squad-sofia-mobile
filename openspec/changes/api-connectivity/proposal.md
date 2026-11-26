## Why

The DistriLux mobile app must reach the portal API before any business screen
(login, orders) can be built. The repository still carries the boilerplate
example feature, which calls a public demo API instead of the portal API.

## What Changes

- Show the portal API status on the first screen: "Verificando API...",
  "API online", or "API fora do ar" with a retry action.
- Send requests to the address in `EXPO_PUBLIC_API_URL` through the existing
  HTTP client.
- Point `.env.example` at the portal API and document the address for each
  platform.
- Remove the boilerplate example feature with its tests.
- Update the README with the steps to run the app against the local API.

Out of scope: login and access control, business screens, visual design
beyond a minimal readable screen, and the web app (covered by its own change
in the web repository).

## Capabilities

### New Capabilities

- `api-connectivity`: the mobile app reaches the portal API at the configured
  address and shows whether the API is online, with a retry when it is not.

### Modified Capabilities

None.

## Impact

- **User outcome:** the team can confirm on a device, emulator, or browser
  that the app talks to the portal API.
- **Navigation and deep links:** the index route renders the new screen; no
  new routes or deep links.
- **API contract:** consumes the existing `GET /health/live`; no API change.
- **Environment:** `EXPO_PUBLIC_API_URL` now points at the portal API. On a
  physical device it must use the computer's LAN IP; on the Android emulator,
  `10.0.2.2`.
- **Security and privacy:** `EXPO_PUBLIC_*` values are public; no keys or
  secrets in `.env.example`, `app.json`, or the source (PRD RN-14). The app
  talks only to the portal API, never to the ERP. No personal data involved.
- **Accessibility:** status messages are text, and the retry action is a
  labeled button.
- **Native build:** not required. JavaScript only: no change to `app.json`,
  config plugins, permissions, or native dependencies.
- **Documentation:** README and `.env.example`.
