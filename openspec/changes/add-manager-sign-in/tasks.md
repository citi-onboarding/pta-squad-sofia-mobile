## 1. SDD and distribution ADR

- [x] 1.1 Bound S3-01 to PR 1 using the card, A13, the web geometry and the API contract. Record P1–P4, the refusal-count decision, and the missing PRD v2.0 reference.
- [x] 1.2 Sync the approved C0 baseline and add the authentication and connectivity deltas.
- [x] 1.3 Validate the revised artifacts with strict OpenSpec and the repository formatter. The developer's approval applies when both checks pass.
- [x] 1.4 Write and index `docs/adr/0001-app-distribution.md` from the ADR template. Capture the December 6 decision, alternatives, installation steps and web limitations from the card.

## 2. Focused TDD cycles

Complete Red, Green and Refactor for one behavior or component group before
starting the next. The developer writes and reviews the automated tests
from [auth](specs/auth/spec.md) and [api-connectivity](specs/api-connectivity/spec.md).
In Red, run the narrowest assertion, record the expected failure and obtain
explicit approval before Green. In Green, rerun the same command after the
minimum implementation and obtain explicit approval before Refactor.
In Refactor, keep behavior and the relevant tests unchanged and green.
Use `@test/render` and `@test/mocks/http` where applicable.

- [x] 2.1 Design tokens and local fonts. Cover the approved palette, radii and typography roles, including font readiness.

- [x] 2.2 Shared button. Cover variants, loading, disabled state, label and touch size.
- [x] 2.3 Shared text field. Cover its label, invalid feedback and approved field border.
- [x] 2.4 Shared banner. Cover accessible status and failure feedback.
- [x] 2.5 Shared empty state. Cover its visible label and optional action.
- [x] 2.6 Shared status badge. Cover its accessible status and approved visual roles.
- [x] 2.7 Shared figure card. Cover its labels and numeric typography with fixture values.
- [x] 2.8 Auth adapter. Cover the four portal operations, configured address, payload validation, error mapping, and credential privacy using the real HTTP client.
- [x] 2.9 Session store. Cover refresh-token-only persistence on Android, iOS and web. Install the SDK-compatible `expo-secure-store` through `pnpm exec expo install` with an exact pin in Green and run `pnpm run doctor` after native installation or configuration changes.
- [x] 2.10 Provider restoration. Cover pending and successful restoration, native startup offline, temporary failures before and after rotation, bounded communication, manual retry without a duplicate request, and refresh `401` expiration.
- [x] 2.11 Provider renewal. Cover one shared renewal, a single retry per affected request, transient failure preservation, active role loss and revocation, expiration, and absence of scheduled renewal.
- [x] 2.12 Static entry experience. Cover the branded splash, the stationary mobile composition, focused input only on user action, pending sign-in, and the removal of startup health polling and its demonstration.
- [x] 2.13 Sign-in refusal feedback. Cover five consecutive login `401` responses for one normalized email, the portal estimate, expiry, temporary failures, independence by email, and memory-only handling.
- [x] 2.14 Restricted-access experience. Cover denial of non-manager logins and renewed sessions, cleanup, revocation and the accessible return to sign-in.
- [x] 2.15 Manager tab navigation. Cover guarded direct links, the two accessible empty tabs, and absence of indicator or risk-list data.
- [x] 2.16 Sign-out. Cover cancellation and confirmation of `Sair do app?`, immediate local cleanup during renewal, bounded revocation, delayed responses, failed logout and reopening offline after sign-out.

## 3. Consolidation

- [x] 3.1 Update the README and `.env.example` descriptions to reflect authentication as the entry point and keep `GET /health/live` as a direct local check. Align the main connectivity Purpose with the implemented behavior during OpenSpec consolidation.
- [x] 3.2 Run `pnpm format:check`, `pnpm verify` (including typecheck, lint and strict OpenSpec validation), `pnpm test:coverage`, `pnpm build`, and `pnpm run doctor`. Keep the actual output for the PR and disclose that the native change requires a new build. Expo Doctor reported six existing SDK patch mismatches.
- [ ] 3.3 Check Android and web at two sizes for static sign-in, keyboard, role rejection, tab access, safe areas, and both sign-out paths. Chromium passed at 390 × 844 and 768 × 1024 with a local API fixture. Android runtime verification is pending. Installation checks belong to PR 2.
- [x] 3.4 Write the change summary with actual validation evidence and link the distribution ADR. Review scope against S3-01 PR 1 before preparing the pull request.

## Static sign-in follow-up (S3-01)

- [ ] Verify rendered logo bounds and implement the recorded final composition, password visibility and responsive sizing. Opening motion is tracked in `add-manager-opening` (S3-X1).
