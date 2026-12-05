-- ============================================================
-- Golden Crust Bakery — atomic stock decrement
-- ============================================================
-- Selling stock from the dashboard must be race-free: two staff members
-- tapping "sold" at the same time must never drive qty_left negative.
--
-- A single UPDATE … WHERE qty_left >= p_qty is atomic in Postgres, so the
-- check and the write happen under one row lock. The function is exposed
-- to the Express API only.

CREATE OR REPLACE FUNCTION public.decrement_stock(
  p_inventory_id UUID,
  p_qty          INT
)
RETURNS public.branch_inventory
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.branch_inventory%ROWTYPE;
BEGIN
  IF p_qty IS NULL OR p_qty < 1 THEN
    RAISE EXCEPTION 'qty must be at least 1' USING ERRCODE = '22023';
  END IF;

  UPDATE public.branch_inventory
  SET qty_left = qty_left - p_qty,
      -- Mark sold out exactly when the last unit is sold. A partial sale
      -- leaves an existing manual sold-out mark untouched.
      sold_out_at = CASE
        WHEN qty_left - p_qty = 0 THEN COALESCE(sold_out_at, NOW())
        ELSE sold_out_at
      END
  WHERE id = p_inventory_id
    AND qty_left >= p_qty
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM public.branch_inventory WHERE id = p_inventory_id) THEN
      RAISE EXCEPTION 'Not enough stock available' USING ERRCODE = 'GC002';
    END IF;
    RAISE EXCEPTION 'Inventory row not found' USING ERRCODE = 'P0002';
  END IF;

  RETURN v_row;
END;
$$;

-- Only the server's service-role client may sell stock.
REVOKE EXECUTE ON FUNCTION public.decrement_stock(UUID, INT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.decrement_stock(UUID, INT) FROM anon;
REVOKE EXECUTE ON FUNCTION public.decrement_stock(UUID, INT) FROM authenticated;
GRANT  EXECUTE ON FUNCTION public.decrement_stock(UUID, INT) TO service_role;
