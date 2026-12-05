# Golden Crust Bakery 🥐

A full-stack, multi-branch bakery platform built as a portfolio/internship project.

**Stack:** React + Vite + TypeScript · React Router · Tailwind CSS · Framer Motion · Lenis · TanStack Query · Node.js + Express + TypeScript · Supabase (Postgres + Auth + RLS + Storage) · Vitest + Supertest

---

## Monorepo structure

```
golden-crust-bakery/
├── client/          React SPA (Vite)
├── server/          Express API + Vitest tests
├── supabase/
│   ├── migrations/  SQL migration files (run in order)
│   ├── tests/       SQL RLS tests
│   └── seed.sql     Sample data
├── .github/
│   └── workflows/ci.yml
├── package.json     Workspaces root
└── README.md
```

---

## Prerequisites

- Node.js ≥ 20
- A free [Supabase](https://supabase.com) project

---

## Setup

### 1 — Clone and install

```bash
git clone <repo-url> golden-crust-bakery
cd golden-crust-bakery
npm install
```

### 2 — Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New project.
2. Note your **Project URL**, **publishable key** (formerly anon/public), and **secret key** (formerly service\_role) (Settings → API).

### 3 — Run migrations

In the Supabase dashboard → SQL Editor, run each migration file **in order**:

```
supabase/migrations/20240001_schema.sql   — base schema (all tables, enums, triggers)
supabase/migrations/20240002_rls.sql      — Row Level Security policies + helper functions
supabase/migrations/20240003_phase2.sql   — contact_messages, newsletter_subscribers
supabase/migrations/20240004_security_fixes.sql — harden functions, block role changes, drop direct order inserts
supabase/migrations/20240005_order_rpc.sql — create_order() Postgres function (Phase 3)
supabase/migrations/20240006_lock_rpcs.sql — restrict order RPCs to service_role
supabase/migrations/20240007_order_rpc_v2.sql — update order and cancellation RPCs
supabase/migrations/20240008_service_role_grants.sql — grant server service_role access to public tables
```

Or use the Supabase CLI:

```bash
npx supabase db push
```

### 4 — Seed sample data

In the SQL Editor, run:

```
supabase/seed.sql
```

This creates 3 branches, 6 categories, 20 products, 4 cakes, 4 coffees, branch inventory for today, and 6 journal posts.

### 5 — Configure environment variables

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
```

> ⚠ Never commit `.env` files. The `.gitignore` excludes them.

### 6 — Start development servers

```bash
npm run dev
```

This starts both the client (port 5173) and the server (port 4000) concurrently.

| Service | URL |
|---------|-----|
| Client  | http://localhost:5173 |
| API     | http://localhost:4000 |
| Health  | http://localhost:4000/health |

### 7 — Run tests

```bash
npm test
```

Runs server unit/integration tests with Vitest + Supertest.

---

## API endpoints

### Public

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Server health check |
| GET | `/api/branches` | List active branches |
| GET | `/api/branches/:slug` | Single branch by slug |
| GET | `/api/branches/:slug/today` | Today's inventory for a branch |
| GET | `/api/categories` | All categories |
| GET | `/api/products` | Products (`category`, `branch`, `vegan`, `q`, `page`) |
| GET | `/api/products/:slug` | Single product |
| GET | `/api/cakes` / `/:slug` | Celebration cakes |
| GET | `/api/coffee` / `/:slug` | Coffee & drinks |
| GET | `/api/journal` / `/:slug` | Journal posts |
| GET | `/api/reviews` | Approved reviews |
| POST | `/api/contact` | Contact form (rate-limited) |
| POST | `/api/newsletter` | Newsletter sign-up |

### Protected (Bearer token required)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/orders` | Create an order (preorder or cake) |
| GET | `/api/orders` | My order history |
| GET | `/api/orders/:id` | My order detail |
| POST | `/api/orders/:id/cancel` | Cancel pending order (≥ 2 h before pickup) |

### Staff / Admin

| Method | Path | Roles |
|--------|------|-------|
| GET | `/api/staff/orders` | `staff`, `branch_manager`, `super_admin` |
| PATCH | `/api/staff/orders/:id/status` | `staff`, `branch_manager`, `super_admin` |

---

## Order flow (Phase 3)

`/order` is a 4-step wizard:

1. **Branch + pickup** — choose branch, date, and time (15-min slots within opening hours)
2. **Items** — full menu with cake builder (size, flavour, message)
3. **Your details** — prefilled from profile; login required (redirects back with cart preserved)
4. **Review & confirm** — pay at pickup

After submission: `/order/confirmation/:id` with an "Add to calendar" (.ics) download.

Live status updates via Supabase Realtime — a toast fires when staff advance an order.

---

## Design system

Tailwind tokens (defined in `tailwind.config.ts` and `globals.css`):

| Token | Value |
|-------|-------|
| `cream-50` | `#faf8f3` — page background |
| `brown-900` | `#1c1007` — primary text / dark bg |
| `gold-500` | `#b5832a` — accent |
| Font display | Playfair Display (serif) |
| Font sans | DM Sans |

Both light and dark mode are supported via CSS variables and the `dark` class.

---

## Database roles

| Role | Access |
|------|--------|
| `super_admin` | Full access to everything |
| `branch_manager` | Manage their assigned branch(es) |
| `staff` | Read/update inventory and orders for their branch |
| `customer` | Read public data, place and read their own orders |

---

## Screenshots

> _Replace these placeholders with actual screenshots once deployed._

| Page | Screenshot |
|------|------------|
| Home — hero | `docs/screenshots/home-hero.png` |
| Home — today's bake | `docs/screenshots/home-bake.png` |
| Menu | `docs/screenshots/menu.png` |
| Order flow | `docs/screenshots/order.png` |
| Account | `docs/screenshots/account.png` |

---

## Conventions

- All TypeScript, strict mode
- Prettier + ESLint enforced; `npm run lint` to check
- Server follows routes → controllers → services layering
- RLS enforced on every Supabase table — service role key never sent to the browser
- Orders are created exclusively via the Express API (direct client inserts blocked by RLS)
- Tests live in `server/src/__tests__/`; run with `npm test`
