-- ============================================================
-- Golden Crust Bakery — Phase 4: Admin & branch dashboards
-- ============================================================
-- Adds:
--   • audit_log with super_admin-only reads (writes happen in the API)
--   • is_branch_manager() and the staff / manager permission split
--   • a fixed staff_cancel_order() that reads the role from profiles
--     (the API calls it with the service role, so auth.uid() is NULL)
--   • per-branch product availability for managers
--   • inbox archiving for contact messages
--   • column guards so staff can only advance order status and
--     decrement stock, while managers own the bake plan and hours
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- Audit log
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.audit_log (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id   UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  TEXT,
  before     JSONB,
  after      JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor   ON public.audit_log (actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity  ON public.audit_log (entity, entity_id);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Only super admins may read the audit log. There is deliberately no INSERT
-- policy: rows are written by the API with the service role, which bypasses RLS.
DROP POLICY IF EXISTS "audit_admin_read" ON public.audit_log;
CREATE POLICY "audit_admin_read" ON public.audit_log
  FOR SELECT USING (public.is_admin());

-- ────────────────────────────────────────────────────────────
-- Branch manager helper
-- ────────────────────────────────────────────────────────────
-- SECURITY INVOKER on purpose: it only ever reads the caller's own
-- profiles / staff_assignments rows, so it needs no elevated rights and
-- does not have to be locked down like the write RPCs.
CREATE OR REPLACE FUNCTION public.is_branch_manager(p_branch_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_assignments sa
    JOIN public.profiles p ON p.id = sa.user_id
    WHERE sa.user_id = auth.uid()
      AND sa.branch_id = p_branch_id
      AND p.role = 'branch_manager'
  );
$$;

-- ────────────────────────────────────────────────────────────
-- Per-branch product availability
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_branch_availability (
  branch_id    UUID NOT NULL REFERENCES public.branches (id) ON DELETE CASCADE,
  product_id   UUID NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (branch_id, product_id)
);

ALTER TABLE public.product_branch_availability ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "availability_public_read" ON public.product_branch_availability;
CREATE POLICY "availability_public_read" ON public.product_branch_availability
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "availability_manager_write" ON public.product_branch_availability;
CREATE POLICY "availability_manager_write" ON public.product_branch_availability
  FOR ALL USING (
    public.is_admin() OR public.is_branch_manager(branch_id)
  );

-- ────────────────────────────────────────────────────────────
-- Contact inbox archiving
-- ────────────────────────────────────────────────────────────
ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_contact_archived
  ON public.contact_messages (archived_at);

-- ────────────────────────────────────────────────────────────
-- Branches: managers may maintain their own branch (hours etc.)
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "branches_manager_update" ON public.branches;
CREATE POLICY "branches_manager_update" ON public.branches
  FOR UPDATE USING (public.is_branch_manager(id))
  WITH CHECK (public.is_branch_manager(id));

-- Staff must never touch branch configuration.
CREATE OR REPLACE FUNCTION public.guard_branch_update()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.role;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW; -- service role / SQL editor
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();

  IF v_role = 'super_admin' OR public.is_branch_manager(NEW.id) THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Only branch managers can edit branch settings'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS branches_guard_update ON public.branches;
CREATE TRIGGER branches_guard_update
  BEFORE UPDATE ON public.branches
  FOR EACH ROW EXECUTE FUNCTION public.guard_branch_update();

-- ────────────────────────────────────────────────────────────
-- Inventory: staff decrement only; managers own the bake plan
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.guard_inventory_update()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.role;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW; -- service role / SQL editor
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();

  IF v_role = 'super_admin' OR public.is_branch_manager(NEW.branch_id) THEN
    RETURN NEW;
  END IF;

  -- Staff may only lower qty_left (selling stock).
  IF NEW.qty_baked   IS DISTINCT FROM OLD.qty_baked
     OR NEW.ready_at   IS DISTINCT FROM OLD.ready_at
     OR NEW.sold_out_at IS DISTINCT FROM OLD.sold_out_at
     OR NEW.date       IS DISTINCT FROM OLD.date
     OR NEW.product_id IS DISTINCT FROM OLD.product_id
     OR NEW.branch_id  IS DISTINCT FROM OLD.branch_id
     OR NEW.qty_left   > OLD.qty_left THEN
    RAISE EXCEPTION 'Only branch managers can edit the bake plan'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS inventory_guard_update ON public.branch_inventory;
CREATE TRIGGER inventory_guard_update
  BEFORE UPDATE ON public.branch_inventory
  FOR EACH ROW EXECUTE FUNCTION public.guard_inventory_update();

-- ────────────────────────────────────────────────────────────
-- Orders: staff may only move status; managers/admin edit freely
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.guard_order_update()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.role;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW; -- API / service role
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();

  IF v_role IN ('super_admin', 'branch_manager')
     OR NOT public.is_branch_staff(NEW.branch_id) THEN
    RETURN NEW;
  END IF;

  IF NEW.total      IS DISTINCT FROM OLD.total
     OR NEW.branch_id IS DISTINCT FROM OLD.branch_id
     OR NEW.user_id   IS DISTINCT FROM OLD.user_id
     OR NEW.type      IS DISTINCT FROM OLD.type
     OR NEW.pickup_time IS DISTINCT FROM OLD.pickup_time THEN
    RAISE EXCEPTION 'Staff can only update order status'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_guard_update ON public.orders;
CREATE TRIGGER orders_guard_update
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_order_update();

-- ────────────────────────────────────────────────────────────
-- staff_cancel_order: resolve the role from profiles
-- ────────────────────────────────────────────────────────────
-- The Express API calls this with the service role, so auth.uid() is NULL
-- and is_admin() can never be true. The role is therefore looked up for
-- p_staff_uid instead.
CREATE OR REPLACE FUNCTION public.staff_cancel_order(
  p_order_id  UUID,
  p_staff_uid UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item  public.order_items%ROWTYPE;
  v_role  public.role;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = p_staff_uid;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Not authorised for this branch' USING ERRCODE = '42501';
  END IF;

  -- Super admins may cancel anywhere; everyone else must be assigned
  -- to the order's branch.
  IF v_role <> 'super_admin' AND NOT EXISTS (
    SELECT 1 FROM public.staff_assignments
    WHERE user_id = p_staff_uid AND branch_id = v_order.branch_id
  ) THEN
    RAISE EXCEPTION 'Not authorised for this branch' USING ERRCODE = '42501';
  END IF;

  IF v_order.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Cannot cancel order with status %', v_order.status
      USING ERRCODE = 'P0001';
  END IF;

  IF v_order.type = 'preorder' AND v_order.pickup_time IS NOT NULL THEN
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = p_order_id LOOP
      UPDATE public.branch_inventory
      SET qty_left    = qty_left + v_item.quantity,
          sold_out_at = NULL
      WHERE branch_id  = v_order.branch_id
        AND product_id = v_item.product_id
        AND date       = v_order.pickup_time::DATE;
    END LOOP;
  END IF;

  UPDATE public.orders SET status = 'cancelled' WHERE id = p_order_id;
END;
$$;

-- Lock every write RPC in this migration to the service role.
REVOKE EXECUTE ON FUNCTION public.staff_cancel_order(UUID, UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.staff_cancel_order(UUID, UUID) FROM anon;
REVOKE EXECUTE ON FUNCTION public.staff_cancel_order(UUID, UUID) FROM authenticated;
GRANT  EXECUTE ON FUNCTION public.staff_cancel_order(UUID, UUID) TO service_role;

-- ────────────────────────────────────────────────────────────
-- Grants for the server's service-role client
-- ────────────────────────────────────────────────────────────
GRANT ALL PRIVILEGES ON TABLE public.audit_log TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.product_branch_availability TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
