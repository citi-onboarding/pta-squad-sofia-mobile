## 1. SDD

- [x] 1.1 Read the example feature and the HTTP client before removing the example
- [x] 1.2 Run `pnpm spec:validate` and fix any issue

## 2. Red

- [x] 2.1 Developer writes the automated tests for every scenario before any production code
- [x] 2.2 Test: the service requests `/health/live` at `EXPO_PUBLIC_API_URL` and returns the payload
- [x] 2.3 Test: the service rejects an unexpected payload and lets an `HttpError` through
- [x] 2.4 Test: the screen shows "Verificando API..." while the check is pending
- [x] 2.5 Test: the screen shows "API online" when the check succeeds
- [x] 2.6 Test: the screen shows "API fora do ar" for an error, no connection, a timeout, or an unexpected payload
- [x] 2.7 Test: "Tentar novamente" checks the API again
- [x] 2.8 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Add the health type, the service, the hook, and the screen under `src/features/api-connectivity/`
- [x] 3.2 Export the screen through `index.ts` and render it from `src/app/index.tsx`
- [x] 3.3 Delete `src/features/example/` and fix anything that breaks
- [x] 3.4 Run the tests and confirm they pass

## 4. Refactor

- [x] 4.1 Improve names and structure without changing behavior, keeping all tests green
- [x] 4.2 Run `pnpm verify` (typecheck, lint, tests, tooling, specs, skills)

## 5. Consolidation

- [x] 5.1 Point `.env.example` at the portal API and confirm it and `app.json` have no ERP key
- [x] 5.2 Update `README.md` with the steps to run the app against the local API
- [x] 5.3 Check by hand on web with the local API: online, offline, and retry
- [x] 5.4 Run `pnpm format:check`, `pnpm verify`, and `pnpm test:coverage`
- [x] 5.5 Write `docs/changes/api-connectivity.md` from `docs/templates/change.md` and confirm no ADR is needed
- [ ] 5.6 Open the pull request to `develop` with the repository template
