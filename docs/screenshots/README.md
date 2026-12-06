# Screenshots

Portfolio captures are generated from a **seeded, running** app — never mocked.

```bash
npm run dev
E2E_DEMO_PASSWORD='the-demo-password' npm run screenshots
```

The script signs in as the demo customer and admin and writes:

| File | Page |
|------|------|
| `home.png` | `/` |
| `menu.png` | `/menu` |
| `order-flow.png` | `/order` (branch + pickup step) |
| `admin-dashboard.png` | `/admin` overview |
| `admin-orders.png` | `/admin/orders` |

Optional environment variables: `APP_URL` (default `http://127.0.0.1:5173`),
`DEMO_EMAIL_DOMAIN`.

**Status:** not captured in this workspace. The app requires a Supabase project
with migrations, seed and demo users before the pages have data; that credential
was unavailable. The command above produces the files once configured.
