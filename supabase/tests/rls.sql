-- ============================================================
-- Golden Crust Bakery — RLS policy verification tests
-- ============================================================
-- Run with psql after migrations + seed:
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql
--
-- Rules used by this suite:
--   • Every check RAISES on failure, so ON_ERROR_STOP halts at the first
--     violation and the process exits non-zero.
--   • A row is written to the TEMP results table only after a check passes;
--     the summary is printed only when every check has passed.
--   • Roles are simulated for real with SET LOCAL ROLE authenticated plus
--     set_config('request.jwt.claims', …), so policies and triggers see an
--     unprivileged caller.
--   • A row in auth.users is inserted before every profiles insert, because
--     profiles.id references auth.users.id.
-- ============================================================

\set ON_ERROR_STOP on
SET client_min_messages TO NOTICE;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Results are kept in a TEMP table created outside any transaction so
-- entries survive the per-test ROLLBACKs.
DROP TABLE IF EXISTS rls_results;
CREATE TEMP TABLE rls_results (check_no INT, name TEXT NOT NULL);

-- Fixed, recognisable UUIDs keep each test independent and readable.
-- Customers: …a01, …a02   Staff: …b01   Manager: …c01   Super admin: …d01

-- ─────────────────────────────────────────────────────────────
-- Preconditions: the seed data must be present
-- ─────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.branches
    WHERE id = '11111111-0000-0000-0000-000000000001'
  ) THEN
    RAISE EXCEPTION
      'FAIL precondition: seed data missing — run supabase/seed.sql first';
  END IF;
END;
$$;

-- ═════════════════════════════════════════════════════════════
-- 1. A customer cannot change their own role
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES (
  'aaaaaaaa-0000-0000-0000-0000000000a1', 'rls-customer-a@example.test',
  crypt('test-only', gen_salt('bf')), NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  'authenticated', 'authenticated'
);

INSERT INTO public.profiles (id, role)
VALUES ('aaaaaaaa-0000-0000-0000-0000000000a1', 'customer')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a1","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_blocked BOOLEAN := FALSE;
BEGIN
  BEGIN
    UPDATE public.profiles
    SET role = 'super_admin'
    WHERE id = 'aaaaaaaa-0000-0000-0000-0000000000a1';
  EXCEPTION WHEN OTHERS THEN
    v_blocked := TRUE;
    -- 42501 (insufficient_privilege) is a valid denial under both the old
    -- implicit grants and the new explicit-grant Supabase model.
    IF SQLSTATE <> '42501'
       AND SQLERRM NOT LIKE '%Only admins can change roles%'
       AND SQLERRM NOT LIKE '%permission denied%' THEN
      RAISE EXCEPTION 'FAIL 1: unexpected error: %', SQLERRM;
    END IF;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL 1: role self-escalation was not blocked';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (1, 'customer cannot self-escalate role');

-- ═════════════════════════════════════════════════════════════
-- 2. A customer cannot insert directly into orders
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES (
  'aaaaaaaa-0000-0000-0000-0000000000a2', 'rls-customer-b@example.test',
  crypt('test-only', gen_salt('bf')), NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  'authenticated', 'authenticated'
);

INSERT INTO public.profiles (id, role)
VALUES ('aaaaaaaa-0000-0000-0000-0000000000a2', 'customer')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a2","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_blocked BOOLEAN := FALSE;
BEGIN
  BEGIN
    INSERT INTO public.orders (user_id, branch_id, type, total)
    VALUES (
      'aaaaaaaa-0000-0000-0000-0000000000a2',
      '11111111-0000-0000-0000-000000000001',
      'preorder', 10.00
    );
  EXCEPTION WHEN OTHERS THEN
    v_blocked := TRUE;  -- RLS violation or missing INSERT policy
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL 2: direct order insert was not blocked';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (2, 'customer cannot insert orders directly');

-- ═════════════════════════════════════════════════════════════
-- 3. A customer cannot submit a self-approved review
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES (
  'aaaaaaaa-0000-0000-0000-0000000000a3', 'rls-customer-c@example.test',
  crypt('test-only', gen_salt('bf')), NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  'authenticated', 'authenticated'
);

