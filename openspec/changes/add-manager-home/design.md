## Context

See `proposal.md` for the motivation. PR 1 delivered `SessionProvider` with the
authenticated `request`, the guarded tabs with two temporary empty states in
the `auth` feature, the shared components and `httpClient`. `providers` already
imports from `auth`, so a feature cannot import `providers` without a cycle.

## Goals / Non-Goals

**Goals:** two data features that respect R1–R7, a cache that cannot outlive
its session, separate offline behavior for native and open web, and an
installable static export.

**Non-Goals:** a service worker, a second HTTP client or renewal mechanism, and
a general authentication refactor.

## Decisions

### Features receive the authenticated request

New features `manager-home` and `risk-customers` take `request`, the session
status and navigation callbacks as inputs. Entry components in
`src/providers/` connect them to `useSession()`, as `SessionEntry` does today.
Routes re-export those entries. Rejected: importing `useSession` from a feature
(cycle) and moving the session to a service (large refactor). Services validate
payloads, because `request<T>` only types them. The temporary
`manager-screens` component of `auth` is removed.

### One cache key with a generation guard

The cache lives in the `manager-home` feature on AsyncStorage, under one key,
holding only the whitelisted aggregate fields and `savedAt`. The caller takes
the current generation before requesting. Removal advances the generation and
shares one queue with saves, so a save of an older generation is skipped and a
save in progress is followed by the removal. `SessionProvider` removes the
cache through the feature's public API. Rejected: storing the user id with the
cache (extra session metadata) and relying only on `request` rejecting ended
sessions (does not cover the save itself).

### Sign-out attempts every step

Revocation, token removal and cache removal are attempted independently.

### Offline status opens the tabs

The `offline` status joins `authenticated` in the guard. It carries no access
token, so `request` stays blocked. On a transition to online it verifies the
session once, without publishing `restoring`, and stays `offline` on a
temporary failure. Network state comes from NetInfo in
`src/shared/hooks/use-online.ts`; an unknown state counts as online, and a
network failure of a request is treated as offline.

### Sample data is gated by `__DEV__`

The sample requires `__DEV__` and `EXPO_PUBLIC_USE_SAMPLE_DATA`. Rejected:
gating only on `EXPO_PUBLIC_ENV`, which defaults to `development` when a build
forgets it. The task card expects the published app to use the sample while the
endpoint is not deployed; the developer decided against sample data outside
development, so the published home view shows the error state until S3-04 is
deployed.

### Web stays on static output

`app.json` keeps `output: "static"`. In the installed `@expo/cli` 57.0.34,
`public/index.html` is only used by the `single` export, so the manifest link
and iPhone tags go in `src/app/+html.tsx`, which is document markup and keeps
R1. Files in `public/` are copied to the export. This differs from the card
only in which file holds the tags. Rejected: switching to `single` with no
need for it. `vercel.json` uses `cleanUrls` with the card's rewrite as a
fallback; reloading each destination on a preview confirms it.

### Native dependencies

`@react-native-community/netinfo` and
`@react-native-async-storage/async-storage`, added with
`pnpm exec expo install` and pinned exactly. No new permission or config plugin
is expected; confirm with expo-doctor. Tests use their Jest mocks in
`test/setup.ts`.

### Dates and money

Formatting shared by both features goes in `src/shared/utils`. Instants use
`America/Recife`; week dates are split as text, never converted through UTC.

## Risks / Trade-offs

- [`/app/indicators` is not on the API `develop`] → test with the network mock
  and keep the error state in production.
- [Offline access cannot confirm server-side expiry] → only saved aggregates
  are readable, and verification runs on reconnection.
- [A pending token removal can erase a new sign-in token (E4)] → left for a
  separate fix; the cache queue does not depend on it.
- [A rotated token that fails to save is lost] → separate fix.
- [`Intl` time zones on Hermes] → check on a device.
- [Android runtime unavailable on this machine] → manual check before approval.
- [Existing tests assert the empty tabs and the offline entry view] → update
  them in the Red phase of the block that changes the behavior.

## Migration Plan

Archive `add-manager-sign-in` first: its offline and empty-tab scenarios are
superseded by this change, whose `auth` delta then needs to become
modifications of those requirements. Ship a new native build; roll back by
redeploying the previous web build.

## Open Questions

The service worker is recorded in `proposal.md` under Pending decisions. It
does not change this design.
