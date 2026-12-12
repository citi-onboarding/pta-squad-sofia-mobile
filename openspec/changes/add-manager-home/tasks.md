## 1. SDD

- [x] 1.1 Review and approve the proposal, specs, design and tasks. Run `pnpm exec openspec validate add-manager-home --strict`.

Each block below is one Red, Green and Refactor cycle. The developer writes and
reviews the tests. Each phase change needs explicit approval. Red runs the
narrowest test and records the failure on the assertion; Green reruns it with
the minimum implementation; Refactor keeps the same tests green. Use
`@test/render` and `@test/mocks/http`.

## 2. Block 1: indicator data

- [x] 2.1 Red: tests for the week change, money and Recife dates, and the indicator service (valid, null fields, invalid payload, HTTP errors, request address).
- [x] 2.2 Green: percent change, shared formatting and the indicator service.
- [x] 2.3 Refactor and verify the same tests.

## 3. Block 2: session and cache

- [x] 3.1 Red: tests for aggregate-only storage, corrupted data, pending response and pending save at session end, sign-out with failing steps, and removal on sign-out, expiry, role loss and new sign-in.
- [x] 3.2 Green: install AsyncStorage with `pnpm exec expo install` and an exact pin, add the cache and connect it to the session.
- [x] 3.3 Refactor and verify the same tests, including the existing session tests. Run `pnpm run doctor`.

## 4. Block 3: home and offline

- [x] 4.1 Red: tests for loading, error, indicators, at-risk action, pull to refresh, sample gating, offline with app open, native offline start, reconnection, and updates to the empty-tab and offline entry tests.
- [x] 4.2 Green: install NetInfo with `pnpm exec expo install` and an exact pin; add the connectivity hook, home view, navy offline notice, provider wiring, offline guard, sample option in `env.ts` and `.env.example`.
- [x] 4.3 Refactor and verify the same tests. Run `pnpm run doctor`.

## 5. Block 4: customers at risk

- [x] 5.1 Decide the message for a null `calculatedAt` and add its scenario to the spec.
- [x] 5.2 Red: tests for the service and list (extra fields, order, null values, empty, loading, error, offline, nothing stored).
- [x] 5.3 Green: the `risk-customers` feature and its wiring; remove the temporary views from `auth`.
- [x] 5.4 Refactor and verify the same tests.

## 6. Block 5: web and tabs

- [x] 6.1 Red: tests for the manifest, document tags, absence of a service worker and tab appearance.
- [x] 6.2 Green: `public/manifest.json`, icons, `src/app/+html.tsx`, `vercel.json` and tab icons and colors.
- [x] 6.3 Refactor and verify the same tests.
- [x] 6.4 Align the manager header, indicator and risk cards, two-tab bar,
      desktop web frame and decorative sign-in SVGs with the approved visual
      reference. Cover the changes with focused regression tests and export web.
- [x] 6.5 Compare the home and risk list with the official `appScreen()` in
      Chromium at 390 × 844 and 1920 × 1080. Capture both layouts and check
      tab label fit and horizontal overflow.
- [x] 6.6 Apply the video reference to the compact white header, scrollable
      screen headings, risk card monograms and navy two-tab bar. This
      interim layout was superseded by the official prototype in 6.8.
- [ ] 6.7 Verify the mobile app against the target portal deployment. API
      PR #34 is integrated.
- [x] 6.8 Restore the official `appScreen()` header, account menu sequence,
      sales and risk card hierarchy and white two-tab bar. Preserve the
      existing session and offline behavior.

## 7. Consolidation

- [x] 7.1 Update the README and write `docs/changes/add-manager-home.md`; evaluate an ADR for the session and cache decisions.
- [ ] 7.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm run doctor` and `pnpm build` (outside OneDrive) and record the real output.
- [ ] 7.3 Check Android and web at two sizes, and the installed app on iPhone Safari and Android Chrome, including sign-in inside the installed app.
- [ ] 7.4 With authorization, publish on Vercel, add the origin to the API `CORS_ORIGINS` and reload each destination.
- [ ] 7.5 Prepare the `[task:S3-01]` pull request declaring the new native build.

## Follow-up for PR #8

- [x] Verify scrolling headers, fixed tabs, paired customer cards, refresh feedback and risk navigation. Chrome verified the refresh action and that the tabs held their position as the risk header scrolled away at 390×844 and 1920×1080.
- [ ] Compare the result with the recording at the four target viewports.

Avisos (US-017), order totals, overdue amounts, seller breakdown, extended risk details and contact registration require separate scope and contract confirmation.
