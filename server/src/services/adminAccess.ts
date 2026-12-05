import { supabase } from '../lib/supabase';
import type { AppError } from '../middleware/errorHandler';
import type { Role } from '../types/database';

/**
 * Branch scoping for every admin endpoint.
 *
 * super_admin  → unrestricted
 * branch_manager / staff → only the branches in staff_assignments
 */

export function forbidden(message = 'Not authorised for this branch'): AppError {
  const err = new Error(message) as AppError;
  err.statusCode = 403;
  return err;
}

export function notFound(message = 'Not found'): AppError {
  const err = new Error(message) as AppError;
  err.statusCode = 404;
  return err;
}

export function badRequest(message: string): AppError {
  const err = new Error(message) as AppError;
  err.statusCode = 400;
  return err;
}

export function conflict(message: string): AppError {
  const err = new Error(message) as AppError;
  err.statusCode = 409;
  return err;
}

export async function getAssignedBranchIds(userId: string): Promise<string[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('staff_assignments')
    .select('branch_id')
    .eq('user_id', userId);

  if (error) throw error;
  return ((data ?? []) as Array<{ branch_id: string }>).map((r) => r.branch_id);
}

/**
 * Throws 403 unless the user may act on this branch.
 * Used by every branch-scoped admin endpoint.
 */
export async function assertBranchAccess(
  userId: string,
  role: Role,
  branchId: string
): Promise<void> {
  if (role === 'super_admin') return;

  const branchIds = await getAssignedBranchIds(userId);
  if (!branchIds.includes(branchId)) {
    throw forbidden();
  }
}

/**
 * Resolves the branches a request may see.
 * Returns null for super_admin (meaning "all").
 *
 * When a branch filter is supplied it is validated against the caller's
 * assignments, so staff from another branch get a 403 instead of silently
 * receiving an empty list.
 */
export async function resolveBranchScope(
  userId: string,
  role: Role,
  requestedBranchId?: string
): Promise<string[] | null> {
  if (role === 'super_admin') {
    return requestedBranchId ? [requestedBranchId] : null;
  }

  const assigned = await getAssignedBranchIds(userId);

  if (requestedBranchId) {
    if (!assigned.includes(requestedBranchId)) throw forbidden();
    return [requestedBranchId];
  }

  return assigned;
}

/** Requires manager-level rights on a branch (plan edits, availability, hours). */
export function assertManagerRole(role: Role): void {
  if (role !== 'super_admin' && role !== 'branch_manager') {
    throw forbidden('Only branch managers can perform this action');
  }
}
