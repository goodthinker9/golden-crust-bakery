/**
 * Vitest mock factory for the Supabase client.
 * Returns a fluent builder that resolves to `resolvedData` / `resolvedError`.
 */
export function makeSupabaseMock(
  resolvedData: unknown = null,
  resolvedError: unknown = null
) {
  const resolved = Promise.resolve({ data: resolvedData, error: resolvedError, count: null });

  const builder: Record<string, unknown> = {};
  const fluent = new Proxy(builder, {
    get(_target, prop) {
      if (prop === 'then')      return resolved.then.bind(resolved);
      if (prop === 'catch')     return resolved.catch.bind(resolved);
      // For select(..., { count }) we also need count
      if (prop === 'maybeSingle') return () => resolved;
      if (prop === 'single')      return () => resolved;
      if (prop === 'rpc')         return () => resolved;
      return () => fluent;  // all other chain calls return self
    },
  });

  return {
    from:  () => fluent,
    rpc:   () => resolved,
    auth:  { getUser: () => resolved },
  };
}
