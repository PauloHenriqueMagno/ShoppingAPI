# ShoppingAPI

NestJS API for the shopping app. It exposes health, Swagger, Google and Apple login, and the signed-in user profile.

## Stack

- NestJS 10
- TypeORM + PostgreSQL
- Swagger at `/api`
- Docker Compose for local app + Postgres, and a separate deploy file for the homeserver

JWT is wired for bearer auth. Throttle, Redis, cache, and Sentry values still load without those providers.

## Run locally with Docker

```bash
cp .env.example .env
```

Fill `.env` with real secrets before starting anything. Set `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `JWT_SECRET`, `GOOGLE_CLIENT_IDS`, and `APPLE_CLIENT_IDS`. Local Compose reads the Postgres user, password, and database from those values and fails if they are unset.

```bash
docker compose up --build
```

- Health: http://localhost:3000/health
- Swagger: http://localhost:3000/api

Inside Compose the app uses `DB_HOST=postgres`. On the host, `.env` keeps `DB_HOST=localhost`.

## Run on the host

Fill `.env` first, start Postgres (`docker compose up postgres`), then:

On the host, set `DB_HOST=localhost` when `.env` uses the Compose hostname `postgres`.

```bash
npm install
npm run migration:run
npm run start:dev
```

Generate a migration after entity changes:

```bash
npm run migration:generate -- MigrationName
```

Review the generated file and remove unrelated changes before running it.

## Auth

`POST /auth/google` accepts `{ idToken }`.

`POST /auth/apple` accepts `{ identityToken, name?, email? }`. Apple sends name and email only on the first authorization.

`POST /auth/refresh` and `POST /auth/logout` accept `{ refreshToken }`.

`GET /auth/me` returns the signed-in user.

The first login copies provider name and email when they are present. Later logins keep the stored profile. Google and Apple accounts stay separate even when they share an email.

## Profile

`GET /users/me` and `PATCH /users/me` require `Authorization: Bearer <access token>`.

`PATCH /users/me` accepts `name` and `email`. Email is trimmed, lowercased, and unique.

## Checks

Pull requests to `main` and `development` run Lint, Prettier, Type, Jest, Secrets, and Gitleaks. Run the same checks locally before pushing:

```bash
npm run check
```

`npm run check` runs ESLint, Prettier, TypeScript, Jest, the tracked secret-file scan, and Gitleaks `8.30.1`. The Gitleaks script caches the pinned archive, re-checks its checksum on every run, and scans git history. Do not commit a filled `.env`.

## Homeserver stacks

The homeserver runs two separate stacks. Public traffic never reaches the test stack.

Secrets are managed in Portainer. Do not commit a filled `.env`. Compose fails if a required Portainer variable is missing.

### Test stack

Portainer stack name: `shopping-api-test`.

This stack uses [`docker-compose.deploy.yml`](docker-compose.deploy.yml). It joins the shared `infra` network and uses the existing Postgres and Redis containers. It does not publish host ports.

Caddy serves the test API on LAN/Tailscale at `/shopping-api/`:

- Health: http://100.81.14.101/shopping-api/health
- Swagger: http://100.81.14.101/shopping-api/api

Set `SWAGGER_SERVER_URL=http://100.81.14.101/shopping-api` in the test stack.

### Public stack

Portainer stack name: `shopping-api-public`.

This stack uses [`docker-compose.public.yml`](docker-compose.public.yml). It has its own network, Postgres, Redis, production API, and Caddy proxy. Postgres and Redis are not published on the host.

The public hostname is a placeholder until a real domain exists: `https://shopping-api.example.com`. Set `SWAGGER_SERVER_URL` to that public URL. Start the Cloudflare Tunnel profile only after `TUNNEL_TOKEN` is set in Portainer:

```bash
docker compose -f docker-compose.public.yml --profile tunnel up -d
```

Public deploys use [`scripts/deploy-public.sh`](scripts/deploy-public.sh). The script builds a new API container, waits for `/health`, switches the proxy, and only then replaces the main container. If the new container is unhealthy, the live public API stays up.

Public and test stacks must use different `JWT_SECRET`, database passwords, and Redis passwords.

## Status

`GET /health` returns `{ status, timestamp, uptime }`.

`GET /users/me` returns `{ id, name, email }` for the signed-in user.

`POST /auth/google` and `POST /auth/apple` return `{ accessToken, refreshToken, user }`.
