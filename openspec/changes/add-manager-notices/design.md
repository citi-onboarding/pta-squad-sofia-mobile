## Context

The recording shows upcoming deadlines, overdue deadlines and financial delays. The contracts API supplies deadline classifications. Financial delays remain development examples only.

## Goals / Non-Goals

Share one in-memory snapshot across authenticated screens. Exclude push, financial decisions and persistence.

## Decisions

Inject an external notice source behind the presentation model. Test fixtures and explicitly selected development previews supply example records. In standard mode use the existing authenticated session request, validate the response, retain source order and use the first active item for the summary; opening a tab does not imply a read or resolution mutation. Unknown or unavailable data never becomes a confirmed empty result.

## Risks / Trade-offs

Dispose of all snapshots on logout or session replacement and ignore late completions. The count represents active contracts, not unread events. The finance queue requires FINANCE and the orders list is user-scoped. Neither is an input to manager notices.
