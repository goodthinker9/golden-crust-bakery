import { supabase } from '../lib/supabase';
import { badRequest, conflict, notFound } from './adminAccess';
import { recordAudit } from './auditService';
import type { Role } from '../types/database';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export const ASSIGNABLE_ROLES: Role[] = ['super_admin', 'branch_manager', 'staff', 'customer'];

export async function listTeam(params: {
  q?: string;
  role?: Role;
  page: number;
  pageSize: number;
}) {
  const from = (params.page - 1) * params.pageSize;

  let query = db
    .from('profiles')
    .select(
      `id, full_name, phone, role, created_at,
       staff_assignments ( branch_id, branches ( id, name, slug ) )`,
      { count: 'exact' }
    )
    .order('role', { ascending: true })
    .order('full_name', { ascending: true })
    .range(from, from + params.pageSize - 1);

  if (params.q) query = query.ilike('full_name', `%${params.q}%`);
  if (params.role) query = query.eq('role', params.role);

  const { data, error, count } = await query;
  if (error) throw error;

  return {
    data: data ?? [],
    total: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

export async function changeRole(params: {
  actorId: string;
  userId: string;
  role: Role;
}) {
  if (params.actorId === params.userId) {
    const err = new Error('You cannot change your own role') as import('../middleware/errorHandler').AppError;
    err.statusCode = 403;
    throw err;
  }

  const { data: before, error: fetchErr } = await db
    .from('profiles')
    .select('id, role, full_name')
    .eq('id', params.userId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('User not found');

  if (before.role === params.role) {
    return before;
  }

  // Never leave the system without an administrator: the last super_admin
  // cannot be demoted (including by another super_admin).
  if (before.role === 'super_admin' && params.role !== 'super_admin') {
    const { count, error: countErr } = await db
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'super_admin');

    if (countErr) throw countErr;
    if ((count ?? 0) <= 1) {
      throw conflict('Cannot demote the last remaining super_admin');
    }
  }

  const { data, error } = await db
    .from('profiles')
    .update({ role: params.role })
    .eq('id', params.userId)
    .select()
    .single();

  if (error) throw error;

  // Role changes are always audit-logged.
  await recordAudit({
    actorId: params.actorId,
    action: 'role.change',
    entity: 'profiles',
    entityId: params.userId,
    before: { role: before.role },
    after: { role: params.role },
  });

  return data;
}

export async function assignBranch(params: {
  actorId: string;
  userId: string;
  branchId: string;
}) {
  const { data: branch, error: branchErr } = await db
    .from('branches')
    .select('id, name')
    .eq('id', params.branchId)
    .maybeSingle();

  if (branchErr) throw branchErr;
  if (!branch) throw badRequest('Branch not found');

  const { data: profile, error: profileErr } = await db
    .from('profiles')
    .select('id, role, full_name')
    .eq('id', params.userId)
    .maybeSingle();

  if (profileErr) throw profileErr;
  if (!profile) throw notFound('User not found');

  const { error } = await db
    .from('staff_assignments')
    .upsert(
      { user_id: params.userId, branch_id: params.branchId },
      { onConflict: 'user_id,branch_id' }
    );

  if (error) throw error;

  await recordAudit({
    actorId: params.actorId,
    action: 'assignment.add',
    entity: 'staff_assignments',
    entityId: `${params.userId}:${params.branchId}`,
    after: { user_id: params.userId, branch_id: params.branchId, branch: branch.name },
  });

  return { user_id: params.userId, branch_id: params.branchId };
}

export async function removeAssignment(params: {
  actorId: string;
  userId: string;
  branchId: string;
}) {
  const { error } = await db
    .from('staff_assignments')
    .delete()
    .eq('user_id', params.userId)
    .eq('branch_id', params.branchId);

  if (error) throw error;

  await recordAudit({
    actorId: params.actorId,
    action: 'assignment.remove',
    entity: 'staff_assignments',
    entityId: `${params.userId}:${params.branchId}`,
    before: { user_id: params.userId, branch_id: params.branchId },
  });

  return { user_id: params.userId, branch_id: params.branchId };
}
