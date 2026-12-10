## Why

The sales manager can sign in, but both tabs are empty. S3-01 PR 2 delivers
the weekly numbers and the customers at risk on a phone, keeps the last
numbers available when the connection drops, and publishes the app as an
installable website.

## What Changes

- Show the weekly indicators with their loading, error, empty and offline
  states, and let the manager pull to refresh.
- Save only the aggregate indicators and the time they were saved, and show
  them while offline.
- Show the customers at risk, online only, with nothing saved on the device.
- Remove the saved indicators when the manager signs out and prevent responses
  of an ended session from saving data.
- Open the home view with the saved indicators when a native app starts
  offline with a saved session, and verify the session once on reconnection.
- Make the web export installable and prepare it for publication on Vercel.
- Give the two tabs their icons and the approved active colors.

### Approved security extensions

The task card asks to remove the saved indicators on sign-out. This change
also removes them when the session expires (E1), when the user loses the
manager role (E2) and before a new sign-in is accepted (E3).

### Out of scope

- A service worker, and therefore starting or reloading the web app while
  offline. A later checklist asks for it; see the pending decisions.
- `Avisos`, push notifications, marking a customer as contacted, APK or store
  distribution, and the S3-X1 opening animation.
- Changes to the API or web repositories.
- A general refactor of authentication. Making a new sign-in wait for a pending
  refresh token removal (E4) and recovering from a failed save of a rotated
  token stay for a separate fix.
- Archiving earlier changes.

## Capabilities

### New Capabilities

- `manager-home`: weekly indicators, refresh, aggregate-only storage, offline
  behavior and the installable web app.
- `risk-customers`: the online-only list of customers at risk.

### Modified Capabilities

- `auth`: saved indicators follow the session life cycle, a saved native
  session can consult them offline, and reconnection verifies the session.
  The capability is introduced by `add-manager-sign-in`, which is not archived
  yet, so this change only adds requirements.

## Impact

- **Navigation and deep links.** No new destinations. Both tabs become
  reachable in the native offline state. Signed-out, expired and restricted
  users still reach neither, including through direct links.
- **API contract.** `GET /api/v1/app/indicators` (S3-04) in the shape of the
  task card, and `GET /api/v1/risk/customers` (S3-08) as implemented by the
  API, with extra fields ignored. Both go through the existing authenticated
  request and `httpClient`. No API change.
- **Environment.** New `EXPO_PUBLIC_USE_SAMPLE_DATA`, effective only in
  development. The published build needs `EXPO_PUBLIC_API_URL` and
  `EXPO_PUBLIC_ENV=production`.
- **Security and privacy.** Only aggregate indicators and their saved time are
  stored. Customer names, sellers and reasons are never stored. No third-party
  scripts are added to the web page.
- **Accessibility.** Labeled controls, announced status and error messages,
  and touch targets of at least 44 by 44.
- **Native build.** A new Android and iOS build is required: NetInfo and
  AsyncStorage are new native dependencies.
- **Documentation.** `.env.example`, README, the change summary and the ADR
  evaluation.

## Pending decisions

1. **Service worker** (owner: Sofia). The task card excludes it. A later
   checklist of 18 items asks for an offline cold start of the installed web
   app, an update after deploy and a manual test script. Alternatives: keep the
   card, or adopt the new items in a separate change. Nothing here implements
   them.
