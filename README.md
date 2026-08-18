# DKR-PortaL

Internal Helpdesk CRM (ticketing), Knowledge Base, and Software/Firmware Repository for a
capital-equipment support team serving SMT (Surface Mount Technology) electronics manufacturing
plants — pick-and-place machines, reflow ovens, AOI/SPI inspection systems, wave solder, etc.

Replaces spreadsheet/email-based support tracking with a single system covering support tickets,
service reports, an internal + customer-facing knowledge base, and a customer-facing
software/firmware download portal.

> **Status: Phase 0 — Foundation scaffold.** Monorepo, local dev environment, full domain schema,
> auth + RBAC with row-level tenant scoping, and CI are in place. Ticket/KB/Software CRUD and UI
> land in later phases — see [Roadmap](#roadmap) below.

## Tech stack

| Layer            | Choice                                                              |
| ---------------- | --------------------------------------------------------------------|
| Language         | TypeScript everywhere (backend, frontend, shared)                   |
| Monorepo         | pnpm workspaces + Turborepo                                         |
| Backend          | NestJS                                                               |
| ORM / Database   | Prisma + PostgreSQL                                                  |
| Frontend         | React + Vite + MUI (Material UI) + React Router + TanStack Query    |
| Background jobs  | BullMQ + Redis                                                       |
| File storage     | S3-compatible abstraction — MinIO locally, AWS S3 in production      |
| Auth             | JWT access token (in-memory) + rotating httpOnly refresh cookie      |
| Local dev stack  | Docker Compose — Postgres, Redis, MinIO, Mailhog                     |
| CI               | GitHub Actions — lint, typecheck, build, unit + e2e tests            |

## Repository structure

```
DKR-PortaL/
├── apps/
│   ├── api/                  # NestJS backend
│   │   ├── src/
│   │   │   ├── auth/             # JWT auth, guards, decorators, strategies
│   │   │   ├── users/            # user lookup/creation used by auth
│   │   │   ├── customers/        # tenant-scoped read endpoints
│   │   │   ├── equipment/        # tenant-scoped read endpoints
│   │   │   ├── storage/          # S3-compatible storage abstraction
│   │   │   ├── email-ingestion/  # pluggable interface (impl in Phase 2)
│   │   │   ├── queue/            # BullMQ/Redis wiring
│   │   │   ├── health/           # /health check (Postgres + Redis)
│   │   │   ├── prisma/           # PrismaService
│   │   │   ├── common/           # guards, decorators, filters, interfaces
│   │   │   └── config/           # env validation (zod)
│   │   ├── prisma/                # schema.prisma, migrations/, seed.ts
│   │   └── test/                  # e2e tests (Jest + Supertest)
│   └── web/                  # React + Vite frontend
│       └── src/
│           ├── features/auth/    # login, auth context/hook, route guard
│           ├── layouts/          # AgentConsoleLayout, CustomerPortalLayout (shared AppShell)
│           ├── pages/            # agent/ and portal/ dashboards, 404
│           ├── routes/           # role-based routing
│           ├── lib/              # api client (axios), TanStack Query client
│           └── theme/            # MUI theme
├── packages/
│   └── shared/                # @dkr/shared — zod schemas, enums, DTOs used by api + web
├── infra/                     # AWS deployment stub — see infra/README.md (Phase 6, not built yet)
├── docker-compose.yml          # Postgres, Redis, MinIO, Mailhog for local dev
├── .github/workflows/ci.yml    # lint + typecheck + build + test on PRs to main
└── pnpm-workspace.yaml, turbo.json, tsconfig.base.json, eslint.config.mjs, .prettierrc.json
```

## Prerequisites

- **Node.js** ≥ 20 (developed against Node 24)
- **pnpm** 9.x — enable via Corepack: `corepack enable && corepack prepare pnpm@9.15.0 --activate`
  (if Corepack requires elevated permissions on your machine, install pnpm globally instead:
  `npm install -g pnpm@9.15.0`)
- **Docker Desktop** (or another Docker Engine + Compose v2) — runs Postgres, Redis, MinIO, and
  Mailhog locally

## Getting started

```bash
# 1. Install dependencies for every workspace package
pnpm install

# 2. Start local infrastructure (Postgres, Redis, MinIO, Mailhog)
docker compose up -d

# 3. Configure environment variables for the API
cp apps/api/.env.example apps/api/.env
# The defaults already match docker-compose.yml — no edits needed for local dev.

# 4. Generate the Prisma client, apply migrations, and load demo data
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 5. Start both apps in dev mode (API on :3000, web on :5173)
pnpm dev
```

Then open **http://localhost:5173** and sign in with any of the [seeded demo accounts](#demo-accounts-seed-data)
below. The Vite dev server proxies `/api/*` to the NestJS API (see `apps/web/vite.config.ts`), so
the browser only ever talks to `localhost:5173` — this keeps the httpOnly refresh cookie
same-origin in development.

Useful local endpoints once running:

- API: http://localhost:3000/api
- API docs (Swagger/OpenAPI): http://localhost:3000/docs
- API health check: http://localhost:3000/api/health
- Web app: http://localhost:5173
- MinIO console: http://localhost:9001 (user/pass: `dkr_minio` / `dkr_minio_password`)
- Mailhog web UI (catches outbound email): http://localhost:8025

## Demo accounts (seed data)

`pnpm db:seed` creates two demo customers (tenants) and the following users, all with password
**`Password123!`**:

| Role                          | Email                              | Scope                     |
| ----------------------------- | ----------------------------------- | ------------------------- |
| SUPER_ADMIN (internal)        | `admin@dkr-portal.example`          | All customers             |
| MANAGER (internal)            | `manager@dkr-portal.example`        | All customers             |
| AGENT (internal)               | `agent@dkr-portal.example`          | All customers             |
| CUSTOMER_ADMIN                 | `portal-admin@acme.example`         | Acme Electronics only     |
| CUSTOMER_USER                  | `portal-user@contoso.example`       | Contoso Manufacturing only|

Each demo customer has a site, a couple of contacts, and one or two pieces of equipment — see
`apps/api/prisma/seed.ts`.

## Environment variables

Documented in full in `apps/api/.env.example`. Highlights:

| Variable                      | Purpose                                                             |
| ------------------------------ | -------------------------------------------------------------------|
| `DATABASE_URL`                  | Postgres connection string                                          |
| `REDIS_HOST` / `REDIS_PORT`     | Redis connection (BullMQ + health check)                            |
| `JWT_ACCESS_SECRET` / `JWT_ACCESS_EXPIRES_IN` | Signs short-lived access tokens                        |
| `JWT_REFRESH_SECRET` / `JWT_REFRESH_EXPIRES_IN_DAYS` | HMACs refresh tokens at rest; cookie lifetime   |
| `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_FORCE_PATH_STYLE` | S3-compatible storage — point at MinIO locally, real AWS S3 in production, no code changes needed |
| `SMTP_HOST` / `SMTP_PORT` / `MAIL_FROM` | Outbound mail — Mailhog locally, AWS SES in production      |

All variables are validated at boot with `zod` (`apps/api/src/config/env.validation.ts`) — the
app fails fast with a readable error if anything required is missing or malformed.

## Scripts

Run from the repo root (Turborepo fans these out to the relevant workspace package):

| Script                | What it does                                                  |
| ---------------------- | -------------------------------------------------------------|
| `pnpm dev`              | Runs the API and web app in watch mode                       |
| `pnpm build`            | Builds every package                                          |
| `pnpm lint`             | ESLint across the whole monorepo                              |
| `pnpm typecheck`        | `tsc --noEmit` across the whole monorepo                      |
| `pnpm test`             | Unit tests (Jest for the API, Vitest for shared/web)          |
| `pnpm test:e2e`         | API e2e/integration tests (Jest + Supertest, real Postgres)   |
| `pnpm format` / `format:check` | Prettier write / check across the whole monorepo       |
| `pnpm db:generate`      | Regenerates the Prisma client                                  |
| `pnpm db:migrate`       | Creates + applies a new dev migration                          |
| `pnpm db:migrate:deploy`| Applies existing migrations (used in CI)                       |
| `pnpm db:seed`          | Loads demo data (see [Demo accounts](#demo-accounts-seed-data))|
| `pnpm db:studio`        | Opens Prisma Studio                                             |

## Testing

Unit tests (`pnpm test`) mock all external dependencies (Prisma, JWT, config) and run without any
infrastructure. e2e tests (`pnpm test:e2e`) boot a real NestJS app against a dedicated
`dkr_portal_test` Postgres database (same Postgres instance as `docker-compose.yml`, separate
database — created once via `CREATE DATABASE dkr_portal_test`, run against the running
docker-compose stack) so they never touch your local seeded dev data. A Jest `globalSetup` applies
migrations to that database automatically before the suite runs.

The e2e suite (`apps/api/test/auth.e2e-spec.ts`) is the primary proof of the two things called out
as critical in the project requirements:

- The full JWT auth flow: login, `/auth/me`, refresh-token rotation, logout/revocation, and
  register RBAC (who may create which kind of account).
- **Row-level tenant scoping**: a CUSTOMER-type user can only ever see their own customer's data —
  verified for both list endpoints (results filtered) and single-resource endpoints (cross-tenant
  access returns `404`, not `403`, so a customer can't even confirm another tenant's record
  exists).

In CI, `test-e2e` runs against ephemeral Postgres + Redis service containers (see
`.github/workflows/ci.yml`), so no state leaks between runs.

## Architecture notes

- **Auth**: JWT access tokens (~15 min) are returned in the login/refresh response body and kept
  in memory only on the client (never `localStorage`), to reduce XSS blast radius. Refresh tokens
  (~7 days) are opaque random strings issued as an `httpOnly` cookie, hashed at rest, and rotated
  on every use (the old token is revoked). `POST /auth/register` is **auth-gated**, not a public
  self-registration endpoint — see the RBAC rules in `apps/api/src/auth/auth.service.ts`.
- **Row-level tenant scoping**: `User` has a `type` discriminator (`INTERNAL` vs `CUSTOMER`) and,
  for `CUSTOMER` users, a `customerId`. Every service method that lists or fetches
  tenant-owned data (see `CustomersService`, `EquipmentService`) forces `customerId` scoping for
  `CUSTOMER`-type callers server-side — client-supplied filters can never widen access. This
  pattern is the template every future ticket/KB/software module should follow.
- **Contact vs. User**: `Contact` (a person at a customer/site) is a distinct table from `User`
  (an authenticated identity — internal staff or customer portal login), linked by an optional
  `Contact.userId`. Not every Contact has portal credentials.
- **Email ingestion**: `apps/api/src/email-ingestion/email-ingestion.interface.ts` defines the
  contract now; the Phase 2 MVP implementation will be IMAP polling (testable locally against
  Mailhog). A production AWS-native alternative (SES inbound rule → S3 → Lambda) can later
  implement the same interface without touching ticket/domain logic.
- **Storage**: `apps/api/src/storage/storage.service.ts` wraps `@aws-sdk/client-s3` behind a small
  interface. MinIO (path-style addressing) locally, real S3 in production — swapped purely via
  env vars.
- **`@dkr/shared` dual build**: the package compiles to both CommonJS (`dist/`, consumed by
  `apps/api` via Node's `require`) and ESM (`dist/esm/`, consumed by `apps/web` via Vite/esbuild,
  wired through the `exports`/`module` fields in `packages/shared/package.json`). This is needed
  because TypeScript's CommonJS output re-exports (`export * from`) compile to a dynamic
  `for...in` loop that bundlers can't statically analyze into named exports — a bare CJS build
  would only expose a `default` export to Vite, breaking every named import (`import {
  userDtoSchema } from "@dkr/shared"`) in the web app. Run `pnpm --filter @dkr/shared build`
  after changing anything in `packages/shared/src` before restarting `apps/web`'s dev server.

## Roadmap

- [x] **Phase 0 — Foundation scaffold** *(this phase)*: monorepo, local dev stack, full domain
      schema + initial migration, auth + RBAC with row-level scoping, seed data, CI.
- [ ] **Phase 1** — Core ticketing MVP: Ticket/TicketMessage/Attachment CRUD, Agent Console UI,
      Customer Portal UI, basic email notifications.
- [ ] **Phase 2** — Email ingestion: IMAP polling worker implementing `EmailIngestionService`.
- [ ] **Phase 3** — Knowledge Base: categories/articles CRUD, public/internal visibility, search.
- [ ] **Phase 4** — Software Repository: products/versions, S3 upload, entitlement-filtered
      downloads, audit log.
- [ ] **Phase 5** — Service Reports: structured report form, PDF generation, equipment service
      history.
- [ ] **Phase 6** — Hardening & AWS deploy: SLA rules, analytics, audit log, AWS CDK IaC (see
      `infra/README.md`), production CI/CD.
