# NearBite

Discover nearby restaurants on a Google Map, browse details and reviews, and save favorites — all without creating an account.

## Architecture

```
┌──────────┐     ┌──────────┐     ┌──────────┐
│ frontend │────▶│ backend  │────▶│ Postgres │
│  :8080   │     │  :3000   │     │  :5432   │
└──────────┘     └──────────┘     └──────────┘
                      │
                      ▼
              ┌──────────────┐
              │ Google Places │
              │     API       │
              └──────────────┘
```

- **Frontend** — Vite + React + TypeScript, Material UI, Google Maps via `@vis.gl/react-google-maps`
- **Backend** — Express + TypeScript, Prisma ORM, Google Places API integration
- **Database** — PostgreSQL (stores only user↔restaurant favorites)
- **Monorepo** — npm workspaces with shared TypeScript types in `packages/shared/`

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- (For local development) Node.js 22+, npm 11+

## Quick Start (Docker)

```bash
# 1. Clone the repo
git clone <repo-url> && cd nearbite

# 2. Set up environment
cp .env.example .env
# Edit .env and add your Google Places API key if using live mode

# 3. Start all services
npm run docker:up
```

The app will be available at:

- **Frontend:** http://localhost:8080
- **Backend:** http://localhost:3000

## Local Development

```bash
# Install all workspace dependencies
npm install

# Start backend (requires a running Postgres)
cd backend
cp .env.example .env    # edit with your local DB credentials
npm run prisma:migrate:dev
npm run dev             # → http://localhost:3000

# Start frontend (in another terminal)
cd frontend
cp .env.example .env    # edit with your backend URL and Maps API key
npm run dev             # → http://localhost:5173
```

## Environment Variables

### Root (Docker Compose)

| Variable                 | Purpose                    |
| ------------------------ | -------------------------- |
| `GOOGLE_PLACES_API_KEY`  | Google Places API key      |
| `GOOGLE_PLACES_API_MODE` | `mock` (default) or `live` |

### Backend (`backend/.env`)

| Variable                 | Purpose                                                  |
| ------------------------ | -------------------------------------------------------- |
| `DATABASE_URL`           | Postgres connection string                               |
| `GOOGLE_PLACES_API_KEY`  | Google Places API key                                    |
| `GOOGLE_PLACES_API_MODE` | `mock` — local JSON fixtures; `live` — Google Places API |
| `ALLOWED_CORS_URLS`      | Comma-separated allowed origins                          |

### Frontend (`frontend/.env`)

| Variable                   | Purpose                        |
| -------------------------- | ------------------------------ |
| `VITE_BACKEND_URL`         | Backend API base URL           |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps JavaScript API key |

## Mock Mode vs Live Mode

Set `GOOGLE_PLACES_API_MODE=mock` to use 8 hand-crafted fake restaurants near Zagreb city center — no API key needed, no costs.

Set `GOOGLE_PLACES_API_MODE=live` to use real Google Places data. Requires a valid Google Places API key with **Places API** and **Maps JavaScript API** enabled.

## API Endpoints

| Method   | Path                                                  | Description               |
| -------- | ----------------------------------------------------- | ------------------------- |
| `GET`    | `/api/v1/health`                                      | Health check              |
| `GET`    | `/api/v1/search?lat=&lng=&minRating=&page=&pageSize=` | Search nearby restaurants |
| `GET`    | `/api/v1/restaurants?ids=id1,id2`                     | Get restaurant details    |
| `GET`    | `/api/v1/favorites`                                   | List user's favorites     |
| `POST`   | `/api/v1/favorites`                                   | Add a favorite            |
| `DELETE` | `/api/v1/favorites/:id`                               | Remove a favorite         |

All `/api/v1/*` endpoints (except `/health`) require `Authorization: Bearer <fingerprint>` header.

## Security Note

The app uses browser fingerprinting (fingerprint-js) to identify users without a login system. The fingerprint is passed as a Bearer token to the API. **This is not real authentication** — the fingerprint can be trivially spoofed. This is an intentional trade-off for the MVP to avoid a login system.

## Docker Scripts

| Command                | Description        |
| ---------------------- | ------------------ |
| `npm run docker:up`    | Start all services |
| `npm run docker:down`  | Stop all services  |
| `npm run docker:build` | Rebuild all images |

## Prisma Migrations

Migrations are created during development and committed to the repo:

```bash
cd backend
npx prisma migrate dev --name <description>
```

In Docker Compose, `prisma migrate deploy` applies all committed migrations automatically on container start.