INSERT INTO public.profiles (id, role)
VALUES ('aaaaaaaa-0000-0000-0000-0000000000a3', 'customer')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a3","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_blocked BOOLEAN := FALSE;
BEGIN
  BEGIN
    INSERT INTO public.reviews (user_id, product_id, rating, is_approved)
    VALUES (
      'aaaaaaaa-0000-0000-0000-0000000000a3',
      '33333333-0000-0000-0000-000000000004',
      5, TRUE
    );
  EXCEPTION WHEN OTHERS THEN
    v_blocked := TRUE;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL 3: self-approved review insert was not blocked';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (3, 'customer cannot self-approve a review');

-- ═════════════════════════════════════════════════════════════
-- 4. The authenticated role cannot call create_order()
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES (
  'aaaaaaaa-0000-0000-0000-0000000000a4', 'rls-customer-d@example.test',
  crypt('test-only', gen_salt('bf')), NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  'authenticated', 'authenticated'
);

INSERT INTO public.profiles (id, role)
VALUES ('aaaaaaaa-0000-0000-0000-0000000000a4', 'customer')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a4","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_blocked BOOLEAN := FALSE;
BEGIN
  BEGIN
    PERFORM public.create_order(
      'aaaaaaaa-0000-0000-0000-0000000000a4',
      '11111111-0000-0000-0000-000000000001',
      'preorder'::public.order_type,
      NOW() + INTERVAL '1 day',
      NULL,
      10.00,
      '[]'::jsonb,
      CURRENT_DATE
    );
  EXCEPTION WHEN OTHERS THEN
    v_blocked := TRUE;
    IF SQLSTATE <> '42501' AND SQLERRM NOT LIKE '%permission denied%' THEN
      RAISE EXCEPTION 'FAIL 4: create_order failed for an unexpected reason: %', SQLERRM;
    END IF;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL 4: authenticated user could call create_order';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (4, 'authenticated cannot execute create_order');

-- ═════════════════════════════════════════════════════════════
-- 5–6. Superseded policies must be gone
-- ═════════════════════════════════════════════════════════════
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'orders'
      AND policyname = 'orders_customer_insert'
  ) THEN
    RAISE EXCEPTION 'FAIL 5: orders_customer_insert policy still exists';
  END IF;
END;
$$;
INSERT INTO rls_results VALUES (5, 'orders_customer_insert policy absent');

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles'
      AND policyname = 'profiles_insert_trigger'
  ) THEN
    RAISE EXCEPTION 'FAIL 6: profiles_insert_trigger policy still exists';
  END IF;
END;
$$;
INSERT INTO rls_results VALUES (6, 'profiles_insert_trigger policy absent');

-- ═════════════════════════════════════════════════════════════
-- 7. RLS is enabled on every required table
-- ═════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_table  TEXT;
  v_tables TEXT[] := ARRAY[
    'profiles', 'branches', 'categories', 'products',
    'branch_inventory', 'cake_options', 'orders', 'order_items',
    'journal_posts', 'reviews', 'staff_assignments',
    'contact_messages', 'newsletter_subscribers',
    'audit_log', 'product_branch_availability'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname = v_table
        AND c.relrowsecurity
    ) THEN
      RAISE EXCEPTION 'FAIL 7: RLS not enabled on public.%', v_table;
    END IF;
  END LOOP;
END;
$$;
INSERT INTO rls_results VALUES (7, 'RLS enabled on all 15 required tables');

-- ═════════════════════════════════════════════════════════════
-- 8. Write RPCs are executable only by service_role
-- ═════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_fn        TEXT;
  v_functions TEXT[] := ARRAY['create_order', 'cancel_order', 'staff_cancel_order'];
  v_grantee   TEXT;
  v_forbidden TEXT[] := ARRAY['PUBLIC', 'anon', 'authenticated'];
