# Dairy Shop - LPS Architecture Replica

A full-stack **dairy products store** that copies the architecture, coding patterns and conventions of the **LPS Legal Platform** monorepo. It includes:

- Product catalogue CRUD: list view, detail view, add, edit and delete (add, edit and delete are admin-only)
- Accounts with **JWT login**: register, sign in, sign out; carts and orders are private to their owner
- Shopping cart: add, update and remove items, clear the cart, live totals
- Order summary and transactional order submission
- Order history

## Purpose

This is a learning and reference project. It shows, end to end, how a request flows through the LPS-style layers: Next.js UI → TanStack Query / Zustand → FetchClient → (API Gateway or local Express) → Middy middleware chain → Lambda handler → tsyringe service → repository → TypeORM → PostgreSQL. It is small enough to read in one sitting and complete enough to run locally.

## Tech stack

| Area         | Technology                                                                               |
| ------------ | ---------------------------------------------------------------------------------------- |
| Monorepo     | pnpm workspaces + catalogs, TypeScript 6 (strict, ESM)                                   |
| Frontend     | Next.js 16 (pages router, `*.page.tsx`, static export), React 19, MUI 7                  |
| Server state | TanStack Query 5                                                                         |
| Client state | Zustand 5 (persisted session, cart id, filters, checkout draft, snackbar)                |
| API handlers | AWS Lambda-style handlers wrapped with Middy 7                                           |
| Validation   | Zod 4 (request and response contracts)                                                   |
| Auth         | Email + password, `scrypt` hashes (Node `crypto`), JWT (HS256) via `jose`, Bearer header |
| DI           | tsyringe (`@singleton` services and repositories)                                        |
| ORM / DB     | TypeORM 1.x + PostgreSQL 16 (schema `dairy`)                                             |
| Local API    | Express 5 + nodemon + ts-node/esm (an API Gateway stand-in, as in LPS `packages/local`)  |
| Tests / lint | Vitest, ESLint (typescript-eslint + jsdoc), Prettier                                     |

## Repository layout

```
.
├── compose.yaml                  # Optional PostgreSQL 16 via Docker (port 5433)
├── .env.example                  # Backend env (copy to .env)
├── docs/
│   ├── architecture/
│   │   ├── application-architecture.md   # layers, package map, frontend state, ER diagram, API table
│   │   ├── authentication-flow.md        # JWT login: flow and sequence diagrams, security notes
│   │   └── request-response-flow.md      # Mermaid sequence: full request/response with file names
│   └── business/dairy-shop-workflows.md  # CRUD, cart, checkout and order workflows
└── packages/
    ├── dal/nodejs/               # @dairy/dal   - DairyORM, entities, Zod schemas, migrations, DB scripts
    ├── lambda/
    │   ├── layer/nodejs/         # @dairy/lib   - middlewares, models, repositories, services, seed
    │   └── functions/            # @dairy/lambda-functions - src/<resource>/<action>/index.ts
    ├── local/                    # @dairy/local - Express server invoking the Lambda handlers
    └── web/                      # @dairy/web   - Next.js app (pages, components, resources, stores)
```

See [docs/architecture/application-architecture.md](docs/architecture/application-architecture.md) for the full architecture, [docs/architecture/request-response-flow.md](docs/architecture/request-response-flow.md) for the end-to-end Mermaid sequence diagram, and [docs/architecture/authentication-flow.md](docs/architecture/authentication-flow.md) for the login flow and sequence diagrams.

## Prerequisites

- **Node.js ≥ 24** and **pnpm ≥ 11** (`corepack enable` or `npm i -g pnpm`)
- **PostgreSQL 16**, either:
  - **Docker**: `docker compose` (uses port **5433**), or
  - **A native install** (for example `brew install postgresql@16`) on port **5432**

## Setup and run locally

```bash
# 1. Install dependencies
pnpm install

# 2. Configure the backend environment
cp .env.example .env
cp packages/web/.env.local.example packages/web/.env.local
# Edit .env: set JWT_SECRET (at least 32 chars, for example `openssl rand -base64 48`)
# and SEED_ADMIN_PASSWORD (the first admin is created by the seed; leave empty to skip)

# 3a. Docker Postgres (matches .env.example: port 5433, dairy_user/dairy_password)
pnpm db:up

# 3b. ...or native Postgres: create the role once, then set DB_PORT=5432 in .env
psql -d postgres -c "CREATE ROLE dairy_user LOGIN PASSWORD 'dairy_password' CREATEDB;"

# 4. Create the database, run migrations and seed the 5 starter products and the admin
pnpm db:setup

# 5. Start the API (http://localhost:4000) and the web app (http://localhost:3000)
pnpm dev            # both in parallel
# or, in two terminals:
pnpm dev:api
pnpm dev:web
```

