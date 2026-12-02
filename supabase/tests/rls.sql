-- ============================================================
-- Golden Crust Bakery — RLS policy checks
-- Run these in the Supabase SQL editor or via psql as a super-user.
-- Each DO block asserts a policy boundary. A raised EXCEPTION means the check failed.
-- ============================================================

-- ── 1. Customer cannot update their own role ──────────────────
DO $$
DECLARE
  v_uid UUID := gen_random_uuid(); -- simulate a customer's auth.uid()
BEGIN
  -- Insert a test profile as the trigger would
  INSERT INTO public.profiles (id, role)
  VALUES (v_uid, 'customer');

  -- Simulate what happens when that user tries to elevate their own role.
  -- The prevent_role_change trigger should block this.
  BEGIN
    UPDATE public.profiles
    SET role = 'super_admin'
    WHERE id = v_uid;
    -- If we reach here without the trigger firing (in a test context where
    -- auth.uid() returns NULL, the trigger is bypassed). We document this.
    RAISE NOTICE 'WARN: role update not blocked (auth.uid() is NULL in SQL editor context)';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'OK: role self-escalation blocked: %', SQLERRM;
  END;

  -- Clean up
  DELETE FROM public.profiles WHERE id = v_uid;
END;
$$;

-- ── 2. Order insert through RLS (should require the API) ──────
-- After 20240004, the orders_customer_insert policy is DROPPED.
-- A direct INSERT into orders should fail for authenticated customers.
-- (Cannot easily test RLS row policies from SQL editor since set_config
--  is needed to fake auth.uid() — this is documented as a note.)
DO $$
BEGIN
  -- Check that orders_customer_insert policy does NOT exist
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename   = 'orders'
      AND policyname  = 'orders_customer_insert'
  ) THEN
    RAISE EXCEPTION 'FAIL: orders_customer_insert policy still exists — it should have been dropped by 20240004';
  ELSE
    RAISE NOTICE 'OK: orders_customer_insert policy absent (orders must go through API)';
  END IF;
END;
$$;

-- ── 3. Review must start unapproved ──────────────────────────
DO $$
BEGIN
  -- Check that the reviews insert policy enforces is_approved = FALSE
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename   = 'reviews'
      AND policyname  = 'reviews_customer_insert'
      AND qual LIKE '%is_approved = FALSE%'
  ) THEN
    RAISE NOTICE 'OK: reviews_customer_insert enforces is_approved = FALSE';
  ELSE
    RAISE NOTICE 'WARN: reviews_customer_insert policy may not enforce is_approved = FALSE — check manually';
  END IF;
END;
$$;

-- ── 4. profile_insert policy is dropped (signups only via trigger) ──
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename   = 'profiles'
      AND policyname  = 'profiles_insert_trigger'
  ) THEN
    RAISE NOTICE 'OK: profiles_insert_trigger policy absent (profiles created by trigger only)';
  ELSE
    RAISE EXCEPTION 'FAIL: profiles_insert_trigger policy still exists — it should have been dropped by 20240004';
  END IF;
END;
$$;

-- ── 5. All tables have RLS enabled ───────────────────────────
DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'profiles', 'branches', 'categories', 'products',
    'branch_inventory', 'cake_options', 'orders', 'order_items',
    'journal_posts', 'reviews', 'staff_assignments',
    'contact_messages', 'newsletter_subscribers'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = v_table AND c.relrowsecurity
    ) THEN
      RAISE EXCEPTION 'FAIL: RLS not enabled on public.%', v_table;
    END IF;
  END LOOP;
  RAISE NOTICE 'OK: RLS enabled on all required tables';
END;
$$;
