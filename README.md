# DistriLux Order Portal — Mobile

The mobile app of the DistriLux order portal connects to the portal API
(`pta-squad-sofia-api`). Sign in with a DistriLux sales manager account to
open `Início`, with the weekly indicators, and `Clientes em risco`, with the
customers at risk.

## Run the DistriLux app locally

1. **Start the portal API** from `pta-squad-sofia-api` (see its README) and
   check that [http://localhost:3001/health/live](http://localhost:3001/health/live)
   answers `{"status":"ok"}`.
2. **Install and configure**

   ```bash
   pnpm install --frozen-lockfile
   cp .env.example .env
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env`. Set
   `EXPO_PUBLIC_API_URL` for where the app runs:

   | Where the app runs   | `EXPO_PUBLIC_API_URL`                |
   | -------------------- | ------------------------------------ |
   | Web or iOS simulator | `http://localhost:3001`              |
   | Android emulator     | `http://10.0.2.2:3001`               |
   | Physical device      | `http://<your-computer-LAN-IP>:3001` |

3. **Run** with `pnpm web` in a browser or build and run the Android app with
   `pnpm exec expo run:android`. SecureStore, NetInfo, AsyncStorage and the
   branded splash require a new native build. Set the API address for the target before starting
   and sign in with a sales manager account.

### Indicators, offline and sample data

- Only the aggregate indicators and the time they were saved are kept on the
  device. The customers at risk are never saved.
- A connection lost with the app open shows the saved numbers. The native app
  also starts offline with a saved session. The web app has no service worker,
  so it cannot be opened or reloaded without a connection.
- While the API does not serve the indicators, set
  `EXPO_PUBLIC_USE_SAMPLE_DATA=true` to see sample numbers, labeled
  "Dados de exemplo". It only works in a development build.

### Publish and install the web app

`vercel.json` runs `pnpm expo export -p web` and publishes `dist`. Set
`EXPO_PUBLIC_ENV=production` and an HTTPS `EXPO_PUBLIC_API_URL` before the
build, and add the exact published origin, without a trailing slash, to the
API `CORS_ORIGINS`. Install steps for iPhone and Android are in
[ADR-0001](docs/adr/0001-app-distribution.md).

### Troubleshooting

- **Sign-in cannot reach the portal in the browser.** Check that the API is running and that
  `/health/live` answers. The API's `docker-compose.yml` already allows
  `http://localhost:8081` in `CORS_ORIGINS`, so no override is needed. Only add
  an origin there if you serve the web build from another address or port.
- **A physical device cannot reach the API:** both devices must be on the same
  Wi-Fi. On Windows, set the network to Private and allow ports 3001 and 8081
  in the firewall. Some routers isolate devices; use the web or the Android
  emulator instead.
- **`pnpm install` fails with an engine error.** Use Node.js 24 from `.nvmrc`.
- **`format:check` flags most files on Windows:** clone with
  `git clone -c core.autocrlf=false <url>`.

## Stack

| Layer   | Choice                                            |
| ------- | ------------------------------------------------- |
| Runtime | Expo SDK 57 · React Native 0.86 · React 19        |
| Routing | expo-router (file-based, `src/app/`)              |
| Styling | NativeWind 4 (Tailwind 3) with tokens             |
| Tests   | Jest (jest-expo) + Testing Library                |
| Quality | ESLint flat config + Prettier + TypeScript strict |
| Package | pnpm (pinned) · Node 24 LTS (pinned via `.nvmrc`) |

## Getting started

Requires Node 24 LTS (`nvm use`) and pnpm through Corepack. Do **not** swap the
package manager: `pnpm-lock.yaml` is the versioned lockfile and CI installs with
`--frozen-lockfile`.

```bash
corepack enable
pnpm install
pnpm web
```

| Command              | What it does                                                        |
| -------------------- | ------------------------------------------------------------------- |
| `pnpm start`         | Expo dev server                                                     |
| `pnpm android`       | opens on a connected device or emulator                             |
| `pnpm web`           | opens in the browser                                                |
| `pnpm lint`          | ESLint, zero warnings tolerated                                     |
| `pnpm typecheck`     | `tsc --noEmit`                                                      |
| `pnpm test`          | Jest                                                                |
| `pnpm test:coverage` | Jest with the coverage gate                                         |
| `pnpm test:tooling`  | `node --test` suites for the repository scripts                     |
| `pnpm spec:validate` | strict OpenSpec validation                                          |
| `pnpm skills:check`  | checks that Claude Code and Codex can discover every agent skill    |
| `pnpm skills:sync`   | regenerates the Claude Code skills mirror                           |
| `pnpm verify`        | typecheck, lint, test, tooling tests, OpenSpec, and skills together |
| `pnpm build`         | `expo export` — bundles for Android, iOS, and web into `dist/`      |
| `pnpm run doctor`    | `expo-doctor` — checks the SDK dependency set                       |
| `pnpm format`        | Prettier, writing in place                                          |
| `pnpm format:check`  | Prettier, checking only                                             |

Before opening a PR, run `pnpm format:check`, `pnpm verify`, and
`pnpm test:coverage` — plus `pnpm build` and `pnpm run doctor` when dependencies
or `app.json` change. Use `pnpm run doctor`: a bare `pnpm doctor` runs pnpm's
built-in command instead.

### iOS

iOS is not verifiable on Windows. The local matrix is Android + web; iOS needs an
EAS Build or a pairing session on a macOS machine.

Use `pnpm exec expo run:ios` on macOS or install a compatible development
build on the device. The manager's installable web delivery is tracked in
[ADR-0001](docs/adr/0001-app-distribution.md).

## Environment

Copy the example and fill it in:

```bash
cp .env.example .env
```

`.env` is not versioned; [`.env.example`](.env.example) is, and it lists every
variable the app reads. They are read through
[`src/config/env.ts`](src/config/env.ts) — the only place allowed to touch
`process.env`, so declare a new variable there too or the rest of the codebase
never sees it.

Only `EXPO_PUBLIC_*` variables reach the bundle, and they are inlined into it at
build time: they are **public by definition**. Never put a secret there.

## AI-assisted workflow

Work starts as an OpenSpec change in `openspec/changes/`, its scenarios become
tests in a Red → Green → Refactor cycle, and the change closes with a summary in
`docs/changes/` and, when warranted, an ADR in `docs/adr/`. The CITi agent
skills in `.agents/skills/` run each step in Claude Code (`/citi-playbook`) and
Codex (`$citi-playbook`). The rules live in [AGENTS.md](AGENTS.md); the setup is
in [CONTRIBUTING.md](CONTRIBUTING.md).

## Architecture

Code is organized by feature, and the boundaries are enforced by the linter, not
by convention alone.

```
src/app/        routes and layouts — no logic
src/features/   domain modules, isolated from each other
src/shared/     reusable components, hooks and utils
src/services/   http and storage — the boundary with the outside world
```

- [Architecture overview](docs/architecture/overview.md) — the layers and the seven rules
- [Folder structure](docs/architecture/folder-structure.md)
- [Decisions](docs/architecture/decisions.md) — why the stack looks like this
- [Testing conventions](docs/conventions/testing.md)
- [OpenSpec config](openspec/config.yaml) — context and rules for specifications
- [ADRs](docs/adr/README.md) and [change summaries](docs/changes/README.md)
- [Future improvements](docs/future-improvements.md) — deliberately deferred work
- [AGENTS.md](AGENTS.md) — the rules AI agents follow
- [CONTRIBUTING.md](CONTRIBUTING.md) — setup, branches, and gates

## Contributing

Branch off `develop`, open a PR against it, and keep the checks green — CI runs
a basic check on every pull request (formatting and `pnpm verify`: typecheck,
lint, tests, OpenSpec, skills). Export, audit, and `expo-doctor` run locally. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

See [LICENSE](LICENSE).