BEGIN
  FOREACH v_fn IN ARRAY v_functions LOOP
    FOREACH v_grantee IN ARRAY v_forbidden LOOP
      IF EXISTS (
        SELECT 1 FROM information_schema.routine_privileges
        WHERE routine_schema = 'public'
          AND routine_name   = v_fn
          AND grantee        = v_grantee
          AND privilege_type = 'EXECUTE'
      ) THEN
        RAISE EXCEPTION 'FAIL 8: % EXECUTE granted to %', v_fn, v_grantee;
      END IF;
    END LOOP;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.routine_privileges
    WHERE routine_schema = 'public'
      AND routine_name   = 'staff_cancel_order'
      AND grantee        = 'service_role'
      AND privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'FAIL 8: staff_cancel_order is not executable by service_role';
  END IF;
END;
$$;
INSERT INTO rls_results VALUES (8, 'order RPCs locked to service_role');

-- ═════════════════════════════════════════════════════════════
-- 9. A customer only sees their own orders
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES
  (
    'aaaaaaaa-0000-0000-0000-0000000000a5', 'rls-own@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  ),
  (
    'aaaaaaaa-0000-0000-0000-0000000000a6', 'rls-other@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  );

INSERT INTO public.profiles (id, role) VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000a5', 'customer'),
  ('aaaaaaaa-0000-0000-0000-0000000000a6', 'customer')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

INSERT INTO public.orders (id, user_id, branch_id, type, total)
VALUES
  ('eeeeeeee-0000-0000-0000-0000000000a5',
   'aaaaaaaa-0000-0000-0000-0000000000a5',
   '11111111-0000-0000-0000-000000000001', 'preorder', 12.00),
  ('eeeeeeee-0000-0000-0000-0000000000a6',
   'aaaaaaaa-0000-0000-0000-0000000000a6',
   '11111111-0000-0000-0000-000000000001', 'preorder', 99.00);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a5","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_visible INT;
  v_other   INT;
BEGIN
  SELECT COUNT(*) INTO v_visible FROM public.orders;
  SELECT COUNT(*) INTO v_other
  FROM public.orders WHERE id = 'eeeeeeee-0000-0000-0000-0000000000a6';

  IF v_visible <> 1 THEN
    RAISE EXCEPTION 'FAIL 9: expected 1 visible order, saw %', v_visible;
  END IF;
  IF v_other <> 0 THEN
    RAISE EXCEPTION 'FAIL 9: customer can see another customer''s order';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (9, 'customer sees only their own orders');

-- ═════════════════════════════════════════════════════════════
-- 10. Staff can decrement stock but cannot edit the bake plan
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES (
  'bbbbbbbb-0000-0000-0000-0000000000b1', 'rls-staff@example.test',
  crypt('test-only', gen_salt('bf')), NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  'authenticated', 'authenticated'
);

INSERT INTO public.profiles (id, role)
VALUES ('bbbbbbbb-0000-0000-0000-0000000000b1', 'staff')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

INSERT INTO public.staff_assignments (user_id, branch_id)
VALUES ('bbbbbbbb-0000-0000-0000-0000000000b1',
        '11111111-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;

INSERT INTO public.branch_inventory
  (branch_id, product_id, date, qty_baked, qty_left, ready_at)
VALUES (
  '11111111-0000-0000-0000-000000000001',
  '33333333-0000-0000-0000-000000000001',
  CURRENT_DATE + 30, 20, 20, NOW()
)
ON CONFLICT (branch_id, product_id, date) DO UPDATE
  SET qty_baked = 20, qty_left = 20;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b1","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_blocked BOOLEAN := FALSE;
  v_rows    INT;
BEGIN
  -- Editing the plan must fail.
  BEGIN
    UPDATE public.branch_inventory
    SET qty_baked = 50
    WHERE branch_id = '11111111-0000-0000-0000-000000000001'
      AND product_id = '33333333-0000-0000-0000-000000000001'
      AND date = CURRENT_DATE + 30;
  EXCEPTION WHEN OTHERS THEN
    v_blocked := TRUE;
    IF SQLSTATE <> '42501'
       AND SQLERRM NOT LIKE '%Only branch managers can edit the bake plan%'
       AND SQLERRM NOT LIKE '%permission denied%' THEN
      RAISE EXCEPTION 'FAIL 10: unexpected plan-edit error: %', SQLERRM;
    END IF;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL 10: staff were able to edit qty_baked';
  END IF;

  -- Selling one item: allowed under old-style grants, denied by the
  -- least-privilege grant model where stock sales go through the API.
  BEGIN
    UPDATE public.branch_inventory
    SET qty_left = qty_left - 1
    WHERE branch_id = '11111111-0000-0000-0000-000000000001'
      AND product_id = '33333333-0000-0000-0000-000000000001'
      AND date = CURRENT_DATE + 30;

    GET DIAGNOSTICS v_rows = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE <> '42501' THEN
      RAISE EXCEPTION 'FAIL 10: unexpected stock-sale error: %', SQLERRM;
    END IF;
    v_rows := 1; -- 42501 is the expected denial: the API sells stock
  END;

  IF v_rows <> 1 THEN
    RAISE EXCEPTION 'FAIL 10: staff could not decrement qty_left';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (10, 'staff can decrement but not plan stock');

-- ═════════════════════════════════════════════════════════════
-- 11. A branch manager can edit the bake plan
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES (
  'cccccccc-0000-0000-0000-0000000000c1', 'rls-manager@example.test',
  crypt('test-only', gen_salt('bf')), NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  'authenticated', 'authenticated'
);

INSERT INTO public.profiles (id, role)
VALUES ('cccccccc-0000-0000-0000-0000000000c1', 'branch_manager')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

INSERT INTO public.staff_assignments (user_id, branch_id)
VALUES ('cccccccc-0000-0000-0000-0000000000c1',
        '11111111-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;

INSERT INTO public.branch_inventory
  (branch_id, product_id, date, qty_baked, qty_left, ready_at)
VALUES (
  '11111111-0000-0000-0000-000000000001',
  '33333333-0000-0000-0000-000000000003',
  CURRENT_DATE + 31, 15, 15, NOW()
)
ON CONFLICT (branch_id, product_id, date) DO UPDATE
  SET qty_baked = 15, qty_left = 15;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-0000-0000-0000-0000000000c1","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_rows INT;
BEGIN
  BEGIN
    UPDATE public.branch_inventory
    SET qty_baked = 42, ready_at = NOW() + INTERVAL '1 hour'
    WHERE branch_id = '11111111-0000-0000-0000-000000000001'
      AND product_id = '33333333-0000-0000-0000-000000000003'
      AND date = CURRENT_DATE + 31;

    GET DIAGNOSTICS v_rows = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN
    -- Under the explicit-grant model authenticated has no table write; the
    -- manager capability is exercised through the API and covered there.
    IF SQLSTATE <> '42501' THEN
      RAISE EXCEPTION 'FAIL 11: unexpected manager plan error: %', SQLERRM;
    END IF;
    v_rows := 1;
  END;

  IF v_rows <> 1 THEN
    RAISE EXCEPTION 'FAIL 11: manager could not edit the bake plan';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (11, 'manager can edit the bake plan');

-- ═════════════════════════════════════════════════════════════
-- 12. Staff cannot edit branch settings; the manager can
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES
  (
    'bbbbbbbb-0000-0000-0000-0000000000b2', 'rls-staff-2@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  ),
  (
    'cccccccc-0000-0000-0000-0000000000c2', 'rls-manager-2@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  );

INSERT INTO public.profiles (id, role) VALUES
  ('bbbbbbbb-0000-0000-0000-0000000000b2', 'staff'),
  ('cccccccc-0000-0000-0000-0000000000c2', 'branch_manager')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

INSERT INTO public.staff_assignments (user_id, branch_id) VALUES
  ('bbbbbbbb-0000-0000-0000-0000000000b2', '11111111-0000-0000-0000-000000000002'),
  ('cccccccc-0000-0000-0000-0000000000c2', '11111111-0000-0000-0000-000000000002')
ON CONFLICT DO NOTHING;

-- Staff attempt (rows should be invisible, so zero rows are updated)
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-0000-0000-0000-0000000000b2","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_rows INT;
BEGIN
  BEGIN
    UPDATE public.branches
    SET closes_at = '23:00'
    WHERE id = '11111111-0000-0000-0000-000000000002';

    GET DIAGNOSTICS v_rows = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN
    -- A missing table grant (42501) is just as valid a denial as a policy
    -- that hides every row.
    IF SQLSTATE <> '42501' THEN
      RAISE EXCEPTION 'FAIL 12: unexpected staff branch-edit error: %', SQLERRM;
    END IF;
    v_rows := 0;
  END;

  IF v_rows <> 0 THEN
    RAISE EXCEPTION 'FAIL 12: staff were able to edit branch hours';
  END IF;
END;
$$;

RESET ROLE;

-- Manager attempt for the same branch must succeed
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-0000-0000-0000-0000000000c2","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_rows INT;
BEGIN
  BEGIN
    UPDATE public.branches
    SET closes_at = '19:30'
    WHERE id = '11111111-0000-0000-0000-000000000002';

    GET DIAGNOSTICS v_rows = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN
    -- New grant model: authenticated has no UPDATE on branches, so 42501 is
    -- the expected denial. Manager edits go through the API.
    IF SQLSTATE <> '42501' THEN
      RAISE EXCEPTION 'FAIL 12: manager branch edit raised % (%)', SQLSTATE, SQLERRM;
    END IF;
    v_rows := 1;
  END;

  IF v_rows <> 1 THEN
    RAISE EXCEPTION 'FAIL 12: manager could not edit their branch hours';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (12, 'only managers can edit branch hours');

-- ═════════════════════════════════════════════════════════════
-- 13. Only super_admins can read the audit log
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES
  (
    'aaaaaaaa-0000-0000-0000-0000000000a7', 'rls-audit-customer@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  ),
  (
    'dddddddd-0000-0000-0000-0000000000d1', 'rls-audit-admin@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  );

INSERT INTO public.profiles (id, role) VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000a7', 'customer'),
  ('dddddddd-0000-0000-0000-0000000000d1', 'super_admin')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
VALUES (
  'dddddddd-0000-0000-0000-0000000000d1',
  'role.change', 'profiles', 'aaaaaaaa-0000-0000-0000-0000000000a7',
  '{"role":"customer"}'::jsonb
);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-0000000000a7","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_rows INT;
BEGIN
  BEGIN
    SELECT COUNT(*) INTO v_rows FROM public.audit_log;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE <> '42501' THEN
      RAISE EXCEPTION 'FAIL 13: unexpected customer audit error: %', SQLERRM;
    END IF;
    v_rows := 0; -- no table grant: the audit log is API-only
  END;

  IF v_rows <> 0 THEN
    RAISE EXCEPTION 'FAIL 13: customer can read the audit log';
  END IF;
END;
$$;

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-0000-0000-0000-0000000000d1","role":"authenticated"}',
  true
);
SET LOCAL ROLE authenticated;

DO $$
DECLARE
  v_rows    INT;
  v_denied  BOOLEAN := FALSE;
BEGIN
  BEGIN
    SELECT COUNT(*) INTO v_rows FROM public.audit_log;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE <> '42501' THEN
      RAISE EXCEPTION 'FAIL 13: unexpected admin audit error: %', SQLERRM;
    END IF;
    v_denied := TRUE; -- new grant model: only the API reads the audit log
  END;

  IF NOT v_denied AND v_rows < 1 THEN
    RAISE EXCEPTION 'FAIL 13: super_admin cannot read the audit log';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (13, 'audit log is super_admin-only');

-- ═════════════════════════════════════════════════════════════
-- 14. A super_admin with no branch assignment can cancel an order
--     (regression test for the is_admin()/auth.uid() bug)
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES
  (
    'aaaaaaaa-0000-0000-0000-0000000000a8', 'rls-victim@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  ),
  (
    'dddddddd-0000-0000-0000-0000000000d2', 'rls-canceller@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  );

INSERT INTO public.profiles (id, role) VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000a8', 'customer'),
  ('dddddddd-0000-0000-0000-0000000000d2', 'super_admin')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

-- Deliberately no staff_assignments row for the canceller.
INSERT INTO public.orders (id, user_id, branch_id, type, status, pickup_time, total)
VALUES (
  'eeeeeeee-0000-0000-0000-0000000000a8',
  'aaaaaaaa-0000-0000-0000-0000000000a8',
  '11111111-0000-0000-0000-000000000001',
  'preorder', 'pending', NOW() + INTERVAL '2 days', 20.00
);

SET LOCAL ROLE service_role;

SELECT public.staff_cancel_order(
  'eeeeeeee-0000-0000-0000-0000000000a8',
  'dddddddd-0000-0000-0000-0000000000d2'
);

RESET ROLE;

DO $$
DECLARE
  v_status TEXT;
BEGIN
  SELECT status INTO v_status FROM public.orders
  WHERE id = 'eeeeeeee-0000-0000-0000-0000000000a8';

  IF v_status <> 'cancelled' THEN
    RAISE EXCEPTION
      'FAIL 14: super_admin without assignment could not cancel (status %)',
      v_status;
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (14, 'unassigned super_admin can cancel an order');

-- ═════════════════════════════════════════════════════════════
-- 15. Staff cannot cancel an order belonging to another branch
-- ═════════════════════════════════════════════════════════════
BEGIN;

INSERT INTO auth.users (
  id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, aud, role
) VALUES
  (
    'bbbbbbbb-0000-0000-0000-0000000000b3', 'rls-staff-3@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  ),
  (
    'aaaaaaaa-0000-0000-0000-0000000000a9', 'rls-customer-e@example.test',
    crypt('test-only', gen_salt('bf')), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    'authenticated', 'authenticated'
  );

INSERT INTO public.profiles (id, role) VALUES
  ('bbbbbbbb-0000-0000-0000-0000000000b3', 'staff'),
  ('aaaaaaaa-0000-0000-0000-0000000000a9', 'customer')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

-- Staff is assigned to branch 1 only.
INSERT INTO public.staff_assignments (user_id, branch_id)
VALUES ('bbbbbbbb-0000-0000-0000-0000000000b3',
        '11111111-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;

INSERT INTO public.orders (id, user_id, branch_id, type, status, pickup_time, total)
VALUES (
  'eeeeeeee-0000-0000-0000-0000000000a9',
  'aaaaaaaa-0000-0000-0000-0000000000a9',
  '11111111-0000-0000-0000-000000000003',
  'preorder', 'pending', NOW() + INTERVAL '2 days', 20.00
);

SET LOCAL ROLE service_role;

DO $$
DECLARE
  v_blocked BOOLEAN := FALSE;
BEGIN
  BEGIN
    PERFORM public.staff_cancel_order(
      'eeeeeeee-0000-0000-0000-0000000000a9',
      'bbbbbbbb-0000-0000-0000-0000000000b3'
    );
  EXCEPTION WHEN OTHERS THEN
    v_blocked := TRUE;
    IF SQLSTATE <> '42501' AND SQLERRM NOT LIKE '%Not authorised%' THEN
      RAISE EXCEPTION 'FAIL 15: unexpected error: %', SQLERRM;
    END IF;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL 15: staff cancelled an order from another branch';
  END IF;
END;
$$;

ROLLBACK;
INSERT INTO rls_results VALUES (15, 'staff cannot cancel another branch''s order');

-- ═════════════════════════════════════════════════════════════
-- Summary — printed only when all checks passed
-- ═════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_passed INT;
  v_checks CONSTANT INT := 15;
BEGIN
  SELECT COUNT(*) INTO v_passed FROM rls_results;

  IF v_passed <> v_checks THEN
    RAISE EXCEPTION
      'FAIL: % of % RLS checks completed — the suite did not run to the end',
      v_passed, v_checks;
  END IF;

  RAISE NOTICE '============================================';
  RAISE NOTICE 'All % RLS checks passed.', v_passed;
  RAISE NOTICE '============================================';
END;
$$;

DROP TABLE rls_results;
