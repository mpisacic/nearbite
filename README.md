# NearBite

Find somewhere to eat nearby. NearBite shows restaurants around a point on a map,
lets you open any of them for full details and reviews, and lets you save the ones worth
coming back to — with your own comment — without creating an account.

![The NearBite map view: restaurant markers around the search point, with the searched radius drawn and a minimum-rating filter](docs/screenshot.png)

Two pages:

- **Map** (`/`) — restaurants near the current search point as markers. Click a marker for a
  summary popup, then **View Details**. Move the search anywhere by clicking the map, filter by
  minimum rating, and toggle the searched-area overlay.
- **Restaurant details** (`/restaurant/:id`) — photo, rating, opening hours, contact info and reviews.

## What you need before you start

1. **Docker + Docker Compose** — [install guide](https://docs.docker.com/get-docker/)
2. **A Google Maps Platform API key** with these three APIs enabled in your Google Cloud project:
   - **Places API (New)** — restaurant search and details
   - **Geocoding API** — turning the map point into a readable place name
   - **Maps JavaScript API** — rendering the map in the browser

   All three can share one key. There is no offline/mock mode — without a working key the map
   loads but no restaurants come back.

   **Don't have a key?** You can create a demo key in a couple of minutes at
   [developers.google.com/maps/demo-key](https://developers.google.com/maps/demo-key) — that's
   enough to run this project end to end.

For local development without Docker you also need **Node.js 22+** and **pnpm 11+**.

## Run it (Docker)

### The quick way

```bash
git clone <repo-url>
cd nearbite

pnpm run setup
```

The setup script checks that Docker Compose and Node.js 22+ are available, asks for your Google
API key, writes all three `.env` files, installs dependencies and builds the images. Then start
everything with `docker compose up`.

### The manual way

```bash
git clone <repo-url>
cd nearbite

cp .env.example .env
```

Open `.env` and fill in your key in both places:

```ini
GOOGLE_PLACES_API_KEY=your-key-here      # used by the backend (server-side)
VITE_GOOGLE_MAPS_API_KEY=your-key-here   # used by the browser (baked into the bundle at build time)
VITE_BACKEND_URL=http://localhost:3000
```

Then:

```bash
pnpm docker:up
```

That builds all three images, starts Postgres, waits for it to be healthy, applies the Prisma
migrations automatically, and starts the API and web server.

| Service  | URL                                      |
| -------- | ---------------------------------------- |
| **App**  | http://localhost:8080                    |
| API      | http://localhost:3000/api/v1             |
| API docs | http://localhost:3000/api/v1/docs        |
| Postgres | `localhost:5432` (`nearbite`/`nearbite`) |

Stop with `pnpm docker:down`. After changing source or env vars, rebuild with
`pnpm docker:build` — the frontend key is compiled into the static bundle, so a plain restart
will not pick it up.

## Run it (local development)

Needs a Postgres instance you can point at.

```bash
# from the repo root — installs all workspaces at once
pnpm install
```

**Backend:**

```bash
cd backend
cp .env.example .env          # set DATABASE_URL and GOOGLE_PLACES_API_KEY
pnpm prisma:migrate:dev    # creates the schema
pnpm dev                   # → http://localhost:3000
```

**Frontend** (second terminal):

```bash
cd frontend
cp .env.example .env          # set VITE_BACKEND_URL and VITE_GOOGLE_MAPS_API_KEY
pnpm start                 # → http://localhost:5173
```

Port 5173 is already in the backend's default `ALLOWED_CORS_URLS`, so no extra CORS setup is needed.

## Environment variables

**Root `.env`** — read by `docker-compose.yml` only.

| Variable                   | Required | Purpose                                      |
| -------------------------- | -------- | -------------------------------------------- |
| `GOOGLE_PLACES_API_KEY`    | yes      | Passed to the backend container              |
| `VITE_GOOGLE_MAPS_API_KEY` | yes      | Baked into the frontend bundle at build time |
| `VITE_BACKEND_URL`         | no       | Defaults to `http://localhost:3000`          |
| `POSTGRES_USER`            | no       | Postgres user; defaults to `nearbite`        |
| `POSTGRES_PASSWORD`        | no       | Postgres password; defaults to `nearbite`    |
| `POSTGRES_DB`              | no       | Postgres database; defaults to `nearbite`    |

The `POSTGRES_*` defaults exist so `docker compose up` works with no setup on a
throwaway local database. Override them for any deployment that outlives your
machine — compose feeds them to both the `db` service and the backend's
`DATABASE_URL`.

**`backend/.env`** — local development only; in Docker these come from compose.

| Variable                         | Required | Purpose                                                     |
| -------------------------------- | -------- | ----------------------------------------------------------- |
| `DATABASE_URL`                   | yes      | Postgres connection string                                  |
| `GOOGLE_PLACES_API_KEY`          | yes      | Places + Geocoding calls                                    |
| `ALLOWED_CORS_URLS`              | yes      | Comma-separated allowed origins                             |
| `PORT`                           | no       | Defaults to `3000`                                          |
| `UPSTREAM_RATE_LIMIT_PER_MINUTE` | no       | Per-caller limit on the Google-backed routes (default `60`) |
| `LOG_LEVEL`                      | no       | `debug` / `info` / `warn` / `error`; defaults to `info`     |

The backend fails fast on startup if a required variable is missing.

**`frontend/.env`**

| Variable                   | Required | Purpose                 |
| -------------------------- | -------- | ----------------------- |
| `VITE_BACKEND_URL`         | yes      | Backend API base URL    |
| `VITE_GOOGLE_MAPS_API_KEY` | yes      | Maps JavaScript API key |

## API

Interactive docs (Swagger UI) at `/api/v1/docs`, raw OpenAPI at `/api/v1/docs.json`.

| Method   | Path                                             | Description                                         |
| -------- | ------------------------------------------------ | --------------------------------------------------- |
| `GET`    | `/api/v1/health`                                 | Health check                                        |
| `GET`    | `/api/v1/docs`                                   | Swagger UI                                          |
| `GET`    | `/api/v1/search?latitude=&longitude=&minRating=` | Restaurants within 1.5 km of a point                |
| `GET`    | `/api/v1/restaurant?id=<placeId>`                | Full details for one restaurant                     |
| `GET`    | `/api/v1/geocode?latitude=&longitude=`           | Reverse-geocode a point to a place name             |
| `GET`    | `/api/v1/favorites`                              | List the caller's favourites                        |
| `POST`   | `/api/v1/favorites`                              | Add a favourite (`restaurantId`, `name`, `comment`) |
| `DELETE` | `/api/v1/favorites/:id`                          | Remove a favourite                                  |

Everything except `/health` and the docs routes requires an `Authorization: Bearer <fingerprint>`
header.

## How it works

```
┌──────────┐     ┌──────────┐     ┌──────────┐
│ frontend │────▶│ backend  │────▶│ Postgres │
│  :8080   │     │  :3000   │     │  :5432   │
└──────────┘     └──────────┘     └──────────┘
                      │
                      ▼
              ┌───────────────┐
              │ Google Places │
              │  + Geocoding  │
              └───────────────┘
```

- **Frontend** — Vite + React + TypeScript, Material UI, Google Maps via `@vis.gl/react-google-maps`,
  TanStack Query for server state, zustand for map settings
- **Backend** — Express + TypeScript, Prisma ORM, zod for request validation, Google Places
  API (New), Vitest + supertest for tests
- **Database** — PostgreSQL, storing only favourites
- **Monorepo** — pnpm workspaces, with request/response types shared through `packages/shared/`
  so the two sides cannot drift apart

The Google API key never reaches the browser for Places calls — the backend proxies them, caches
responses in memory, and the frontend only ever talks to our own API.

### Design decisions

**"Nearby" means 1.5 km.** Any radius is arbitrary, so it should be justified rather than
assumed. 1.5 km is roughly a 20-minute round trip on foot, which is what actually fits in a lunch
break — far enough to give real choice, close enough that everything returned is genuinely
walkable. The radius is drawn on the map (toggleable) so the search area is never a guess.

**Favourites are restaurant-scoped.** A favourite is a place you'd go back to, so it hangs off a
restaurant rather than an arbitrary map coordinate — that way the saved name, address and rating
stay accurate, and the comment sits alongside real data instead of a bare pin.

**No login.** The app identifies a browser with a FingerprintJS ID, sent as a Bearer token, so
favourites survive a refresh without an account standing between the user and lunch.

> ⚠️ This is **not authentication**. The fingerprint is attacker-controlled, so anyone can present
> another user's ID and read or delete their favourites. It is a deliberate trade-off to keep the
> app account-free; a real deployment needs proper sessions.

### Backend architecture

Request flow, with each layer depending only on the one below it:

```
route ──▶ service ──▶ repository ──▶ Postgres
   │         │
   │         └──▶ HttpClient ──▶ Google Places / Geocoding
   │
   └──▶ zod schema (validation)
```

- **Routes** (`src/routes/`) are factories that take their service as an argument. They validate,
  delegate, and hand the result to `sendResult` — no branching on status codes per route.
- **Validation** (`src/validation/`) happens once, at the boundary. `withValidation` parses
  `query` / `body` / `params` against a zod schema and passes the typed, stripped value to the
  handler. Unknown body keys are dropped rather than forwarded to Prisma, and coordinates are
  range-checked so out-of-range values never reach (and never get billed by) Google.
- **Services** (`src/services/`) hold business rules and own the mapping from failure to HTTP
  status. They return `ServiceResult<T>` instead of throwing.
- **Repositories** (`src/repositories/`) are the only code that knows about Prisma. They return
  domain objects or throw `RepositoryError` with a persistence-level `kind`
  (`conflict`, `not_found`, `unavailable`, …); the service turns that into a status code. The
  database layer has no opinion about HTTP.
- **Upstream calls** go through the `HttpClient` interface (`src/http/client.ts`) rather than
  `fetch` directly. `GoogleApiClient` translates Google's HTTP statuses into a neutral
  `UpstreamError` kind — the same shape `RepositoryError` uses on the persistence side, so both
  outbound seams report failures identically and neither provider's semantics leak into shared
  code. The body is read as well as the status, because Google reports a rejected API key as a
  `400` — the same status as a caller's malformed place ID. Those are classified `misconfigured`
  and answered with a `502`, so a broken deployment is never reported as the caller's fault.
- **Caching** is handled entirely by middleware: it serves GETs from the cache and invalidates a
  collection on any successful write to it. Routes do not know a cache exists. The cache sits in
  front of the rate limiter deliberately — a cache hit costs nothing upstream, so it should not
  spend a caller's quota.
- **Composition** happens in one place: `createDependencies()` in `src/container.ts` builds the
  real `PrismaClient` and `GoogleApiClient`; `createApp(deps)` wires them into the router tree.
  Nothing constructs its own dependencies, which is what makes the whole thing testable.

Every `async` route handler is wrapped in `asyncHandler`. Express 4 does not forward rejected
promises from async handlers — an unwrapped throw leaves the request hanging instead of reaching
the error middleware.

### Operations

**Correlation.** Every request is assigned an id (or reuses a well-formed inbound `X-Request-Id`),
echoed back in the response header and included in 5xx error bodies. The id and the caller are
held in an `AsyncLocalStorage` context, so every log line downstream carries them without a single
service or repository signature mentioning logging. Logs are one JSON object per line.

**Rate limiting.** The Google-backed routes are limited per caller per minute
(`UPSTREAM_RATE_LIMIT_PER_MINUTE`, default 60); the favourites routes hit our own database and are
not limited. Two honest caveats: the store is in-process, so with N replicas the effective limit is
N×, and the key is the client-chosen bearer token, so it can be rotated for a fresh bucket. This is
a guard against accidental hammering of a paid API, not a security control — that needs the real
sessions the fingerprint shortcut defers.

**Headers.** `helmet()` is applied globally, with a CSP relaxed just enough for Swagger UI's inline
assets.

## Tests

```bash
pnpm test          # from the repo root, or from backend/
pnpm typecheck
```

Vitest, with no database and no network: `createTestApp()` builds the real app over a
`FakeHttpClient` and an `InMemoryFavoritesRepository` (`backend/src/test/`). The suite covers
service behaviour in isolation and the full HTTP surface through supertest — auth, validation,
error mapping, ownership rules, and cache hit/invalidation.

## Scripts

| Command             | Description                             |
| ------------------- | --------------------------------------- |
| `pnpm run setup`    | Interactive first-time setup            |
| `pnpm docker:up`    | Start all services                      |
| `pnpm docker:down`  | Stop all services                       |
| `pnpm docker:build` | Rebuild all images                      |
| `pnpm test`         | Run the backend test suite              |
| `pnpm typecheck`    | Type-check both workspaces, in parallel |
| `pnpm format`       | Format the repo with Prettier           |
| `pnpm format:check` | Check formatting without writing        |

## Database migrations

Migrations live in `backend/prisma/migrations/` and are committed. In Docker, the entrypoint runs
`prisma migrate deploy` on every start, so a fresh database is set up automatically.

To change the schema during development:

```bash
cd backend
pnpm exec prisma migrate dev --name <description>
```

## Dependencies and supply chain

The project uses pnpm workspaces. `packageManager` in the root `package.json` pins the exact
pnpm version, so `corepack enable` gives every contributor and every Docker build the same
resolver.

Four rules are enforced by config rather than convention:

- **Every version is exact.** No `^` or `~` anywhere, and `save-exact=true` in `.npmrc` keeps it
  that way, so `pnpm add` cannot reintroduce a range. Two installs of the same commit always
  resolve identically.
- **Install scripts are deny-by-default.** pnpm runs no dependency lifecycle script unless it is
  listed in `allowBuilds` in `pnpm-workspace.yaml`. Only Prisma and esbuild are allowed — each
  genuinely needs it. A new dependency that wants to run code at install time fails the install
  until somebody makes that call deliberately. The `@scarf/scarf` analytics reporter that arrives
  transitively via `swagger-ui-express` is explicitly blocked.
- **New releases wait.** `minimumReleaseAge: 10080` refuses any version published in the last
  seven days. Compromised releases are typically caught and pulled within hours, so the cooldown
  covers the window in which a hijacked package is most dangerous.
- **The lockfile is the source of truth.** `pnpm-lock.yaml` is committed, both Docker builds run
  `pnpm install --frozen-lockfile`, and `verify-deps-before-run=error` makes any script fail if
  `node_modules` has drifted from the lockfile.

`pnpm audit` reports no known vulnerabilities. One transitive pin is corrected in the `overrides`
block of `pnpm-workspace.yaml`; it is commented with the reason and should be removed once
upstream moves.

## License

[MIT](LICENSE) © 2026 Martin Pisacic.

The screenshot in this README shows map tiles and place data from Google Maps, which remain
Google's and are used under their attribution terms — the MIT grant above covers this project's
own code and assets, not that third-party content.
