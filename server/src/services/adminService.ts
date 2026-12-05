import { supabase } from '../lib/supabase';
import { assertBranchAccess, badRequest, notFound } from './adminAccess';
import { advanceOrderStatus, isValidStatusTransition, todayInBakeryTz } from './orderService';
import { recordAudit } from './auditService';
import type { Role } from '../types/database';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const ACTIVE_STATUSES = ['pending', 'confirmed', 'ready'];

export function nextStatuses(status: string): string[] {
  const map: Record<string, string[]> = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['ready', 'cancelled'],
    ready: ['collected'],
    collected: [],
    cancelled: [],
  };
  return map[status] ?? [];
}

// ─────────────────────────────────────────────────────────────
// Overview
// ─────────────────────────────────────────────────────────────

export async function getOverview(params: {
  branchIds: string[] | null;
  branchId?: string;
}) {
  const today = todayInBakeryTz();
  const dayStart = `${today}T00:00:00`;
  const dayEnd = `${today}T23:59:59`;

  let ordersQuery = db
    .from('orders')
    .select(`
      id, status, total, type, pickup_time, created_at,
      profiles:user_id ( full_name ),
      branches ( id, name )
    `)
    .gte('created_at', dayStart)
    .lte('created_at', dayEnd)
    .order('created_at', { ascending: false })
    .limit(1000);

  if (params.branchId) ordersQuery = ordersQuery.eq('branch_id', params.branchId);
  else if (params.branchIds) ordersQuery = ordersQuery.in('branch_id', params.branchIds);

  const { data: orders, error: ordersErr } = await ordersQuery;
  if (ordersErr) throw ordersErr;

  const rows = (orders ?? []) as Array<{
    id: string;
    status: string;
    total: number;
    type: string;
    pickup_time: string | null;
    created_at: string;
    branches?: { id: string; name: string } | null;
  }>;

  const live = rows.filter((o) => o.status !== 'cancelled');
  const revenue = live.reduce((sum, o) => sum + Number(o.total), 0);
  const pendingCount = rows.filter((o) => o.status === 'pending').length;

  // Orders by hour for the chart (24 buckets, bakery-local display later).
  const byHour = new Map<number, number>();
  for (const order of rows) {
    const hour = new Date(order.created_at).getHours();
    byHour.set(hour, (byHour.get(hour) ?? 0) + 1);
  }
  const ordersByHour = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, '0')}:00`,
    orders: byHour.get(hour) ?? 0,
  }));

  // Next pickups
  const nowIso = new Date().toISOString();
  let pickupsQuery = db
    .from('orders')
    .select(`
      id, status, pickup_time, total, type,
      profiles:user_id ( full_name, phone ),
      branches ( id, name )
    `)
    .in('status', ['pending', 'confirmed', 'ready'])
    .gte('pickup_time', nowIso)
    .order('pickup_time', { ascending: true })
    .limit(8);

  if (params.branchId) pickupsQuery = pickupsQuery.eq('branch_id', params.branchId);
  else if (params.branchIds) pickupsQuery = pickupsQuery.in('branch_id', params.branchIds);

  const { data: pickups, error: pickupsErr } = await pickupsQuery;
  if (pickupsErr) throw pickupsErr;

  // Low stock today
  let stockQuery = db
    .from('branch_inventory')
    .select(`
      id, branch_id, product_id, qty_left, qty_baked, date,
      products ( id, name ),
      branches ( id, name )
    `)
    .eq('date', today)
    .lte('qty_left', 3)
    .order('qty_left', { ascending: true })
    .limit(20);

  if (params.branchId) stockQuery = stockQuery.eq('branch_id', params.branchId);
  else if (params.branchIds) stockQuery = stockQuery.in('branch_id', params.branchIds);

  const { data: lowStock, error: stockErr } = await stockQuery;
  if (stockErr) throw stockErr;

  return {
    date: today,
    stats: {
      ordersToday: rows.length,
      revenueToday: Number(revenue.toFixed(2)),
      pendingCount,
      lowStockCount: (lowStock ?? []).length,
      activeCount: rows.filter((o) => ACTIVE_STATUSES.includes(o.status)).length,
    },
    ordersByHour,
    nextPickups: pickups ?? [],
    lowStock: lowStock ?? [],
  };
}

// ─────────────────────────────────────────────────────────────
// Orders list / detail
// ─────────────────────────────────────────────────────────────

export interface AdminOrderFilters {
  branchIds: string[] | null;
  branchId?: string;
  status?: string;
  type?: string;
  date?: string;
  q?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
  sort: 'created_at' | 'pickup_time' | 'total' | 'status';
  order: 'asc' | 'desc';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listOrders(filters: AdminOrderFilters) {
  const from = (filters.page - 1) * filters.pageSize;

  let query = db
    .from('orders')
    .select(
      `id, user_id, branch_id, type, status, pickup_time, total, notes, created_at,
       profiles:user_id ( id, full_name, phone ),
       branches ( id, name, slug ),
       order_items ( id, quantity, unit_price, products ( id, name ) )`,
      { count: 'exact' }
    )
    .order(filters.sort, { ascending: filters.order === 'asc' })
    .range(from, from + filters.pageSize - 1);

  if (filters.branchId) query = query.eq('branch_id', filters.branchId);
  else if (filters.branchIds) query = query.in('branch_id', filters.branchIds);

  if (filters.status) query = query.eq('status', filters.status);
  if (filters.type) query = query.eq('type', filters.type);

  if (filters.date) {
    query = query
      .gte('pickup_time', `${filters.date}T00:00:00`)
      .lte('pickup_time', `${filters.date}T23:59:59`);
  }
  if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00`);
  if (filters.to) query = query.lte('created_at', `${filters.to}T23:59:59`);

  if (filters.q) {
    const term = filters.q.trim();

    if (UUID_RE.test(term)) {
      query = query.eq('id', term);
    } else {
      // Search customers by name, then filter orders by those user ids.
      const { data: matches, error } = await db
        .from('profiles')
        .select('id')
        .ilike('full_name', `%${term}%`)
        .limit(100);

      if (error) throw error;

      const ids = ((matches ?? []) as Array<{ id: string }>).map((r) => r.id);
      if (ids.length === 0) {
        return { data: [], total: 0, page: filters.page, pageSize: filters.pageSize };
      }
      query = query.in('user_id', ids);
    }
  }

  const { data, error, count } = await query;
  if (error) throw error;

  return {
    data: ((data ?? []) as Array<Record<string, unknown>>).map((order) => ({
      ...order,
      allowed_next: nextStatuses(String(order.status)),
    })),
    total: count ?? 0,
    page: filters.page,
    pageSize: filters.pageSize,
  };
}