Open **http://localhost:3000**. It redirects to `/products` and shows the 5 seeded products. Anyone can browse; to use the cart and orders, register at `/register`. To manage products, sign in as the admin from `.env` (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`).

### Run the web package in Docker

The `web` Compose service builds the static site and serves it with Nginx. Start it with:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000 docker compose up --build -d web
```

Open **http://localhost:3000**. The API still needs to be running separately (for example, with
`pnpm dev:api`). The API URL is embedded at build time; pass the deployed HTTPS API URL when
building an image for a remote environment. If port 3000 is already occupied, use another host
port, for example `WEB_PORT=3001` in the command above.

Stop just the web service with `docker compose stop web`. The PostgreSQL service and its volume are
not affected.

Quick API check:

```bash
curl http://localhost:4000/heartbeat
curl http://localhost:4000/products

# Register, then call a protected endpoint with the returned token
curl -X POST http://localhost:4000/auth/register -H 'Content-Type: application/json' \
  -d '{"data":{"name":"Ann Example","email":"ann@example.com","password":"s3cret-pass-1"}}'
curl http://localhost:4000/auth/me -H "Authorization: Bearer <token from the response>"
```

The local API also exposes a read-only GraphQL product query:

```bash
curl -sS http://localhost:4000/graphql -H 'Content-Type: application/json' \
  --data-binary '{"query":"query Products($params: ProductParams) { products(params: $params) { id name price } }","variables":{"params":{"search":"milk","category":"MILK"}}}'
```

`params` may be omitted or null. Omit individual filters you do not need; explicit null values for
`search` or `category` return a GraphQL `BAD_USER_INPUT` error.

## Script reference (root `package.json`)

| Command                                                                                 | What it does                                                                                                                                                            | When to use it                                               |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `pnpm install`                                                                          | Installs all workspace packages using the shared version catalogs in `pnpm-workspace.yaml`.                                                                             | First run, and after dependency changes.                     |
| `pnpm dev`                                                                              | Runs `@dairy/local` (API on :4000) and `@dairy/web` (Next on :3000) in parallel.                                                                                        | Day-to-day development.                                      |
| `pnpm dev:api`                                                                          | `nodemon` + `ts-node/esm` Express server. It restarts on changes in `local`, `lambda` and `dal`.                                                                        | Backend-only work, or to see API logs separately.            |
| `pnpm dev:web`                                                                          | `next dev` on port 3000.                                                                                                                                                | Frontend-only work.                                          |
| `pnpm db:up` / `pnpm db:down`                                                           | `db:up` starts PostgreSQL; `db:down` stops and removes Compose containers, including web if running.                                                                    | If you use Docker instead of a native Postgres.              |
| `pnpm db:create`                                                                        | Creates the `DB_NAME` database if it does not exist (needs `CREATEDB`).                                                                                                 | First-time setup.                                            |
| `pnpm db:migrate`                                                                       | Creates the `dairy` schema if needed and runs pending TypeORM migrations.                                                                                               | After pulling new migrations.                                |
| `pnpm db:revert`                                                                        | Reverts the most recent migration.                                                                                                                                      | When undoing a migration during development.                 |
| `pnpm db:seed`                                                                          | Seeds 5 dairy products **through `ProductService`** (same DI container and rules as the API) and the first admin from `SEED_ADMIN_*`. Idempotent per SKU and per email. | After migrating a fresh DB, or to restore missing seed data. |
| `pnpm db:setup`                                                                         | Runs `db:create` → `db:migrate` → `db:seed`.                                                                                                                            | One-shot setup of a fresh database.                          |
| `pnpm typecheck`                                                                        | Runs `tsc --noEmit` in every package.                                                                                                                                   | Before committing.                                           |
| `pnpm test:unit`                                                                        | Runs Vitest unit tests (services and pricing in `@dairy/lib`).                                                                                                          | Before committing and in CI.                                 |
| `pnpm lint` / `pnpm lint:fix`                                                           | ESLint over the repo (typescript-eslint, JSDoc requirements).                                                                                                           | Code quality checks and auto-fixes.                          |
| `pnpm prettier` / `pnpm prettier:check`                                                 | Formats, or checks formatting of, `packages/**/src`.                                                                                                                    | Keeping formatting consistent.                               |
| `pnpm build:web`                                                                        | `next build` with static export into `packages/web/out`.                                                                                                                | Verifying the production build.                              |
| `pnpm dal <script>` / `pnpm lib <script>` / `pnpm local <script>` / `pnpm web <script>` | Shortcuts to run any script in one package (LPS style).                                                                                                                 | For example `pnpm dal migration:show`.                       |

Package-level extras:

- `pnpm dal migration:show`: lists applied and pending migrations.
- `pnpm dal migration:generate src/migrations/<name>`: generates a migration from entity changes.
- `pnpm lib test`: runs Vitest in watch mode.

## Environment variables

Root `.env`, read by the dal scripts, the seed script and the local API:

| Variable                               | Default                            | Description                                                |
| -------------------------------------- | ---------------------------------- | ---------------------------------------------------------- |
| `ENV_NAME`                             | `local`                            | Environment name                                           |
| `PORT`                                 | `4000`                             | Local API port                                             |
| `WEB_ORIGIN`                           | `http://localhost:3000`            | Allowed CORS origin                                        |
| `DB_HOST` / `DB_PORT`                  | `localhost` / `5433`               | PostgreSQL host and port (5432 for native)                 |
| `DB_USER` / `DB_PASS`                  | `dairy_user` / `dairy_password`    | DB credentials                                             |
| `DB_NAME` / `DB_SCHEMA`                | `dairy_shop` / `dairy`             | Database and schema                                        |
| `QUERY_LOGGING`                        | `false`                            | Set to `true` to log SQL                                   |
| `JWT_SECRET`                           | _(none, required)_                 | HS256 signing key, at least 32 characters. Keep it secret. |
| `JWT_EXPIRES_IN`                       | `8h`                               | Token lifetime, for example `15m`, `8h`, `7d`              |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_NAME` | `admin@dairy.local` / `Shop Admin` | First admin created by `pnpm db:seed`                      |
| `SEED_ADMIN_PASSWORD`                  | _(empty, no admin)_                | Password for that admin (8+ characters)                    |

`packages/web/.env.local`: `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`.

## Vercel staging deployment

The manual **Deploy Staging Vercel** GitHub Actions workflow runs lint, typecheck,
and unit tests before building and deploying to a dedicated staging Vercel project.

- Set the project's root directory to the repository root, framework preset to
  **Other**, build command to `pnpm build:web`, and output directory to
  `packages/web/out`.
- In the project's **Production** environment, set `NEXT_PUBLIC_BASE_PATH` to an
  empty value and `NEXT_PUBLIC_API_BASE_URL` to the staging HTTPS API URL. These
  values are embedded at build time; without a hosted API, API features will not
  work for remote visitors.
- Add `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and the **staging** `VERCEL_PROJECT_ID` as
  secrets in the GitHub `staging` environment. The workflow deploys with
  `--prod` to give the staging project a stable URL; do not use the production
  project's ID.
