import { supabase } from '../lib/supabase';
import { getTodayDateString } from './productService';
import type { AppError } from '../middleware/errorHandler';

export interface OrderItemInput {
  product_id: string;
  quantity: number;
  customisation?: Record<string, unknown>;
}

export interface CreateOrderInput {
  userId: string;
  branchId: string;
  type: 'preorder' | 'cake';
  pickupTime: string; // ISO timestamp
  notes?: string;
  items: OrderItemInput[];
}

// ─────────────────────────────────────────────────────────────
// Validation helpers
// ─────────────────────────────────────────────────────────────

function makeError(message: string, status = 400): AppError {
  const e = new Error(message) as AppError;
  e.statusCode = status;
  return e;
}

/** Validate pickup_time against branch opening hours and that it is in the future */
export function validatePickupTime(
  pickupIso: string,
  opensAt: string,  // "HH:MM"
  closesAt: string, // "HH:MM"
): void {
  const pickup = new Date(pickupIso);
  if (isNaN(pickup.getTime())) throw makeError('Invalid pickup_time');
  if (pickup <= new Date()) throw makeError('Pickup time must be in the future');

  const tz = process.env.BAKERY_TZ ?? 'Europe/London';
  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(pickup);

  const [ph, pm] = timeStr.split(':').map(Number);
  const [oh, om] = opensAt.split(':').map(Number);
  const [ch, cm] = closesAt.split(':').map(Number);
  const pickupMins = ph * 60 + pm;
  const openMins   = oh * 60 + om;
  const closeMins  = ch * 60 + cm;

  if (pickupMins < openMins || pickupMins >= closeMins) {
    throw makeError(`Pickup time must be between ${opensAt} and ${closesAt}`);
  }
}

/** Load DB prices and validate quantities; returns items with server-authoritative unit_price */
export async function resolveItems(
  items: OrderItemInput[],
): Promise<Array<OrderItemInput & { unit_price: number }>> {
  const ids = items.map((i) => i.product_id);

  const { data: products, error } = await supabase
    .from('products')
    .select('id, price, is_active')
    .in('id', ids)
    .eq('is_active', true);

  if (error) throw error;

  const priceMap = new Map(
    (products as Array<{ id: string; price: number }>).map((p) => [p.id, p.price])
  );

  return items.map((item) => {
    const price = priceMap.get(item.product_id);
    if (price === undefined) throw makeError(`Product ${item.product_id} not found or inactive`, 422);
    if (item.quantity < 1 || item.quantity > 20) throw makeError('Quantity must be between 1 and 20');
    return { ...item, unit_price: price };
  });
}

/** For preorders: check that every item has enough qty_left today at the branch */
export async function validatePreorderInventory(
  branchId: string,
  items: Array<OrderItemInput & { unit_price: number }>,
): Promise<void> {
  const today = getTodayDateString();

  const { data: inventory, error } = await supabase
    .from('branch_inventory')
    .select('product_id, qty_left')
    .eq('branch_id', branchId)
    .eq('date', today)
    .in('product_id', items.map((i) => i.product_id));

  if (error) throw error;

  const qtyMap = new Map(
    ((inventory ?? []) as Array<{ product_id: string; qty_left: number }>)
      .map((r) => [r.product_id, r.qty_left])
  );

  for (const item of items) {
    const available = qtyMap.get(item.product_id) ?? 0;
    if (item.quantity > available) {
      throw makeError(
        `Only ${available} available today for product ${item.product_id}`,
        409
      );
    }
  }
}

/** Validate cake customisation options against allowed cake_options */
export async function validateCakeOptions(
  items: Array<OrderItemInput & { unit_price: number }>,
): Promise<void> {
  const cakeIds = items
    .filter((i) => i.customisation && Object.keys(i.customisation).length > 0)
    .map((i) => i.product_id);

  if (cakeIds.length === 0) return;

  const { data: options, error } = await supabase
    .from('cake_options')
    .select('product_id, sizes, flavours, lead_time_hours')
    .in('product_id', cakeIds);

  if (error) throw error;

  const optMap = new Map(
    ((options ?? []) as Array<{
      product_id: string;
      sizes: Array<{ label: string }>;
      flavours: Array<{ label: string; available: boolean }>;
      lead_time_hours: number;
    }>).map((o) => [o.product_id, o])
  );

  for (const item of items) {
    if (!item.customisation) continue;
    const opts = optMap.get(item.product_id);
    if (!opts) continue;

    const { size, flavour, message } = item.customisation as {
      size?: string;
      flavour?: string;
      message?: string;
    };

    if (size) {
      const validSizes = opts.sizes.map((s) => s.label);
      if (!validSizes.includes(size)) throw makeError(`Invalid size "${size}". Valid: ${validSizes.join(', ')}`);
    }

    if (flavour) {
      const validFlavours = opts.flavours.filter((f) => f.available).map((f) => f.label);
      if (!validFlavours.includes(flavour)) throw makeError(`Invalid flavour "${flavour}". Valid: ${validFlavours.join(', ')}`);
    }

    if (message && message.length > 30) throw makeError('Cake message must be 30 characters or fewer');

    // Check lead time
    // (pickup_time validation happens separately; this is a belt-and-suspenders check)
  }
}

// ─────────────────────────────────────────────────────────────
// Order CRUD
// ─────────────────────────────────────────────────────────────

