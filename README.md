# Golden Crust Bakery 🥐

A full-stack, multi-branch bakery platform: public storefront, four-step preorder
flow, and a role-aware operations dashboard for orders, daily bake, catalogue,
team, moderation and reporting.

**Stack:** React + Vite + TypeScript · React Router · Tailwind CSS · Framer Motion · Lenis · TanStack Query · Recharts · Node.js + Express + TypeScript · Supabase (Postgres + Auth + RLS + Storage) · Vitest + Supertest

---

## Monorepo structure

```
golden-crust-bakery/
├── client/            React SPA (Vite)
│   └── src/pages/admin/   Phase 4 dashboard pages
├── server/            Express API + Vitest tests
├── supabase/
│   ├── migrations/    SQL migrations (run in order)
│   ├── tests/rls.sql  RLS / role simulation tests
│   └── seed.sql       Sample data (idempotent)
├── scripts/
│   ├── create-demo-users.ts     Demo accounts via the admin API
│   └── check-unique-images.mjs  CI guard against duplicate seed images
├── docs/screenshots/  Dashboard screenshots
└── .github/workflows/ci.yml
```

---

## Prerequisites

- **Node.js 22** (`.nvmrc` pins 22; the root `package.json` requires ≥ 22.12)
- A free [Supabase](https://supabase.com) project
- `psql` if you want to run the SQL test suite locally

---

## Setup

### 1 — Clone and install

```bash
git clone <repo-url> golden-crust-bakery
cd golden-crust-bakery
npm install
```

### 2 — Create a Supabase project

Note the **Project URL**, **publishable/anon key**, and **secret/service-role key**
(Settings → API).

### 3 — Run migrations, in order

In the Supabase SQL Editor (or `npx supabase db push`), run every file in
`supabase/migrations/` in this exact order:

| # | File | Purpose |
|---|------|---------|
| 1 | `20240001_schema.sql` | Base tables, enums, triggers, signup profile |
| 2 | `20240002_rls.sql` | RLS policies + `is_admin()` / `is_branch_staff()` helpers |
| 3 | `20240003_phase2.sql` | `contact_messages`, `newsletter_subscribers` |
| 4 | `20240004_security_fixes.sql` | Harden functions, block role escalation, block direct order inserts |
| 5 | `20240005_order_rpc.sql` | `create_order()` / `cancel_order()` (Phase 3) |
| 6 | `20240006_lock_rpcs.sql` | Restrict order RPCs to `service_role` |
| 7 | `20240007_order_rpc_v2.sql` | Pickup-date stock, oversell guard, `staff_cancel_order()` |
| 8 | `20240008_service_role_grants.sql` | Grants for the server client |
| 9 | `20240009_phase4_admin.sql` | Audit log, manager/staff split, fixed staff cancel, per-branch availability, plan guards |

### 4 — Seed sample data

Run `supabase/seed.sql`. It creates:

- 3 branches, 6 categories, 20 products, 4 cakes, 4 coffees, 6 journal posts
- inventory for **today plus the next two days** (`generate_series`), so
  "Today's bake" is never empty
- unique image URLs for every row (enforced in CI by `npm run check:images`)

### 5 — Environment variables

**Client** (`client/.env`):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
VITE_API_URL=http://localhost:4000
```

**Server** (`server/.env`):

```env
PORT=4000
NODE_ENV=development
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-public-key
CORS_ORIGINS=http://localhost:5173
BAKERY_TZ=Europe/London
# Hour after which same-day ordering closes (default 20:00)
BAKERY_ORDER_CUTOFF=20:00
# Only needed for the demo-user script
# DEMO_PASSWORD=…            (never commit)
# DEMO_EMAIL_DOMAIN=goldencrust.test
```

> ⚠ Never commit `.env` files or demo passwords. `.gitignore` excludes them.

### 6 — Demo accounts

Accounts are created through the Supabase **admin API**, so the script needs the
service-role key and must never run in a browser.

```bash
DEMO_PASSWORD='choose-a-long-password' npm run demo:users
```

| Account | Role | Branch |
|---------|------|--------|
| `admin@goldencrust.test` | `super_admin` | all |
| `manager-<branch-slug>@goldencrust.test` | `branch_manager` | that branch |
| `staff@goldencrust.test` | `staff` | first branch |
| `customer@goldencrust.test` | `customer` | — |

The script is idempotent: it creates missing users, re-syncs roles, and replaces
demo branch assignments. Only email addresses are printed — the password comes
from `DEMO_PASSWORD` and is never stored in the repo.

### 7 — Start the app

```bash
npm run dev
```

| Service | URL |
|---------|-----|
| Client | http://localhost:5173 |
| API | http://localhost:4000 |
| Health | http://localhost:4000/health |
| Dashboard | http://localhost:5173/admin |

### 8 — Tests and checks

```bash
npm test            # Vitest + Supertest (188 tests)
npm run lint
npm run check:images
npm run build
```

SQL policies are tested separately against a real database (seed first):

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql
```

---

## Roles and permissions

| Capability | `customer` | `staff` | `branch_manager` | `super_admin` |
|------------|:---------:|:-------:|:----------------:|:-------------:|
| Browse the site, place and cancel own orders | ✓ | ✓ | ✓ | ✓ |
| View dashboard overview / orders (own branches) | — | ✓ | ✓ | ✓ (all) |
| Advance order status | — | ✓ | ✓ | ✓ |
| Cancel an order (stock restored) | — | ✓ | ✓ | ✓ |
| Sell stock (−1) | — | ✓ | ✓ | ✓ |
| Edit daily bake plan, ready times, sold-out toggle | — | — | ✓ | ✓ |
| Toggle per-branch product availability | — | — | ✓ | ✓ |
| Edit branch hours | — | — | ✓ (own) | ✓ |
| Products: create / edit / delete, image upload | — | — | — | ✓ |
| Categories CRUD | — | — | — | ✓ |
| Branches: create, activate / deactivate | — | — | — | ✓ |
| Team: list users, change roles, assign branches | — | — | — | ✓ |
| Moderation: reviews, inbox, newsletter, journal | — | — | — | ✓ |
| Reports (scoped) / CSV export | — | ✓ | ✓ | ✓ |
| Audit log | — | — | — | ✓ |

Guests get `401` from every `/api/admin/*` route; authenticated users without the
required role get `403`. Branch scoping is enforced server-side by
`assertBranchAccess(userId, role, branchId)` — a staff member from another branch
receives `403`, never another branch's data.

---

## API endpoints

### Public

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/branches` · `/api/branches/:slug` | Branches |
| GET | `/api/branches/:slug/today` | Today's inventory |
| GET | `/api/categories` | Categories |
| GET | `/api/products` · `/api/products/:slug` | Products |
| GET | `/api/cakes` · `/api/coffee` (and `/:slug`) | Cakes and drinks |
| GET | `/api/journal` · `/api/journal/:slug` | Journal |
| GET | `/api/reviews` | Approved reviews |
| POST | `/api/contact` · `/api/newsletter` | Rate-limited forms |

### Customer (Bearer token)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/orders` | Create a preorder or cake order |
| GET | `/api/orders` · `/api/orders/:id` | Own orders |
| POST | `/api/orders/:id/cancel` | Cancel (≥ 2 h before pickup) |

### Staff (legacy)

| Method | Path | Roles |
|--------|------|-------|
| GET | `/api/staff/orders` | staff, manager, super admin |
| PATCH | `/api/staff/orders/:id/status` | staff, manager, super admin |
| POST | `/api/staff/orders/:id/cancel` | staff, manager, super admin |

### Admin (Phase 4)

All routes require a Bearer token and are validated with zod; list endpoints
return `{ data, total, page, pageSize }`.

| Method | Path | Roles |
|--------|------|-------|
| GET | `/api/admin/overview` | staff+ (scoped) |
| GET | `/api/admin/orders` | staff+ (scoped) |
| GET | `/api/admin/orders/:id` | staff+ (scoped) |
| PATCH | `/api/admin/orders/:id/status` | staff+ (scoped) |
| POST | `/api/admin/orders/:id/cancel` | staff+ (scoped) |
| GET | `/api/admin/inventory` | staff+ (scoped) |
| PUT | `/api/admin/inventory/plan` | manager+ |
| POST | `/api/admin/inventory/:id/decrement` | staff+ (scoped) |
| PATCH | `/api/admin/inventory/:id/sold-out` | manager+ |
| POST | `/api/admin/inventory/copy-yesterday` | manager+ |
| POST | `/api/admin/inventory/plan-day` | manager+ |
| GET | `/api/admin/products` | staff+ (scoped availability) |
| POST/PATCH/DELETE | `/api/admin/products…` | super admin |
| PUT | `/api/admin/products/:id/image` | super admin |
| PATCH | `/api/admin/products/:id/availability` | manager+ |
| GET/POST/PATCH/DELETE | `/api/admin/categories…` | super admin |
| GET | `/api/admin/branches` | staff+ (scoped) |
| POST | `/api/admin/branches` | super admin |
| PATCH | `/api/admin/branches/:id` | manager+ (own branch) |
| GET/PATCH | `/api/admin/team…` | super admin |
| POST/DELETE | `/api/admin/team/assignments…` | super admin |
| GET/PATCH | `/api/admin/reviews…`, `/messages…` | super admin |
| GET | `/api/admin/newsletter`, `/newsletter.csv` | super admin |
| GET/POST/PATCH/DELETE | `/api/admin/journal…` | super admin |
| GET | `/api/admin/reports`, `/reports.csv` | staff+ (scoped) |
| GET | `/api/admin/audit` | super admin |

**Images:** `PUT /products/:id/image` accepts `image/jpeg`, `image/png` or
`image/webp`, max 3 MB. The server sniffs magic bytes, rejects mismatched
content types, and stores the file in the public `product-images` bucket under a
random UUID name. Client filenames are never used.

---

## Order flow

`/order` is a four-step wizard: branch + pickup → items (with cake builder) →
details (login required, cart preserved) → review and pay at pickup. Confirmation
is at `/order/confirmation/:id` with an `.ics` download. Status changes stream in
via Supabase Realtime.

---

## Dashboard

`/admin` is a standalone shell (sidebar, breadcrumb top bar, branch switcher,
light/dark) rather than a public page.

- **Overview** — orders, revenue, pending, low stock, next pickups, orders-by-hour
  (Recharts), live updates.
- **Orders** — filters (status, type, date, customer/id search), pagination,
  detail drawer, allowed transitions, cancel with stock restore, printable ticket.
- **Daily bake** — per branch/date grid for `qty_baked` and `ready_at`, sold-out
  toggle, "Copy yesterday" and "Plan tomorrow"; staff can only decrement.
- **Products** — super admin CRUD with image upload, allergens, tags, vegan flag
  and cake options (sizes + `price_addition`, flavours, lead time); managers only
  toggle per-branch availability.
- **Branches** — create/edit; managers maintain their own branch (not `is_active`).
- **Team** — roles and branch assignments; a user cannot change their own role.
- **Moderation** — approve/reject reviews, inbox with archive, subscriber CSV,
  journal editor with Markdown preview and draft/publish.
- **Reports** — date range, sales by day/branch/product, top products, average
  sell-out time, CSV export.
- **Audit log** — actor, action, entity, before/after, filters.

Every mutating dashboard action writes to `public.audit_log`, which is readable
only by `super_admin` and has no client INSERT policy. All writes go through the
API after authorisation; the browser never writes these tables directly.

---

## Design system

Tailwind tokens (defined in `tailwind.config.ts` and `styles/globals.css`):

| Token | Value |
|-------|-------|
| `cream-50` | `#fbf7ef` — page background |
| `brown-900` | `#28170f` — primary text / dark surface |
| `gold-500` | `#e9b923` — accent |
| Display font | Fraunces |
| Sans font | DM Sans |

Light and dark mode are supported through CSS variables and the `dark` class.
The dashboard reuses these tokens; it does not introduce a second palette.

---

## Screenshots

See [`docs/screenshots/`](docs/screenshots/) and its README for the capture
checklist. Screenshots could not be produced in this environment because the
configured Supabase keys are rejected by the API, so authentication — and with it
every dashboard route — cannot render.

---

## Conventions

- TypeScript strict mode throughout
- Prettier + ESLint; `npm run lint` must report no errors
- Server layering: routes → controllers → services
- RLS on every table; the service-role key never reaches the browser
- Order creation goes through `create_order()` (service role only)
- Admin RPCs are locked to `service_role`
- Secrets stay in `.env`; CI runs typecheck, lint, tests, build and the unique-image check
