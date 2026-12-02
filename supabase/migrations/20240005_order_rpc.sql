-- ============================================================
-- Golden Crust Bakery — Order creation RPC (Phase 3)
-- ============================================================
-- Called from the Express API with the service role key.
-- All validation happens in the API layer before this is called;
-- this function performs the atomic insert + inventory decrement.

CREATE OR REPLACE FUNCTION public.create_order(
  p_user_id      UUID,
  p_branch_id    UUID,
  p_type         public.order_type,
  p_pickup_time  TIMESTAMPTZ,
  p_notes        TEXT,
  p_total        NUMERIC,
  p_items        JSONB  -- [{product_id, quantity, unit_price, customisation?}]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id UUID;
  v_item     JSONB;
  v_today    DATE := CURRENT_DATE;
BEGIN
  -- Insert the order
  INSERT INTO public.orders (user_id, branch_id, type, pickup_time, total, notes)
  VALUES (p_user_id, p_branch_id, p_type, p_pickup_time, p_total, p_notes)
  RETURNING id INTO v_order_id;

  -- Insert order items and decrement inventory atomically
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    INSERT INTO public.order_items (order_id, product_id, quantity, unit_price, customisation)
    VALUES (
      v_order_id,
      (v_item->>'product_id')::UUID,
      (v_item->>'quantity')::INT,
      (v_item->>'unit_price')::NUMERIC,
      v_item->'customisation'
    );

    -- Decrement inventory (only for preorder type, cakes don't come from daily stock)
    IF p_type = 'preorder' THEN
      UPDATE public.branch_inventory
      SET
        qty_left    = GREATEST(0, qty_left - (v_item->>'quantity')::INT),
        sold_out_at = CASE
          WHEN qty_left - (v_item->>'quantity')::INT <= 0 THEN NOW()
          ELSE sold_out_at
        END
      WHERE branch_id = p_branch_id
        AND product_id = (v_item->>'product_id')::UUID
        AND date = v_today;
    END IF;
  END LOOP;

  RETURN v_order_id;
END;
$$;

-- Cancel an order and restore qty_left for preorders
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

  IF v_order.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Cannot cancel an order with status %', v_order.status USING ERRCODE = 'P0001';
  END IF;

  -- Restore inventory for preorders
  IF v_order.type = 'preorder' THEN
    FOR v_item IN
      SELECT * FROM public.order_items WHERE order_id = p_order_id
    LOOP
      UPDATE public.branch_inventory
      SET
        qty_left    = qty_left + v_item.quantity,
        sold_out_at = NULL
      WHERE branch_id = v_order.branch_id
        AND product_id = v_item.product_id
        AND date = v_order.pickup_time::DATE;
    END LOOP;
  END IF;

  UPDATE public.orders SET status = 'cancelled' WHERE id = p_order_id;
END;
$$;
