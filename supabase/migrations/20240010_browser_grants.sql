-- Least-privilege grants for browser roles.
--
-- Supabase's newer projects no longer hand `anon` and `authenticated`
-- blanket table privileges. Start from zero and grant only what the
-- storefront and signed-in customers need. All other tables (catalogue,
-- inventory, staff, moderation) are read and written by the Express API
-- with the service role, which bypasses these grants.

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone) ON public.profiles TO authenticated;

GRANT SELECT ON public.orders TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin(), public.my_branch_ids(),
  public.is_branch_staff(uuid), public.is_branch_manager(uuid)
  TO anon, authenticated, service_role;
