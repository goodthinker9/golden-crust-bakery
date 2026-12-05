# Dashboard screenshots

The Phase 4 admin dashboard is designed to be captured at **1440 × 900** (desktop)
and **834 × 1112** (tablet). Save PNGs here with the names below.

| File | Page |
|------|------|
| `admin-overview.png` | `/admin` — KPIs, orders-by-hour chart, pickups |
| `admin-orders.png` | `/admin/orders` — filters and order drawer |
| `admin-inventory.png` | `/admin/inventory` — daily bake grid |
| `admin-products.png` | `/admin/products` — catalogue editor |
| `admin-team.png` | `/admin/team` — roles and branch assignments |
| `admin-reports.png` | `/admin/reports` — date range and sales chart |
| `admin-audit.png` | `/admin/audit` — audit trail |

## How to capture

1. Configure valid Supabase credentials (see the root README) and run the
   migrations and seed.
2. Create the demo accounts:

   ```bash
   DEMO_PASSWORD='…' npm run demo:users
   ```

3. Start the app (`npm run dev`) and sign in as `admin@goldencrust.test`
   (or the `DEMO_EMAIL_DOMAIN` you chose).
4. Capture each route at the sizes above, in both light and dark mode if
   you want both documented.

> **Status:** not captured in this environment — the configured Supabase keys
> are rejected by the API (`Invalid API key`), so sign-in and the admin routes
> cannot render. The files above are placeholders to be produced once valid
> credentials are available.
