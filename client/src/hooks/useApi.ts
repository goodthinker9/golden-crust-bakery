import { supabase } from '@/lib/supabase';

const BASE = import.meta.env.VITE_API_URL ?? '';

/**
 * Base fetch helper. Automatically attaches the Supabase access token as a
 * Bearer header when a session is active, so protected server endpoints can
 * verify the caller without a separate login flow.
 */
export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  // Grab access token from the current Supabase session (if any)
  const { data: { session } } = await supabase.auth.getSession();
  const authHeader: Record<string, string> = session?.access_token
    ? { Authorization: `Bearer ${session.access_token}` }
    : {};

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
      ...(options?.headers ?? {}), // caller-supplied headers win
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error ?? `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}
