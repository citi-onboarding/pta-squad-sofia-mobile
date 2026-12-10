---
title: ADR-0002
status: accepted
date: 2026-12-10
owners: [Gabriela]
tags: [mobile, security, privacy, offline]
supersedes: null
superseded_by: null
---

# 0002: Saved indicators never outlive the manager session

## Context

S3-01 requires the sales manager to see the last indicators without a
connection, so business data now stays on the device (AsyncStorage on Android
and iOS, browser storage on web). The task card allows only the aggregate
numbers, never the customers at risk, and asks to remove them on sign-out.

A device can be used by more than one account, a session can end without a
sign-out, a removal can fail, and a response requested by an ended session can
arrive late. The saved data carries no user identifier, so ownership cannot be
checked when it is read.

## Decision

Data saved for offline use belongs to the session that saved it and is removed
when that session ends.

The PM-approved offline behavior is that a previously authenticated manager
may read saved aggregate indicators while disconnected, with their last update
date and time. A signed-out user must be online to sign in; there is no offline
authentication. Customers at risk remain online-only, and reconnection
revalidates the session.

- Only the aggregate indicators and the time they were saved are stored.
  Customer data is never written to the device.
- Sign-out, session expiry and loss of the manager role remove the saved data.
- A new sign-in removes it first and is blocked, before any request, when the
  removal fails.
- Ending a session never depends on the removal: the token removal and the
  revocation are still attempted.
- Writes are serialized and carry the generation captured before the request,
  so a response of an ended session cannot be saved.
- A temporary network failure or an offline restoration is not an ending: the
  saved data stays.

Future offline data must follow the same rules and be connected to the same
session events.

## Consequences

### Positive

- Another account cannot read numbers left by an earlier session.
- No user metadata is persisted to decide who owns the saved data.
- Late responses and pending writes cannot restore removed data.

### Negative

- A device whose storage cannot remove the saved data cannot sign in until it
  can.
- The manager loses the offline numbers when the session ends, including by
  expiry.
- The session provider depends on the `manager-home` public API, and each new
  kind of offline data must be registered there.
- The generation is kept in memory. When a removal fails at sign-out or expiry
  and the app restarts, the data stays on the device until the next sign-in
  removes it; it is not reachable without a session.
- AsyncStorage is a new native dependency and requires a new build. Browser
  storage on web offers no protection against script injection.

## Alternatives considered

### Store the user identifier with the saved data

Allows keeping the data across sessions of the same person. It persists session
metadata that the task does not allow without approval, and still depends on
the reader checking it.

### Remove only on sign-out

Matches the card literally. Expired or revoked sessions would leave business
data on the device.

### Keep a failed removal only in memory and let the sign-in proceed

Rejected during review: the protection disappears when the app restarts.

### Do not save anything

Removes the risk and also the offline numbers the story requires.

## References

- [OpenSpec change](../../openspec/changes/add-manager-home/proposal.md)
- [Session requirements](../../openspec/changes/add-manager-home/specs/auth/spec.md)
- [Change summary](../changes/add-manager-home.md)
- [ADR-0001](0001-app-distribution.md)
