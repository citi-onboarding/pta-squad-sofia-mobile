---
title: ADR-0001
status: accepted
date: 2026-12-06
owners: [Gabriela]
tags: [mobile, distribution, web]
supersedes: null
superseded_by: null
---

# 0001: Distribute the manager app as an installable website

## Context

S3-01 needs one way for the DistriLux sales manager to use the app on Android
and iPhone. The web app is intended for the manager's use with her portal
credentials. The shared Expo Router and React Native Web project can be
exported as a website. The December 6 decision in the task card avoids
requiring an Apple Developer Program membership or distributing a separate
Android package.

## Decision

Deliver the manager app as an installable web app on Vercel using the same
source as the native targets. The card selects the Hobby plan for the Sprint 3
delivery. PR 2 owns the Expo web export, manifest, icons, hosted HTTPS URL, and
installation verification. The hosted app needs the public portal API URL at
build time and its exact origin must be allowed by the portal API.

The manager installs first and signs in from the installed app.

1. **iPhone.** Open the HTTPS link in Safari. Use Share and Add to Home
   Screen, enable Open as Web App where offered, and add the icon. Launch
   from that icon and sign in.
2. **Android.** Open the link in Chrome. Select Install or use the Add to
   home screen menu and follow the installation prompt. Launch from the
   installed icon and sign in.

## Consequences

### Positive

- A single HTTPS link distributes the same app to Android and iPhone.
- The manager can open it from the home screen using her portal credentials.
- The team can retain the native targets for development and verification
  while publishing the same source as web.

### Negative

- The installed web app stores only its refresh token in one localStorage key.
  The access token stays in memory. Browser storage provides no native
  SecureStore protection. A cross-site scripting (XSS) vulnerability could
  read the refresh token from localStorage and take over the manager's session.
  Keep third-party scripts out of the app and session credentials out of logs.
- On iPhone, Safari can clear data for websites and the installed app can use
  separate storage. The manager may need to sign in again if that storage is
  cleared.
- Without a service worker, starting the web app from scratch while offline
  is unsupported. PR 2 provides cached indicators for the already-open app.
- This delivery provides no iOS background sync, automatic iPhone install
  prompt, biometric sign-in, or app-store listing. Installation is manual.

## Alternatives considered

### Expo Go

Suitable for development. It depends on a development server or published
update, limits native modules to those shipped with Expo Go, and adds setup
for the manager.

### Android APK through EAS

Provides an Android installation path only. It leaves iPhone distribution
unresolved and adds another delivery path to support.

### iOS native distribution with TestFlight

Requires a paid Apple Developer Program membership and a separate iPhone
distribution workflow. The card chose one link for both platforms.

## References

- S3-01 task card, distribution decision dated December 6, 2026.
- [PR 1 OpenSpec change](../../openspec/changes/add-manager-sign-in/proposal.md).
- The change summary will be linked during PR 1 consolidation.
- [Apple guide to installing a web app in Safari](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26).
- [Google Chrome guide to installing web apps on Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en-2).
