-- 1. Harden SECURITY DEFINER functions
ALTER FUNCTION public.is_admin()            SET search_path = public;
ALTER FUNCTION public.my_branch_ids()       SET search_path = public;
ALTER FUNCTION public.is_branch_staff(uuid) SET search_path = public;
ALTER FUNCTION public.handle_new_user()     SET search_path = public;

-- 2. Block role changes by non-admins (service role / SQL editor have no auth.uid())
CREATE OR REPLACE FUNCTION public.prevent_role_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND auth.uid() IS NOT NULL
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can change roles';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_prevent_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_change();

-- Profiles are created by the signup trigger only
DROP POLICY IF EXISTS "profiles_insert_trigger" ON public.profiles;

-- 3. Reviews must start unapproved
DROP POLICY IF EXISTS "reviews_customer_insert" ON public.reviews;
CREATE POLICY "reviews_customer_insert" ON public.reviews
  FOR INSERT WITH CHECK (user_id = auth.uid() AND is_approved = FALSE);

-- 4. Orders are created and cancelled through the API only
DROP POLICY IF EXISTS "orders_customer_insert" ON public.orders;
DROP POLICY IF EXISTS "orders_staff_update"    ON public.orders;
DROP POLICY IF EXISTS "order_items_insert"     ON public.order_items;

CREATE POLICY "orders_staff_update" ON public.orders
  FOR UPDATE USING (public.is_admin() OR public.is_branch_staff(branch_id));

-- 5. Inventory is public to read (including sold-out rows)
DROP POLICY IF EXISTS "inventory_read_active" ON public.branch_inventory;
CREATE POLICY "inventory_public_read" ON public.branch_inventory
  FOR SELECT USING (TRUE);

-- 6. Basic size limits on public insert forms
ALTER TABLE public.contact_messages ADD CONSTRAINT contact_len CHECK (
  char_length(name) <= 100 AND char_length(email) <= 254
  AND char_length(subject) <= 200 AND char_length(message) <= 2000
);