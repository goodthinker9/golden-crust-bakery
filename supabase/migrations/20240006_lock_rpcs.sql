-- ============================================================
-- Golden Crust Bakery — Lock order RPCs to service_role only
-- ============================================================
-- By default, SECURITY DEFINER functions are executable by any role.
-- We revoke that and grant only to service_role so that
-- authenticated/anon Supabase clients cannot call these directly.

-- create_order
REVOKE EXECUTE ON FUNCTION public.create_order(
  UUID, UUID, public.order_type, TIMESTAMPTZ, TEXT, NUMERIC, JSONB
) FROM PUBLIC;

REVOKE EXECUTE ON FUNCTION public.create_order(
  UUID, UUID, public.order_type, TIMESTAMPTZ, TEXT, NUMERIC, JSONB
) FROM anon;

REVOKE EXECUTE ON FUNCTION public.create_order(
  UUID, UUID, public.order_type, TIMESTAMPTZ, TEXT, NUMERIC, JSONB
) FROM authenticated;

GRANT EXECUTE ON FUNCTION public.create_order(
  UUID, UUID, public.order_type, TIMESTAMPTZ, TEXT, NUMERIC, JSONB
) TO service_role;

-- cancel_order
REVOKE EXECUTE ON FUNCTION public.cancel_order(UUID, UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cancel_order(UUID, UUID) FROM anon;
REVOKE EXECUTE ON FUNCTION public.cancel_order(UUID, UUID) FROM authenticated;
GRANT  EXECUTE ON FUNCTION public.cancel_order(UUID, UUID) TO service_role;

-- staff_cancel_order (defined in 20240007)
-- (grants applied there, after the function is created)
