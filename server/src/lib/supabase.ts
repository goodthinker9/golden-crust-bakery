import { createClient } from '@supabase/supabase-js';
import { Database } from '../types/database';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables');
}

/**
 * Server-side service-role client — bypasses RLS.
 * Use for reads that require full visibility (e.g. loading prices server-side
 * during order creation) or for admin operations after your own authorization check.
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/**
 * User-scoped client using the anon key + the caller's JWT.
 * This respects RLS — only use it when you want Postgres policies to apply
 * (e.g. verifying that a row belongs to the authenticated user).
 *
 * Requires SUPABASE_ANON_KEY to be set in the environment.
 */
export function createUserClient(accessToken: string) {
  if (!supabaseAnonKey) {
    throw new Error('Missing SUPABASE_ANON_KEY environment variable');
  }
  return createClient<Database>(supabaseUrl!, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}
