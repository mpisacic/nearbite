# NearBite

Find somewhere to eat nearby. NearBite shows restaurants around a point on a map,
lets you open any of them for full details and reviews, and lets you save the ones worth
coming back to — with your own comment — without creating an account.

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

For local development without Docker you also need **Node.js 22+** and **npm 11+**.

## Run it (Docker)

### The quick way

```bash
git clone <repo-url>
cd nearbite

npm run setup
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
npm run docker:up
```

That builds all three images, starts Postgres, waits for it to be healthy, applies the Prisma
migrations automatically, and starts the API and web server.

| Service  | URL                                      |
| -------- | ---------------------------------------- |
| **App**  | http://localhost:8080                    |
| API      | http://localhost:3000/api/v1             |
| API docs | http://localhost:3000/api/v1/docs        |
| Postgres | `localhost:5432` (`nearbite`/`nearbite`) |

Stop with `npm run docker:down`. After changing source or env vars, rebuild with
`npm run docker:build` — the frontend key is compiled into the static bundle, so a plain restart
will not pick it up.

## Run it (local development)

Needs a Postgres instance you can point at.

```bash
# from the repo root — installs all workspaces at once
npm install
```

**Backend:**

```bash
cd backend
cp .env.example .env          # set DATABASE_URL and GOOGLE_PLACES_API_KEY
npm run prisma:migrate:dev    # creates the schema
npm run dev                   # → http://localhost:3000
```

**Frontend** (second terminal):

```bash
cd frontend
cp .env.example .env          # set VITE_BACKEND_URL and VITE_GOOGLE_MAPS_API_KEY
npm start                     # → http://localhost:5173
```

Port 5173 is already in the backend's default `ALLOWED_CORS_URLS`, so no extra CORS setup is needed.

## Environment variables

**Root `.env`** — read by `docker-compose.yml` only.

| Variable                   | Required | Purpose                                      |
| -------------------------- | -------- | -------------------------------------------- |
| `GOOGLE_PLACES_API_KEY`    | yes      | Passed to the backend container              |
| `VITE_GOOGLE_MAPS_API_KEY` | yes      | Baked into the frontend bundle at build time |
| `VITE_BACKEND_URL`         | no       | Defaults to `http://localhost:3000`          |

**`backend/.env`** — local development only; in Docker these come from compose.

| Variable                | Required | Purpose                                                 |
| ----------------------- | -------- | ------------------------------------------------------- |
| `DATABASE_URL`          | yes      | Postgres connection string                              |
| `GOOGLE_PLACES_API_KEY` | yes      | Places + Geocoding calls                                |
| `ALLOWED_CORS_URLS`     | yes      | Comma-separated allowed origins                         |
| `PORT`                  | no       | Defaults to `3000`                                      |
| `LOG_LEVEL`             | no       | `debug` / `info` / `warn` / `error`; defaults to `info` |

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
- **Backend** — Express + TypeScript, Prisma ORM, Google Places API (New)
- **Database** — PostgreSQL, storing only favourites
- **Monorepo** — npm workspaces, with request/response types shared through `packages/shared/`
  so the two sides cannot drift apart

The Google API key never reaches the browser for Places calls — the backend proxies them, caches
responses in memory, and the frontend only ever talks to our own API.

### Design decisions

**"Nearby" means 1.5 km.** Any radius is arbitrary, so it should be justified rather than assumed. 1.5 km is roughly a 20-minute round trip on
foot, which is what actually fits in a lunch break — far enough to give real choice, close enough
that everything returned is genuinely walkable. The radius is drawn on the map (toggleable) so the
search area is never a guess.

**Favourites are restaurant-scoped.** A favourite is a place you'd go back to, so it hangs off a
restaurant rather than an arbitrary map coordinate — that way the saved name, address and rating
stay accurate, and the comment sits alongside real data instead of a bare pin.

**No login.** The app identifies a browser with a FingerprintJS ID, sent as a Bearer token, so
favourites survive a refresh without an account standing between the user and lunch.

> ⚠️ This is **not authentication**. The fingerprint is attacker-controlled, so anyone can present
> another user's ID and read or delete their favourites. It is a deliberate trade-off to keep the
> app account-free; a real deployment needs proper sessions.

## Scripts

| Command                | Description                      |
| ---------------------- | -------------------------------- |
| `npm run docker:up`    | Start all services               |
| `npm run docker:down`  | Stop all services                |
| `npm run docker:build` | Rebuild all images               |
| `npm run format`       | Format the repo with Prettier    |
| `npm run format:check` | Check formatting without writing |

## Database migrations

Migrations live in `backend/prisma/migrations/` and are committed. In Docker, the entrypoint runs
`prisma migrate deploy` on every start, so a fresh database is set up automatically.

To change the schema during development:

```bash
cd backend
npx prisma migrate dev --name <description>
```