- Start the workflow from GitHub Actions. Its smoke tests access the unique
  deployment URL, which must be publicly reachable without Vercel deployment
  protection.

## Application routes

| Route                                 | Page                                                                      | Access          |
| ------------------------------------- | ------------------------------------------------------------------------- | --------------- |
| `/products`                           | Product list with search and category filter                              | public          |
| `/products/detail?id=`                | Product detail, quantity picker, add to cart (edit and delete for admins) | public          |
| `/products/new`, `/products/edit?id=` | Add or edit product form                                                  | admin           |
| `/cart`                               | Cart lines with +/- and remove, clear cart, totals, proceed to checkout   | signed in       |
| `/checkout`                           | Order summary, delivery form and place order                              | signed in       |
| `/orders`, `/orders/detail?id=`       | Your order history and order confirmation/detail                          | signed in       |
| `/login`, `/register`                 | Sign in and create an account                                             | signed-out only |

## Differences from LPS (intentional)

- **Simple authentication instead of Cognito.** The app signs its own JWTs (HS256) after an email and password login, instead of verifying Cognito tokens. The permission middleware and the `event.user` shape are the same as in LPS. See [authentication-flow.md](docs/architecture/authentication-flow.md) for what this does and does not cover (no rate limiting, password reset, email verification or refresh tokens).
- **No IaC/CDK, DMS or OneTitle integrations.** Only the application layers are replicated.
- **No React Context for app state.** LPS `contexts/<resource>` (API + queries + mutations) became `resources/<resource>`, and the global status alert became a Zustand store.
- DB credentials come from env vars only (no Secrets Manager).

## Troubleshooting

- **`Unable to reach the API`** in the UI: start `pnpm dev:api` and check `NEXT_PUBLIC_API_BASE_URL`.
- **`database "dairy_shop" does not exist`**: run `pnpm db:create` (the DB user needs `CREATEDB`).
- **`password authentication failed`**: make sure `.env` matches your Postgres role and port (5433 for Docker, 5432 for native).
- **500 on login or any signed-in call, `JWT_SECRET must be set...` in the API log**: set `JWT_SECRET` in `.env` to at least 32 characters and restart the API.
- **Cannot sign in as admin**: run `pnpm db:seed` after setting `SEED_ADMIN_PASSWORD`. The seed skips an email that already exists, so it does not change an existing password.
- **Port in use**: change `PORT` in `.env` (and `NEXT_PUBLIC_API_BASE_URL`), or run `next dev --port <n>`.
