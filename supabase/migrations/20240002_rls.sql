-- ============================================================
-- Golden Crust Bakery — Row Level Security Policies
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- Helper functions
-- ────────────────────────────────────────────────────────────

-- Returns true when the calling user has the super_admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'super_admin'
  );
$$;

-- Returns the branch UUIDs the calling user is assigned to
CREATE OR REPLACE FUNCTION public.my_branch_ids()
RETURNS UUID[] LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT ARRAY(
    SELECT branch_id FROM public.staff_assignments
    WHERE user_id = auth.uid()
  );
$$;

-- Returns true if the user is a manager or staff for a given branch
CREATE OR REPLACE FUNCTION public.is_branch_staff(p_branch_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_assignments
    WHERE user_id = auth.uid() AND branch_id = p_branch_id
  );
$$;

-- ────────────────────────────────────────────────────────────
-- Enable RLS on every table
-- ────────────────────────────────────────────────────────────
ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_inventory  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cake_options      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_posts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_assignments ENABLE ROW LEVEL SECURITY;

-- ────────────────────────────────────────────────────────────
-- profiles
-- ────────────────────────────────────────────────────────────
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_insert_trigger" ON public.profiles
  FOR INSERT WITH CHECK (id = auth.uid() OR public.is_admin());

-- ────────────────────────────────────────────────────────────
-- branches  (public read of active rows)
-- ────────────────────────────────────────────────────────────
CREATE POLICY "branches_public_read" ON public.branches
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "branches_admin_all" ON public.branches
  FOR ALL USING (public.is_admin());

-- ────────────────────────────────────────────────────────────
-- categories  (public read)
-- ────────────────────────────────────────────────────────────
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (TRUE);

CREATE POLICY "categories_admin_all" ON public.categories
  FOR ALL USING (public.is_admin());

-- ────────────────────────────────────────────────────────────
-- products  (public read of active rows)
-- ────────────────────────────────────────────────────────────
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "products_admin_all" ON public.products
  FOR ALL USING (public.is_admin());

-- ────────────────────────────────────────────────────────────
-- branch_inventory  (branch staff can manage their branch)
-- ────────────────────────────────────────────────────────────
CREATE POLICY "inventory_read_active" ON public.branch_inventory
  FOR SELECT USING (
    public.is_admin()
    OR public.is_branch_staff(branch_id)
    OR sold_out_at IS NULL   -- public can see what's available
  );

CREATE POLICY "inventory_staff_write" ON public.branch_inventory
  FOR ALL USING (public.is_admin() OR public.is_branch_staff(branch_id));

-- ────────────────────────────────────────────────────────────
-- cake_options  (public read)
-- ────────────────────────────────────────────────────────────
CREATE POLICY "cake_options_public_read" ON public.cake_options
  FOR SELECT USING (TRUE);

CREATE POLICY "cake_options_admin_all" ON public.cake_options
  FOR ALL USING (public.is_admin());

-- ────────────────────────────────────────────────────────────
-- orders  (customers see their own; staff see their branch)
-- ────────────────────────────────────────────────────────────
CREATE POLICY "orders_customer_read" ON public.orders
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR public.is_branch_staff(branch_id)
  );

CREATE POLICY "orders_customer_insert" ON public.orders
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "orders_staff_update" ON public.orders
  FOR UPDATE USING (
    public.is_admin()
    OR public.is_branch_staff(branch_id)
    OR user_id = auth.uid()   -- customers can cancel their own pending order
  );

-- ────────────────────────────────────────────────────────────
-- order_items  (follow parent order access)
-- ────────────────────────────────────────────────────────────
CREATE POLICY "order_items_read" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (o.user_id = auth.uid() OR public.is_admin() OR public.is_branch_staff(o.branch_id))
    )
  );

CREATE POLICY "order_items_insert" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.user_id = auth.uid()
    )
  );

-- ────────────────────────────────────────────────────────────
-- journal_posts  (public read of published posts)
-- ────────────────────────────────────────────────────────────
CREATE POLICY "journal_public_read" ON public.journal_posts
  FOR SELECT USING (is_published = TRUE OR public.is_admin());

CREATE POLICY "journal_admin_all" ON public.journal_posts
  FOR ALL USING (public.is_admin());

-- ────────────────────────────────────────────────────────────
-- reviews
-- ────────────────────────────────────────────────────────────
CREATE POLICY "reviews_public_read" ON public.reviews
  FOR SELECT USING (is_approved = TRUE OR public.is_admin() OR user_id = auth.uid());

CREATE POLICY "reviews_customer_insert" ON public.reviews
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "reviews_admin_approve" ON public.reviews
  FOR UPDATE USING (public.is_admin());

-- ────────────────────────────────────────────────────────────
-- staff_assignments
-- ────────────────────────────────────────────────────────────
CREATE POLICY "staff_read_own" ON public.staff_assignments
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "staff_admin_all" ON public.staff_assignments
  FOR ALL USING (public.is_admin());
