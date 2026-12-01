# Golden Crust Bakery 🥐

A full-stack, multi-branch bakery platform built as a portfolio/internship project.

**Stack:** React + Vite + TypeScript · React Router · Tailwind CSS · Framer Motion · Lenis · TanStack Query · Node.js + Express + TypeScript · Supabase (Postgres + Auth + RLS + Storage)

---

## Monorepo structure

```
golden-crust-bakery/
├── client/          React SPA (Vite)
├── server/          Express API
├── supabase/
│   ├── migrations/  SQL migration files (run in order)
│   └── seed.sql     Sample data
├── .env.example     (root — no env vars here)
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
2. Note your **Project URL**, **anon/public key**, and **service\_role key** (Settings → API).

### 3 — Run migrations

In the Supabase dashboard → SQL Editor, run each migration file **in order**:

```
supabase/migrations/20240001_schema.sql
supabase/migrations/20240002_rls.sql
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

This creates 3 branches, 6 categories, 20 products, sample inventory, and 3 journal posts.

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
CORS_ORIGINS=http://localhost:5173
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

---

## API endpoints (Phase 1)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Server health check |
| GET | `/api/branches` | List active branches |
| GET | `/api/branches/:slug` | Single branch by slug |
| GET | `/api/categories` | All categories |
| GET | `/api/products` | Products (filters: `category`, `branch`, `vegan`) |
| GET | `/api/products/:slug` | Single product by slug |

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
| `customer` | Read public data, create and read their own orders |

---

## Phase 2 roadmap

- Full product listing with filter/search UI
- Branch detail pages with opening hours and maps
- Order flow: pre-order, custom cake booking, catering enquiry
- Journal post rendering (markdown/rich text)
- Admin dashboard: inventory management, order status updates
- Supabase Storage for product and branch images
- Review submission and display

---

## Conventions

- All TypeScript, strict mode
- Prettier + ESLint enforced
- Server follows routes → controllers → services layering
- RLS enforced on every Supabase table — the service role key is never sent to the browser