export async function getOrderDetail(
  orderId: string,
  branchIds: string[] | null,
  actor?: { actorId: string; role: Role }
) {
  const { data, error } = await db
    .from('orders')
    .select(
      `id, user_id, branch_id, type, status, pickup_time, total, notes, created_at,
       profiles:user_id ( id, full_name, phone, role ),
       branches ( id, name, slug, address, phone ),
       order_items (
         id, quantity, unit_price, customisation,
         products ( id, name, slug, price, allergens )
       )`
    )
    .eq('id', orderId)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw notFound('Order not found');

  if (actor) {
    await assertBranchAccess(actor.actorId, actor.role, data.branch_id);
  }

  if (branchIds !== null && !branchIds.includes(data.branch_id)) {
    throw notFound('Order not found');
  }

  return { ...data, allowed_next: nextStatuses(data.status) };
}

export async function setOrderStatus(params: {
  orderId: string;
  status: string;
  actorId: string;
  role: Role;
  branchIds: string[] | null;
}) {
  const { data: before, error } = await db
    .from('orders')
    .select('id, status, branch_id')
    .eq('id', params.orderId)
    .maybeSingle();

  if (error) throw error;
  if (!before) throw notFound('Order not found');

  // Staff from another branch must get a 403, not a silent 404.
  await assertBranchAccess(params.actorId, params.role, before.branch_id);

  if (params.branchIds !== null && !params.branchIds.includes(before.branch_id)) {
    throw notFound('Order not found');
  }

  if (!isValidStatusTransition(before.status, params.status)) {
    throw badRequest(`Cannot transition from ${before.status} to ${params.status}`);
  }

  await advanceOrderStatus(params.orderId, params.status, params.branchIds);

  await recordAudit({
    actorId: params.actorId,
    action: 'order.status',
    entity: 'orders',
    entityId: params.orderId,
    before: { status: before.status },
    after: { status: params.status },
  });

  return { id: params.orderId, status: params.status };
}

export async function cancelOrderAsStaff(params: {
  orderId: string;
  actorId: string;
  role: Role;
  branchIds: string[] | null;
}) {
  const { data: order, error } = await db
    .from('orders')
    .select('id, status, branch_id, type')
    .eq('id', params.orderId)
    .maybeSingle();

  if (error) throw error;
  if (!order) throw notFound('Order not found');

  await assertBranchAccess(params.actorId, params.role, order.branch_id);

  const { error: rpcErr } = await db.rpc('staff_cancel_order', {
    p_order_id: params.orderId,
    p_staff_uid: params.actorId,
  });

  if (rpcErr) {
    const code = (rpcErr as { code?: string }).code;
    if (code === 'P0002') throw notFound('Order not found');
    if (code === 'P0001') throw badRequest('Order cannot be cancelled in its current state');
    if (code === '42501') {
      const err = new Error('Not authorised for this branch') as import('../middleware/errorHandler').AppError;
      err.statusCode = 403;
      throw err;
    }
    throw rpcErr;
  }

  await recordAudit({
    actorId: params.actorId,
    action: 'order.cancel',
    entity: 'orders',
    entityId: params.orderId,
    before: { status: order.status },
    after: { status: 'cancelled', stock_restored: order.type === 'preorder' },
  });

  return { id: params.orderId, status: 'cancelled' };
}
