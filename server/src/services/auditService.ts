import { supabase } from '../lib/supabase';

export interface AuditEntry {
  actorId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
}

/**
 * Writes one row to public.audit_log.
 *
 * The table has no INSERT policy on purpose: only the API (service role) can
 * write to it, and reads are restricted to super_admins.
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from('audit_log').insert({
    actor_id: entry.actorId,
    action: entry.action,
    entity: entry.entity,
    entity_id: entry.entityId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });

  if (error) throw error;
}

export interface AuditFilters {
  actor?: string;
  entity?: string;
  action?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export async function listAuditLog(filters: AuditFilters) {
  const from = (filters.page - 1) * filters.pageSize;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query = (supabase as any)
    .from('audit_log')
    .select(
      `id, actor_id, action, entity, entity_id, before, after, created_at,
       profiles:actor_id ( id, full_name, role )`,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, from + filters.pageSize - 1);

  if (filters.actor) query = query.eq('actor_id', filters.actor);
  if (filters.entity) query = query.eq('entity', filters.entity);
  if (filters.action) query = query.eq('action', filters.action);
  if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00Z`);
  if (filters.to) query = query.lte('created_at', `${filters.to}T23:59:59Z`);

  const { data, error, count } = await query;
  if (error) throw error;

  return { data: data ?? [], total: count ?? 0 };
}
