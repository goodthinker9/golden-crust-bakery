-- ============================================================
-- Golden Crust Bakery — Order RPC v2 (Phase 3.5)
-- ============================================================
-- Replaces the Phase 3 versions of create_order and cancel_order.
-- Key changes:
--   • Stock reserved for the PICKUP DATE, not CURRENT_DATE.
--     The API passes p_inventory_date so the SQL never calls CURRENT_DATE.
--   • Atomic oversell guard: UPDATE ... WHERE qty_left >= quantity.
--     If no row is updated, raises SQLSTATE 'GC001' (mapped to 409).
--   • Removes GREATEST(0, ...) — if qty_left would go negative it means
--     a race condition slipped through; we raise instead of silently clamping.
--   • A staff variant (staff_cancel_order) checks branch membership, not
--     user_id ownership, so staff can cancel on behalf of customers.

-- ─────────────────────────────────────────────────────────────
-- create_order v2
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.create_order(
  p_user_id        UUID,
  p_branch_id      UUID,
  p_type           public.order_type,
  p_pickup_time    TIMESTAMPTZ,
  p_notes          TEXT,
  p_total          NUMERIC,
  p_items          JSONB,       -- [{product_id, quantity, unit_price, customisation?}]
  p_inventory_date DATE         -- caller computes this in BAKERY_TZ
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id UUID;
  v_item     JSONB;
  v_qty      INT;
  v_rows     INT;
BEGIN
  -- Insert the order first (inside the same transaction)
  INSERT INTO public.orders (user_id, branch_id, type, pickup_time, total, notes)
  VALUES (p_user_id, p_branch_id, p_type, p_pickup_time, p_total, p_notes)
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := (v_item->>'quantity')::INT;

    INSERT INTO public.order_items (order_id, product_id, quantity, unit_price, customisation)
    VALUES (
      v_order_id,
      (v_item->>'product_id')::UUID,
      v_qty,
      (v_item->>'unit_price')::NUMERIC,
      v_item->'customisation'
    );

    -- Only preorders consume daily stock
    IF p_type = 'preorder' THEN
      UPDATE public.branch_inventory
      SET
        qty_left    = qty_left - v_qty,
        sold_out_at = CASE WHEN qty_left - v_qty = 0 THEN NOW() ELSE sold_out_at END
      WHERE branch_id  = p_branch_id
        AND product_id = (v_item->>'product_id')::UUID
        AND date       = p_inventory_date
        AND qty_left   >= v_qty;   -- atomic guard: fails if stock raced to 0

      GET DIAGNOSTICS v_rows = ROW_COUNT;
      IF v_rows = 0 THEN
        -- Raise with a custom SQLSTATE the API maps to HTTP 409
        RAISE EXCEPTION 'Sold out: product % at branch % on %',
          v_item->>'product_id', p_branch_id, p_inventory_date
          USING ERRCODE = 'GC001';
      END IF;
    END IF;
  END LOOP;

  RETURN v_order_id;
END;
$$;

-- ─────────────────────────────────────────────────────────────
-- cancel_order v2  (customer — checks user_id ownership)
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.cancel_order(
  p_order_id UUID,
  p_user_id  UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order  public.orders%ROWTYPE;
  v_item   public.order_items%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.orders
  WHERE id = p_order_id AND user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or not yours' USING ERRCODE = 'P0002';
  END IF;

  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Only pending orders can be cancelled (current status: %)', v_order.status
      USING ERRCODE = 'P0001';
  END IF;

  IF v_order.type = 'preorder' THEN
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

-- ─────────────────────────────────────────────────────────────
-- staff_cancel_order  (staff/manager — checks branch membership)
-- ─────────────────────────────────────────────────────────────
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
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0002';
  END IF;

  -- Verify caller is assigned to this branch (or is super_admin)
  IF NOT (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.staff_assignments
      WHERE user_id = p_staff_uid AND branch_id = v_order.branch_id
    )
  ) THEN
    RAISE EXCEPTION 'Not authorised for this branch' USING ERRCODE = '42501';
  END IF;

  IF v_order.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Cannot cancel order with status %', v_order.status
      USING ERRCODE = 'P0001';
  END IF;

  IF v_order.type = 'preorder' THEN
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

-- Lock staff_cancel_order to service_role only
REVOKE EXECUTE ON FUNCTION public.staff_cancel_order(UUID, UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.staff_cancel_order(UUID, UUID) FROM anon;
REVOKE EXECUTE ON FUNCTION public.staff_cancel_order(UUID, UUID) FROM authenticated;
GRANT  EXECUTE ON FUNCTION public.staff_cancel_order(UUID, UUID) TO service_role;

-- Re-lock create_order after signature changed (new p_inventory_date param)
REVOKE EXECUTE ON FUNCTION public.create_order(
  UUID, UUID, public.order_type, TIMESTAMPTZ, TEXT, NUMERIC, JSONB, DATE
) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_order(
  UUID, UUID, public.order_type, TIMESTAMPTZ, TEXT, NUMERIC, JSONB, DATE
) FROM anon;
REVOKE EXECUTE ON FUNCTION public.create_order(
  UUID, UUID, public.order_type, TIMESTAMPTZ, TEXT, NUMERIC, JSONB, DATE
) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.create_order(
  UUID, UUID, public.order_type, TIMESTAMPTZ, TEXT, NUMERIC, JSONB, DATE
) TO service_role;
