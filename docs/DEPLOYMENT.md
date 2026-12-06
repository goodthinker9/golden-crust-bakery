# Deployment

The app ships as two independent services plus Supabase:

| Piece | Host | Config |
|-------|------|--------|
| React SPA | Vercel | [`vercel.json`](../vercel.json) |
| Express API | Render (or Fly/Railway) | [`render.yaml`](../render.yaml) |
| Postgres, Auth, Storage | Supabase | migrations in `supabase/migrations/` |

## 1 — Production Supabase project

Use a **separate** Supabase project from development. Never point production at
a project that has been used for local experiments.

1. Create the project and note:
   - Project URL
   - publishable/anon key
   - secret/service-role key (server only)
   - the **direct** database connection string (for migrations)
2. Apply every migration in filename order, then the seed **only if** you want
   demo content in production:

   ```powershell
   Get-ChildItem supabase/migrations/*.sql | Sort-Object Name | ForEach-Object {
     psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f $_.FullName
   }
   psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f supabase/seed.sql
   ```

   ```bash
   for f in supabase/migrations/*.sql; do
     psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"
   done
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seed.sql
   ```

3. Create the `product-images` storage bucket if the API has not done so yet
   (it creates it lazily on the first upload).
4. Verify policies against a disposable project first:

   ```bash
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql
   ```

## 2 — API on Render

1. Create a Blueprint from the repo; Render reads `render.yaml`.
2. Set the secret environment variables in the dashboard (both are marked
   `sync: false`, so nothing secret is committed):

   | Variable | Value |
   |----------|-------|
   | `SUPABASE_URL` | production project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | secret key (server only) |
   | `SUPABASE_ANON_KEY` | publishable key |
   | `CORS_ORIGINS` | `https://your-client.vercel.app` (comma-separated, no trailing slash) |

3. Health check path is `/health/ready`. A 503 means Supabase is unreachable or
   paused, not that the Node process is down (`/health` covers that).
4. Copy the API URL — the client needs it as `VITE_API_URL`.

Render/Fly terminate TLS at the edge; the app already sets `trust proxy = 1`.
Requests are logged as JSON by pino with `authorization` and `cookie` redacted.

## 3 — Client on Vercel

1. Import the repository. `vercel.json` sets the workspace build, output
   directory and SPA rewrites, so `/admin/orders` and `/menu` resolve on refresh.
2. Add environment variables (Production and Preview):

   | Variable | Value |
   |----------|-------|
   | `VITE_SUPABASE_URL` | production project URL |
   | `VITE_SUPABASE_ANON_KEY` | publishable key |
   | `VITE_API_URL` | Render API URL (no trailing slash) |
   | `VITE_SITE_URL` | canonical site URL (used for OG/canonical tags) |

3. In Supabase → Authentication → URL Configuration, add the Vercel domain to
   **Site URL** and **Redirect URLs**.

## 4 — GitHub configuration

| Kind | Name | Purpose |
|------|------|---------|
| Secret | `RENDER_DEPLOY_HOOK` | Deploy API after CI passes |
| Secret | `VERCEL_DEPLOY_HOOK` | Deploy client after CI passes |
| Secret | `E2E_DATABASE_URL` | E2E: migrations + seed |
| Secret | `E2E_SUPABASE_URL` | E2E: API and client |
| Secret | `E2E_SUPABASE_ANON_KEY` | E2E: client |
| Secret | `E2E_SUPABASE_SERVICE_ROLE_KEY` | E2E: demo users + API |
| Secret | `E2E_DEMO_PASSWORD` | E2E: demo sign-in |
| Variable | `API_BASE_URL` | Keep-alive and deploy readiness check |
| Variable | `E2E_ENABLED` | `true` enables the Playwright job |
| Variable | `VITE_SUPABASE_URL` | Lighthouse build |
| Variable | `VITE_SUPABASE_ANON_KEY` | Lighthouse build |
| Variable | `VITE_API_URL` | Lighthouse build |
| Variable | `VITE_SITE_URL` | Lighthouse build |

Workflows:

- `ci.yml` — typecheck, lint, tests, images check, both builds (no secrets).
- `e2e.yml` — Playwright smoke suite; skipped unless `E2E_ENABLED=true`.
- `lighthouse.yml` — home/menu budgets: Performance 85, Accessibility 95, SEO 90.
- `deploy.yml` — runs only after `CI` succeeds on `main`; calls deploy hooks,
  then polls `/health/ready`.
- `keep-alive.yml` — every three days, calls `/health/ready` so a free-tier
  Supabase project does not pause and the API stays warm.

## 5 — Rollback

- Client: promote the previous deployment in Vercel.
- API: roll back to the previous deploy in Render, or redeploy a tag.
- Database: migrations are additive; restore from the Supabase backup if a
  migration must be reverted. Never edit an applied migration — add a new one.

## 6 — Screenshots

With a seeded environment running locally:

```bash
npm run dev
E2E_DEMO_PASSWORD='…' npm run screenshots
```

Files land in `docs/screenshots/`.
