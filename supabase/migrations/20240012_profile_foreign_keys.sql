-- 20240012_profile_foreign_keys.sql
-- PostgREST can only join tables that are exposed through the API. These columns
-- referenced auth.users (not exposed), so queries such as
--   profiles:user_id ( full_name )
-- failed with PGRST200 "no foreign key relationship found".
-- public.profiles.id is 1:1 with auth.users.id, so pointing the keys at profiles
-- keeps the same integrity and makes the joins work. Delete rules are unchanged.
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_user_id_fkey,
  ADD  CONSTRAINT orders_user_id_fkey
       FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE RESTRICT;

ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_user_id_fkey,
  ADD  CONSTRAINT reviews_user_id_fkey
       FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE CASCADE;

ALTER TABLE public.staff_assignments
  DROP CONSTRAINT IF EXISTS staff_assignments_user_id_fkey,
  ADD  CONSTRAINT staff_assignments_user_id_fkey
       FOREIGN KEY (user_id) REFERENCES public.profiles (id) ON DELETE CASCADE;

ALTER TABLE public.audit_log
  DROP CONSTRAINT IF EXISTS audit_log_actor_id_fkey,
  ADD  CONSTRAINT audit_log_actor_id_fkey
       FOREIGN KEY (actor_id) REFERENCES public.profiles (id) ON DELETE SET NULL;

ALTER TABLE public.journal_posts
  DROP CONSTRAINT IF EXISTS journal_posts_author_id_fkey,
  ADD  CONSTRAINT journal_posts_author_id_fkey
       FOREIGN KEY (author_id) REFERENCES public.profiles (id) ON DELETE SET NULL;

NOTIFY pgrst, 'reload schema';
