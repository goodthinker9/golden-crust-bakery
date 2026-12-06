# Golden Crust Bakery 🥐

A production-shaped, multi-branch bakery platform: a public storefront with a
four-step pre-order flow, and a role-aware operations dashboard for orders,
daily bake, catalogue, team, moderation and reporting.

**Live demo:** coming online after the first production deployment — the exact steps
and required secrets are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

[![CI](https://github.com/OWNER/golden-crust-bakery/actions/workflows/ci.yml/badge.svg)](https://github.com/OWNER/golden-crust-bakery/actions/workflows/ci.yml)

---

## Demo credentials

Demo-only accounts, created by `npm run demo:users`. The password is whatever
`DEMO_PASSWORD` was set to when the script ran (minimum 12 characters); the
example below is only a suggestion — **never reuse it anywhere real**.

| Role | Email | Password | Scope |
|------|-------|----------|-------|
| Customer | `customer@goldencrust.test` | `GoldenCrustDemo!2026` (demo only) | own orders |
| Staff | `staff@goldencrust.test` | same | first branch, read + sell |
| Manager | `manager-marylebone@goldencrust.test` | same | Marylebone planning + hours |
| Admin | `admin@goldencrust.test` | same | every branch, every setting |

> These are seeded demo accounts. They are not created in production unless you
> run the demo script there, and the password is never committed.

---

## Screenshots

Captured from a seeded environment with `npm run screenshots` (Playwright):

| Home | Menu | Order flow | Dashboard |
|------|------|-----------|-----------|
| ![Home](docs/screenshots/home.png) | ![Menu](docs/screenshots/menu.png) | ![Order](docs/screenshots/order-flow.png) | ![Dashboard](docs/screenshots/admin-dashboard.png) |

See [`docs/screenshots/README.md`](docs/screenshots/README.md). The images in
this repository are generated on demand; the honest status is tracked in the
checklist at the bottom.

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        SPA["React SPA<br/>Vite · TypeScript · Tailwind"]
    end

    subgraph Hosting
        Vercel["Vercel<br/>static build + SPA rewrites"]
        Render["Render<br/>Express API"]
    end

    subgraph Supabase
        Auth["Auth<br/>JWT sessions"]
        PG[("Postgres<br/>RLS policies")]
        Storage["Storage<br/>product images"]
    end

    SPA -->|"HTTPS"| Vercel
    SPA -->|"REST + Bearer JWT"| Render
    SPA -->|"sign-in / session"| Auth
    Render -->|"service role (bypasses RLS after API checks)"| PG
    Render -->|"upload"| Storage
    PG -->|"RLS for direct browser reads"| SPA
```

**Request path.** Public catalogue reads go straight to Supabase with the
publishable key and are filtered by RLS. Everything that mutates data — orders,
stock, catalogue, roles — goes through the Express API, which verifies the JWT,
resolves the caller's role and branch assignments, validates input with zod, and
talks to Postgres with the service role. Prices, discounts, stock and totals are
never trusted from the browser.

```mermaid
sequenceDiagram
    participant C as Customer
    participant A as API
    participant D as Postgres
    C->>A: POST /api/orders {branch, pickup, items}
    A->>A: verify JWT, load profile role
    A->>D: read product prices (server-authoritative)
    A->>D: validate pickup window + cake lead time
    A->>D: create_order RPC (service role)
    D->>D: lock inventory row, check qty_left >= n
    D->>D: insert order + items, decrement stock
    D-->>A: order id
    A-->>C: 201 Created
```

### Database

```mermaid
erDiagram
    profiles ||--o{ orders : places
    profiles ||--o{ staff_assignments : holds
    branches ||--o{ staff_assignments : assigns
    branches ||--o{ orders : fulfils
    branches ||--o{ branch_inventory : stocks
    products ||--o{ branch_inventory : counted_in
    products ||--o{ order_items : appears_in
    orders ||--|{ order_items : contains
    categories ||--o{ products : groups
    products ||--o{ reviews : receives
    products ||--o{ product_branch_availability : per_branch
    profiles ||--o{ audit_log : acts_in
    profiles ||--o{ journal_posts : writes

    profiles {
        uuid id PK
        text full_name
        public_role role
        text phone
    }
    branches {
        uuid id PK
        text name
        time opens_at
        time closes_at
        bool is_active
    }
    orders {
        uuid id PK
        uuid user_id FK
        uuid branch_id FK
        order_type type
        order_status status
        timestamptz pickup_time
        numeric total
    }
    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        int quantity
        numeric unit_price
    }
    branch_inventory {
        uuid id PK
        uuid branch_id FK
        uuid product_id FK
        date date
        int qty_baked
        int qty_left
        timestamptz sold_out_at
    }
    audit_log {
        uuid id PK
        uuid actor_id FK
        text action
        text entity
        jsonb before
        jsonb after
    }
```

---

## Roles and permissions

| Capability | Customer | Staff | Manager | Super admin |
|------------|:--------:|:-----:|:-------:|:-----------:|
| Browse, place and cancel own orders | ✓ | ✓ | ✓ | ✓ |
| View dashboard overview / scoped orders | — | ✓ | ✓ | ✓ all |
| Advance order status, sell stock | — | ✓ | ✓ | ✓ |
| Cancel an order (restores stock) | — | ✓ | ✓ | ✓ |
| Daily bake plan, ready times, sold-out toggle | — | — | ✓ own | ✓ |
| Per-branch product availability | — | — | ✓ own | ✓ |
| Edit branch hours | — | — | ✓ own | ✓ |
| Products, categories, image upload | — | — | — | ✓ |
| Branches, team and role changes | — | — | — | ✓ |
| Moderation, newsletter, journal | — | — | — | ✓ |
| Reports (scoped) and CSV export | — | ✓ | ✓ | ✓ |
| Audit log | — | — | — | ✓ |

Every `/api/admin/*` route is behind `authenticate` + `requireRole`. Branch
scoping is enforced server-side by `assertBranchAccess(userId, role, branchId)`
and `resolveBranchScope`, not just by hiding menu items. Anonymous requests get
`401`; authenticated users without the right role or branch get `403`.

---

## Engineering decisions

**Server-side pricing and availability.** Order creation reloads every product
price from Postgres, validates cake size additions, checks branch opening hours
and cake lead time, and computes the total itself. The browser cannot change a
price.

**Atomic stock reservation.** Pre-order stock is decremented inside the
`create_order` RPC (`qty_left >= n` under a row lock, custom SQLSTATE `GC001` on
oversell). Dashboard stock sales use `decrement_stock` (migration 11), a single
atomic `UPDATE … WHERE qty_left >= n` locked to `service_role`; the API maps
insufficient stock to `409`. The sold-out toggle records `sold_out_at` without
zeroing the count, so reopening restores the remaining stock exactly.

**RLS plus API authorization.** Postgres policies protect direct browser access;
the API independently authorizes every mutation and then uses the service role.
Neither layer is trusted alone. Role changes, branch assignments and manager
edits are additionally guarded by triggers, so a stolen token cannot rewrite
roles or another branch's plan.

**Least-privilege grants.** Supabase's newer projects do not grant table
privileges to `anon`/`authenticated` automatically. Migration 10 revokes
everything from those roles, then grants only:

- `SELECT` on `profiles`, and column-level `UPDATE (full_name, phone)`
- `SELECT` on `orders`
- `EXECUTE` on the read-only helper functions `is_admin`, `my_branch_ids`,
  `is_branch_staff`, `is_branch_manager`

Catalogue, inventory, staff and moderation tables are reachable only through
the API's service role. Write RPCs are revoked from `PUBLIC`, `anon` and
`authenticated` and granted to `service_role` only.

**Audit log.** Every privileged mutation writes an `audit_log` row from the API:
actor, action, entity, before/after JSON. The table has RLS enabled, a
super-admin-only read policy and deliberately no insert policy.

**Test strategy.**

- 197 Vitest + Supertest cases exercise real middleware → controller → service
  paths against an in-memory PostgREST stand-in, including a permission matrix
  for every admin endpoint (anonymous 401, customer 403, other-branch staff 403,
  own-branch manager 200, super admin 200).
- Unit tests cover pricing, cutoffs, CSV injection, timezone arithmetic, atomic
  stock concurrency and the last-super-admin invariant.
- `supabase/tests/rls.sql` simulates real roles with `SET LOCAL ROLE` and JWT
  claims, accepts `42501` as a denial on both grant models, and raises on any
  unexpected outcome.
- Playwright smoke tests cover the storefront, pre-order flow and dashboard.
- Lighthouse CI enforces Performance 85, Accessibility 95 and SEO 90 on `/` and
  `/menu`.

---

## Stack

React 18 · Vite · TypeScript · React Router · Tailwind · Framer Motion · Lenis ·
TanStack Query · Recharts · Node 22 · Express · zod · pino · Supabase
(Postgres, Auth, RLS, Storage) · Vitest · Supertest · Playwright · Lighthouse CI

---

## Setup in under 10 minutes

**Prerequisites:** Node 22, a free Supabase project, `psql` for the SQL checks.

```bash
git clone <repo-url> golden-crust-bakery
cd golden-crust-bakery
npm install
```

1. **Migrations** — paste each file into the Supabase SQL editor in filename
   order, or run:

   ```powershell
   Get-ChildItem supabase/migrations/*.sql | Sort-Object Name | ForEach-Object {
     psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f $_.FullName
   }
   ```

   | # | File | Purpose |
   |---|------|---------|
   | 1 | `20240001_schema.sql` | Tables, enums, signup trigger |
   | 2 | `20240002_rls.sql` | RLS policies and role helpers |
   | 3 | `20240003_phase2.sql` | Contact messages, newsletter |
   | 4 | `20240004_security_fixes.sql` | Harden functions, block role escalation |
   | 5 | `20240005_order_rpc.sql` | `create_order` / `cancel_order` |
   | 6 | `20240006_lock_rpcs.sql` | Lock order RPCs to service role |
   | 7 | `20240007_order_rpc_v2.sql` | Pickup-date stock, oversell guard |
   | 8 | `20240008_service_role_grants.sql` | Service-role grants |
   | 9 | `20240009_phase4_admin.sql` | Audit log, manager split, availability |
   | 10 | `20240010_browser_grants.sql` | Least-privilege browser grants |
   | 11 | `20240011_atomic_stock.sql` | Atomic `decrement_stock` RPC |

2. **Seed** — `supabase/seed.sql` (3 branches, catalogue, cakes, coffee, journal,
   unique images, and stock for today + two days).
3. **Client env** (`client/.env`):

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-key
   VITE_API_URL=http://localhost:4000
   VITE_SITE_URL=http://localhost:5173
   ```

4. **Server env** (`server/.env`):

   ```env
   PORT=4000
   NODE_ENV=development
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-secret-key
   SUPABASE_ANON_KEY=your-publishable-key
   CORS_ORIGINS=http://localhost:5173
   BAKERY_TZ=Europe/London
   BAKERY_ORDER_CUTOFF=20:00
   LOG_LEVEL=info
   ```

   Never commit `.env` files. In production these live in the host's secret store.

5. **Demo users** — `DEMO_PASSWORD='…' npm run demo:users`.
6. **Run** — `npm run dev`.
   Client <http://localhost:5173> · API <http://localhost:4000> ·
   Docs <http://localhost:4000/api/docs> (development only) ·
   Dashboard <http://localhost:5173/admin>.

### Checks

```bash
npm test                 # Vitest + Supertest
npm run test:e2e         # Playwright (needs seeded project + E2E_DEMO_PASSWORD)
npm run lighthouse       # Lighthouse CI (needs a client build)
npm run lint
npm run check:images
npm run build
npm run reset:demo       # reset demo orders + inventory (idempotent)
npm run screenshots      # write docs/screenshots from a seeded app
```

SQL policies (against a seeded database):

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql
```

---

## Production environment

- Use a **separate** production Supabase project from development.
- Apply all 11 migrations in order; seed only if demo content is wanted.
- Keep `SUPABASE_SERVICE_ROLE_KEY` only in the API host's secret store; the
  client receives the publishable key alone.
- Set `CORS_ORIGINS` to the exact deployed SPA origin.
- `GET /health` is a liveness check; `GET /health/ready` pings Supabase and
  returns `503` when it cannot be reached.
- Requests are logged as structured JSON by pino with an `x-request-id`
  (generated when absent) and redacted `authorization`/`cookie` headers.
- Keep-alive: `.github/workflows/keep-alive.yml` calls `/health/ready` every
  three days so a free-tier project does not pause.

Full instructions: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## API

| Method | Path | Access |
|--------|------|--------|
| GET | `/health` · `/health/ready` | public |
| GET | `/api/branches`, `/api/categories`, `/api/products`, `/api/cakes`, `/api/coffee`, `/api/journal` | public |
| POST | `/api/orders` | customer |
| GET | `/api/orders`, `/api/orders/:id` | customer (own) |
| POST | `/api/orders/:id/cancel` | customer (own, pending) |
| POST | `/api/reviews`, `/api/contact`, `/api/newsletter` | public / customer |
| GET | `/api/admin/overview`, `/orders`, `/inventory`, `/products`, `/branches`, `/reports` | staff+ (scoped) |
| PATCH | `/api/admin/orders/:id/status`, `/inventory/:id/sold-out`, `/products/:id/availability` | staff / manager |
| POST | `/api/admin/orders/:id/cancel`, `/inventory/:id/decrement` | staff+ (scoped) |
| PUT | `/api/admin/inventory/plan` | manager+ |
| POST | `/api/admin/inventory/copy-yesterday`, `/plan-day` | manager+ |
| `*` | `/api/admin/products`, `/categories`, `/team`, `/reviews`, `/messages`, `/newsletter`, `/journal`, `/audit` | super admin |
| GET | `/api/docs` | development only |

Interactive OpenAPI/Swagger UI is mounted at `/api/docs` in development and
disabled when `NODE_ENV=production`. The document lives in
`server/src/docs/openapi.ts`.

---

## Known limitations and next steps

- **No live deployment yet.** Hosting credentials were not available in this
  environment; `vercel.json`, `render.yaml` and the deploy workflow are ready.
  Until the deploy hooks and Supabase secrets are configured, treat the demo
  links/credentials as local-only.
- **E2E and Lighthouse results are unverified here.** Both suites are wired into
  CI, but they require a seeded Supabase project (and GitHub secrets/variables).
  They were not executed in this environment.
- **Screenshots are generated on demand** with `npm run screenshots`; the
  repository does not contain fabricated UI captures.
- **Payments are outside scope**: orders are pay-at-pickup. A `PaymentMethod`
  placeholder marks the integration point.
- **Email is not sent**: contact messages and newsletter signups are stored, but
  no transactional provider is connected.
- **No account deletion / GDPR export flow** yet.
- **Search is client-side** over the loaded catalogue; a dedicated index is the
  next scaling step.
- **Rate limiting is per-instance** in memory; a shared store (Redis) is needed
  for multi-instance deployments.

---

## Final checklist

- [x] Migrations 1–11, seed, RLS test suite, demo-user and reset scripts
- [x] Least-privilege browser grants, atomic decrement, timezone-safe plan copy
- [x] Structured logging, readiness probe, helmet, strict CORS, trust proxy
- [x] Dev-only OpenAPI/Swagger docs at `/api/docs`
- [x] Playwright smoke suite + CI workflow (gated on `E2E_ENABLED`)
- [x] Lighthouse CI budgets for home and menu
- [x] Favicon, OG image, canonical and per-page meta tags
- [x] Vercel + Render configuration, deploy-after-CI, keep-alive cron
- [x] Portfolio README, architecture and ER diagrams, LICENSE
- [x] `npm test` (197), typecheck and builds green locally
- [ ] Live URLs (pending hosting credentials)
- [ ] E2E and Lighthouse run against a real project
- [ ] Screenshots committed to `docs/screenshots/`

---

## License

[MIT](LICENSE)