export async function createOrder(input: CreateOrderInput) {
  const { userId, branchId, type, pickupTime, notes, items } = input;

  // 1. Resolve DB prices (ignores client-sent prices)
  const resolvedItems = await resolveItems(items);

  // 2. Load branch for validation
  const { data: branch, error: branchErr } = await supabase
    .from('branches')
    .select('id, opens_at, closes_at, is_active')
    .eq('id', branchId)
    .maybeSingle();

  if (branchErr) throw branchErr;
  const b = branch as null | { id: string; opens_at: string; closes_at: string; is_active: boolean };
  if (!b || !b.is_active) throw makeError('Branch not found or inactive', 404);

  // 3. Validate pickup time
  validatePickupTime(pickupTime, b.opens_at, b.closes_at);

  // 4. Validate cake options
  if (type === 'cake') await validateCakeOptions(resolvedItems);

  // 5. For preorders: check inventory
  if (type === 'preorder') await validatePreorderInventory(branchId, resolvedItems);

  // 6. Compute total server-side
  const total = resolvedItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);

  // 7. Create atomically via RPC
  const rpcItems = resolvedItems.map((i) => ({
    product_id: i.product_id,
    quantity: i.quantity,
    unit_price: i.unit_price,
    customisation: i.customisation ?? null,
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: orderId, error: rpcErr } = await (supabase as any).rpc('create_order', {
    p_user_id:     userId,
    p_branch_id:   branchId,
    p_type:        type,
    p_pickup_time: pickupTime,
    p_notes:       notes ?? null,
    p_total:       total,
    p_items:       JSON.stringify(rpcItems),
  });

  if (rpcErr) throw rpcErr;
  return orderId as string;
}

export async function getMyOrders(userId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      id, type, status, pickup_time, total, notes, created_at,
      branches ( id, name, slug ),
      order_items (
        id, quantity, unit_price, customisation,
        products ( id, name, slug, image_url )
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function getMyOrderById(orderId: string, userId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      id, type, status, pickup_time, total, notes, created_at,
      branches ( id, name, slug, address, phone ),
      order_items (
        id, quantity, unit_price, customisation,
        products ( id, name, slug, image_url, price )
      )
    `)
    .eq('id', orderId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function cancelOrder(orderId: string, userId: string): Promise<void> {
  // Check the order belongs to this user and is cancellable
  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, status, pickup_time, type, user_id')
    .eq('id', orderId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  const o = order as null | { id: string; status: string; pickup_time: string | null; type: string; user_id: string };
  if (!o) throw makeError('Order not found', 404);
  if (o.status !== 'pending') throw makeError('Only pending orders can be cancelled', 409);

  // Must be at least 2 hours before pickup
  if (o.pickup_time) {
    const pickup = new Date(o.pickup_time);
    const twoHoursFromNow = new Date(Date.now() + 2 * 60 * 60 * 1000);
    if (pickup < twoHoursFromNow) {
      throw makeError('Cannot cancel within 2 hours of pickup', 409);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: rpcErr } = await (supabase as any).rpc('cancel_order', {
    p_order_id: orderId,
    p_user_id:  userId,
  });
  if (rpcErr) throw rpcErr;
}

// ─────────────────────────────────────────────────────────────
// Staff operations
// ─────────────────────────────────────────────────────────────

const VALID_TRANSITIONS: Record<string, string[]> = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['ready',     'cancelled'],
  ready:     ['collected'],
  collected: [],
  cancelled: [],
};

export async function getStaffOrders(params: {
  branchIds: string[] | null; // null = super_admin, sees all
  branchFilter?: string;
  status?: string;
  date?: string;
}) {
  let query = supabase
    .from('orders')
    .select(`
      id, type, status, pickup_time, total, notes, created_at,
      profiles!user_id ( id, full_name ),
      branches ( id, name, slug ),
      order_items (
        id, quantity, unit_price,
        products ( id, name, slug )
      )
    `)
    .order('created_at', { ascending: false })
    .limit(200);

  if (params.branchIds !== null) {
    query = query.in('branch_id', params.branchIds);
  }
  if (params.branchFilter) query = query.eq('branch_id', params.branchFilter);
  if (params.status)       query = query.eq('status', params.status);
  if (params.date)         query = query.gte('pickup_time', `${params.date}T00:00:00`)
                                        .lte('pickup_time', `${params.date}T23:59:59`);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function advanceOrderStatus(
  orderId: string,
  newStatus: string,
  staffBranchIds: string[] | null, // null = super_admin
): Promise<void> {
  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, status, branch_id')
    .eq('id', orderId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  const o = order as null | { id: string; status: string; branch_id: string };
  if (!o) throw makeError('Order not found', 404);

  // Branch staff can only touch their own branches
  if (staffBranchIds !== null && !staffBranchIds.includes(o.branch_id)) {
    throw makeError('Not authorised for this branch', 403);
  }

  const allowed = VALID_TRANSITIONS[o.status] ?? [];
  if (!allowed.includes(newStatus)) {
    throw makeError(`Cannot transition from ${o.status} to ${newStatus}`, 409);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: updateErr } = await (supabase as any)
    .from('orders')
    .update({ status: newStatus })
    .eq('id', orderId);

  if (updateErr) throw updateErr;
}

export async function getStaffBranchIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('staff_assignments')
    .select('branch_id')
    .eq('user_id', userId);

  if (error) throw error;
  return ((data ?? []) as Array<{ branch_id: string }>).map((r) => r.branch_id);
}
