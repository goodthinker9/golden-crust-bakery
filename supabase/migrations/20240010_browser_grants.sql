-- ============================================================
-- Golden Crust Bakery — browser role grants
-- ============================================================
-- Supabase's newer projects no longer hand `anon` and `authenticated`
-- blanket table privileges. RLS filters rows, but a role still needs the
-- underlying GRANT before any policy is evaluated.
--
-- This migration grants the browser the minimum it needs:
--   • SELECT on public catalogue / content tables
--   • SELECT on own-scoped operational tables (orders, profiles, …); RLS
--     decides which rows are visible
--   • INSERT/UPDATE only where a write policy already exists
--
-- Admin writes (categories, team, moderation, journal, audit) go through
-- the Express API with the service role and therefore need no grants here.
-- Write RPCs remain service_role-only (migrations 20240006 and 20240009).

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- ── Public catalogue and content ─────────────────────────────
GRANT SELECT ON
  public.branches,
  public.categories,
  public.products,
  public.cake_options,
  public.journal_posts,
  public.reviews,
  public.branch_inventory,
  public.product_branch_availability
TO anon, authenticated;

-- ── Authenticated operational tables (RLS scopes the rows) ───
GRANT SELECT ON
  public.profiles,
  public.staff_assignments,
  public.orders,
  public.order_items,
  public.contact_messages,
  public.newsletter_subscribers,
  public.audit_log
TO authenticated;

-- ── Writes that the browser performs directly ────────────────
-- Customers edit their own profile and write reviews.
GRANT UPDATE ON public.profiles TO authenticated;
GRANT INSERT, UPDATE ON public.reviews TO authenticated;

-- Order rows are created/cancelled through service-role RPCs. Staff move
-- status through the API, but the table grant and RLS policies must exist
-- for any direct authenticated read/update path used by clients.
GRANT UPDATE ON public.orders TO authenticated;
GRANT INSERT, UPDATE ON public.newsletter_subscribers TO anon, authenticated;
GRANT INSERT ON public.contact_messages TO anon, authenticated;

-- Staff sell stock; managers edit the bake plan and branch hours through
-- column-guard triggers that run for the browser role.
GRANT UPDATE ON public.branch_inventory TO authenticated;
GRANT UPDATE ON public.branches TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_branch_availability TO authenticated;

-- ── Sequences (uuid defaults need none, but keep future tables working) ──
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO anon, authenticated;
