-- ============================================================
-- Golden Crust Bakery — Base Schema
-- ============================================================

-- Enums
CREATE TYPE public.role AS ENUM ('super_admin', 'branch_manager', 'staff', 'customer');
CREATE TYPE public.order_type AS ENUM ('preorder', 'cake', 'catering');
CREATE TYPE public.order_status AS ENUM ('pending', 'confirmed', 'ready', 'collected', 'cancelled');

-- ────────────────────────────────────────────────────────────
-- Helper: updated_at trigger function
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ────────────────────────────────────────────────────────────
-- profiles
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name   TEXT,
  phone       TEXT,
  role        public.role NOT NULL DEFAULT 'customer',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ────────────────────────────────────────────────────────────
-- branches
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.branches (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  slug       TEXT NOT NULL UNIQUE,
  address    TEXT NOT NULL,
  phone      TEXT,
  opens_at   TIME NOT NULL DEFAULT '07:00',
  closes_at  TIME NOT NULL DEFAULT '18:00',
  features   TEXT[] NOT NULL DEFAULT '{}',
  image_url  TEXT,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_branches_slug ON public.branches (slug);
CREATE INDEX idx_branches_active ON public.branches (is_active);

CREATE TRIGGER branches_updated_at
  BEFORE UPDATE ON public.branches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- categories
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  description   TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_categories_slug ON public.categories (slug);

-- ────────────────────────────────────────────────────────────
-- products
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.products (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories (id) ON DELETE RESTRICT,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  price       NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  image_url   TEXT,
  allergens   TEXT[] NOT NULL DEFAULT '{}',
  tags        TEXT[] NOT NULL DEFAULT '{}',
  is_vegan    BOOLEAN NOT NULL DEFAULT FALSE,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_slug      ON public.products (slug);
CREATE INDEX idx_products_category  ON public.products (category_id);
CREATE INDEX idx_products_active    ON public.products (is_active);
CREATE INDEX idx_products_vegan     ON public.products (is_vegan);

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- branch_inventory
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.branch_inventory (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id   UUID NOT NULL REFERENCES public.branches  (id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products  (id) ON DELETE CASCADE,
  date        DATE NOT NULL DEFAULT CURRENT_DATE,
  qty_baked   INT NOT NULL DEFAULT 0,
  qty_left    INT NOT NULL DEFAULT 0,
  ready_at    TIMESTAMPTZ,
  sold_out_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (branch_id, product_id, date)
);

CREATE INDEX idx_inv_branch   ON public.branch_inventory (branch_id);
CREATE INDEX idx_inv_product  ON public.branch_inventory (product_id);
CREATE INDEX idx_inv_date     ON public.branch_inventory (date);

-- ────────────────────────────────────────────────────────────
-- cake_options
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.cake_options (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id       UUID NOT NULL UNIQUE REFERENCES public.products (id) ON DELETE CASCADE,
  sizes            JSONB NOT NULL DEFAULT '[]',
  flavours         JSONB NOT NULL DEFAULT '[]',
  lead_time_hours  INT NOT NULL DEFAULT 48
);

-- ────────────────────────────────────────────────────────────
-- orders
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.orders (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users (id) ON DELETE RESTRICT,
  branch_id   UUID NOT NULL REFERENCES public.branches (id) ON DELETE RESTRICT,
  type        public.order_type   NOT NULL,
  status      public.order_status NOT NULL DEFAULT 'pending',
  pickup_time TIMESTAMPTZ,
  total       NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_user    ON public.orders (user_id);
CREATE INDEX idx_orders_branch  ON public.orders (branch_id);
CREATE INDEX idx_orders_status  ON public.orders (status);

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- order_items
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.order_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES public.orders  (id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products (id) ON DELETE RESTRICT,
  quantity    INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price  NUMERIC(10, 2) NOT NULL,
  customisation JSONB
);

CREATE INDEX idx_order_items_order ON public.order_items (order_id);

-- ────────────────────────────────────────────────────────────
-- journal_posts
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.journal_posts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id    UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  title        TEXT NOT NULL,
  slug         TEXT NOT NULL UNIQUE,
  excerpt      TEXT,
  body         TEXT NOT NULL,
  cover_url    TEXT,
  tags         TEXT[] NOT NULL DEFAULT '{}',
  published_at TIMESTAMPTZ,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_journal_slug      ON public.journal_posts (slug);
CREATE INDEX idx_journal_published ON public.journal_posts (is_published, published_at DESC);

CREATE TRIGGER journal_updated_at
  BEFORE UPDATE ON public.journal_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- reviews
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  product_id  UUID REFERENCES public.products (id) ON DELETE CASCADE,
  branch_id   UUID REFERENCES public.branches (id) ON DELETE CASCADE,
  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body        TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT review_target CHECK (
    (product_id IS NOT NULL) OR (branch_id IS NOT NULL)
  )
);

CREATE INDEX idx_reviews_product ON public.reviews (product_id);
CREATE INDEX idx_reviews_branch  ON public.reviews (branch_id);

-- ────────────────────────────────────────────────────────────
-- staff_assignments
-- ────────────────────────────────────────────────────────────
CREATE TABLE public.staff_assignments (
  user_id    UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  branch_id  UUID NOT NULL REFERENCES public.branches (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, branch_id)
);

CREATE INDEX idx_staff_branch ON public.staff_assignments (branch_id);
