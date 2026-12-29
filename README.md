# ShoppingAPI

NestJS API for the shopping app. This first cut exposes a status route and Swagger, and connects to Postgres through TypeORM. There are no shopping features, entities, or migrations yet.

## Stack

- NestJS 10
- TypeORM + PostgreSQL
- Swagger at `/api`
- Docker Compose for local app + Postgres, and a separate deploy file for the homeserver

Main configuration also loads JWT, throttle, Redis, cache, frontend, and Sentry values. Those providers are not wired yet.

## Run locally with Docker

```bash
cp .env.example .env
```

Fill `.env` with real secrets before starting anything. Set `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, and `JWT_SECRET`. Local Compose reads the Postgres user, password, and database from those values and fails if they are unset.

```bash
docker compose up --build
```

- Health: http://localhost:3000/health
- Swagger: http://localhost:3000/api

Inside Compose the app uses `DB_HOST=postgres`. On the host, `.env` keeps `DB_HOST=localhost`.

## Run on the host

Fill `.env` first, start Postgres (`docker compose up postgres`), then:

```bash
npm install
npm run start:dev
```

## Checks

Pull requests to `main` and `development` run Lint, Prettier, Type, Jest, Secrets, and Gitleaks. Run the same checks locally before pushing:

```bash
npm run check
```

`npm run check` runs ESLint, Prettier, TypeScript, Jest, the tracked secret-file scan, and Gitleaks `8.30.1`. The Gitleaks script caches the pinned archive, re-checks its checksum on every run, and scans git history. Do not commit a filled `.env`.

## Homeserver deploy

On the homeserver the app joins the shared `infra` network and uses the existing Postgres and Redis containers. It does not publish host ports.

```bash
docker compose -f docker-compose.deploy.yml up -d --build
```

Caddy serves the API at `/shopping-api/`:

- Health: http://100.81.14.101/shopping-api/health
- Swagger: http://100.81.14.101/shopping-api/api

Homeserver `.env` must point `DB_HOST` at `postgres` and `REDIS_HOST` at `redis`, with the `shopping_api` database credentials.

## Status

`GET /health` returns `{ status, timestamp, uptime }`.
