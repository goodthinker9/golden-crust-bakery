import { supabase } from '../lib/supabase';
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
  pickupTime: string; // ISO timestamp with timezone
  notes?: string;
  items: OrderItemInput[];
}

// ─────────────────────────────────────────────────────────────
// Env / timezone helpers
// ─────────────────────────────────────────────────────────────

function bakeryTz(): string {
  return process.env.BAKERY_TZ ?? 'Europe/London';
}

/** BAKERY_ORDER_CUTOFF env, default "20:00" — hour after which next-day ordering applies */
function orderCutoffHour(): number {
  const raw = process.env.BAKERY_ORDER_CUTOFF ?? '20:00';
  return parseInt(raw.split(':')[0], 10);
}

/**
 * Returns the YYYY-MM-DD inventory date for a given pickup timestamp.
 * We always reserve stock for the PICKUP DATE (in bakery TZ), not "today".
 */
export function inventoryDateForPickup(pickupIso: string): string {
  const tz = bakeryTz();
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(pickupIso));
}

/** Returns today's date string in BAKERY_TZ. */
export function todayInBakeryTz(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: bakeryTz() }).format(new Date());
}

// ─────────────────────────────────────────────────────────────
// Error factory
// ─────────────────────────────────────────────────────────────

function makeError(message: string, status = 400): AppError {
  const e = new Error(message) as AppError;
  e.statusCode = status;
  return e;
}

// ─────────────────────────────────────────────────────────────
// Validation helpers
// ─────────────────────────────────────────────────────────────

/** Validates pickup_time: must be in the future and within opening hours (bakery TZ). */
export function validatePickupTime(
  pickupIso: string,
  opensAt: string,  // "HH:MM"
  closesAt: string, // "HH:MM"
): void {
  const pickup = new Date(pickupIso);
  if (isNaN(pickup.getTime())) throw makeError('Invalid pickup_time');
  if (pickup <= new Date()) throw makeError('Pickup time must be in the future');

  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: bakeryTz(),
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

/**
 * Validates cake lead time: pickup must be at least lead_time_hours from now
 * for EVERY item in a cake order.
 */
async function validateCakeLeadTime(
  items: Array<OrderItemInput & { unit_price: number }>,
  pickupIso: string,
): Promise<void> {
  const productIds = items.map((i) => i.product_id);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: options, error } = await (supabase as any)
    .from('cake_options')
    .select('product_id, lead_time_hours')
    .in('product_id', productIds);

  if (error) throw error;

  const leadMap = new Map(
    ((options ?? []) as Array<{ product_id: string; lead_time_hours: number }>)
      .map((o) => [o.product_id, o.lead_time_hours])
  );

  const pickup = new Date(pickupIso);
  for (const item of items) {
    const leadHours = leadMap.get(item.product_id);
    if (!leadHours) continue; // no cake_options row — skip
    const minPickup = new Date(Date.now() + leadHours * 60 * 60 * 1000);
    if (pickup < minPickup) {
      throw makeError(
        `This cake requires ${leadHours} hours' notice. ` +
        `Earliest pickup: ${minPickup.toISOString()}`,
        422
      );
    }
  }
}

/**
 * Validates cake items: every item must have a cake_options row (is a cake),
 * and customisation fields (size, flavour, message) must match allowed values.
 * Also computes the size price_addition and returns it in unit_price.
 */
export async function validateCakeItemsAndResolvePrices(
  items: Array<OrderItemInput & { unit_price: number }>,
): Promise<Array<OrderItemInput & { unit_price: number }>> {
  const productIds = items.map((i) => i.product_id);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: options, error } = await (supabase as any)
    .from('cake_options')
    .select('product_id, sizes, flavours, lead_time_hours')
    .in('product_id', productIds);

  if (error) throw error;

  const optMap = new Map(
    ((options ?? []) as Array<{
      product_id: string;
      sizes: Array<{ label: string; price_addition: number }>;
      flavours: Array<{ label: string; available: boolean }>;
      lead_time_hours: number;
    }>).map((o) => [o.product_id, o])
  );

  return items.map((item) => {
    const opts = optMap.get(item.product_id);
    if (!opts) {
      throw makeError(
        `Product ${item.product_id} is not a cake — only cake products allowed in a cake order`,
        422
      );
    }

    const { size, flavour, message } = (item.customisation ?? {}) as {
      size?: string;
      flavour?: string;
      message?: string;
    };

    let sizeAddition = 0;

    if (size) {
      const sizeRow = opts.sizes.find((s) => s.label === size);
      if (!sizeRow) {
        throw makeError(
          `Invalid size "${size}". Valid: ${opts.sizes.map((s) => s.label).join(', ')}`
        );
      }
      sizeAddition = sizeRow.price_addition;
    }

    if (flavour) {
      const validFlavours = opts.flavours.filter((f) => f.available).map((f) => f.label);
      if (!validFlavours.includes(flavour)) {
        throw makeError(
          `Invalid flavour "${flavour}". Valid: ${validFlavours.join(', ')}`
        );
      }
    }

    if (message && message.length > 30) {
      throw makeError('Cake message must be 30 characters or fewer');
    }

    // unit_price = base price + size price_addition (server-computed)
    return { ...item, unit_price: item.unit_price + sizeAddition };
  });
}

/**
 * Loads DB prices (server-authoritative), validates quantities.
 * Returns items with unit_price set to the DB price.
 */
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
    if (price === undefined) {
      throw makeError(`Product ${item.product_id} not found or inactive`, 422);
    }
    if (item.quantity < 1 || item.quantity > 20) {
      throw makeError('Quantity must be between 1 and 20');
    }
    return { ...item, unit_price: price };
  });
}

/**
 * Checks inventory for the PICKUP DATE at the given branch.
 * Throws 409 if any item exceeds available stock.
 */
export async function validatePreorderInventory(
  branchId: string,
  inventoryDate: string, // YYYY-MM-DD in BAKERY_TZ
  items: Array<OrderItemInput & { unit_price: number }>,
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: inventory, error } = await (supabase as any)
    .from('branch_inventory')
    .select('product_id, qty_left')
    .eq('branch_id', branchId)
    .eq('date', inventoryDate)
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
        `Only ${available} available for product ${item.product_id} on ${inventoryDate}`,
        409
      );
    }
  }
}

// ─────────────────────────────────────────────────────────────
// Order CRUD
// ─────────────────────────────────────────────────────────────

export async function createOrder(input: CreateOrderInput) {
  const { userId, branchId, type, pickupTime, notes, items } = input;

  // 1. Resolve DB base prices (client-sent prices are ignored)
  let resolvedItems = await resolveItems(items);

  // 2. Load branch
  const { data: branch, error: branchErr } = await supabase
    .from('branches')
    .select('id, opens_at, closes_at, is_active')
    .eq('id', branchId)
    .maybeSingle();

  if (branchErr) throw branchErr;
  const b = branch as null | { id: string; opens_at: string; closes_at: string; is_active: boolean };
  if (!b || !b.is_active) throw makeError('Branch not found or inactive', 404);

  // 3. Validate pickup time against opening hours
  validatePickupTime(pickupTime, b.opens_at, b.closes_at);

  // 4. Cake-specific validation
  if (type === 'cake') {
    // Validate every item is a cake product, resolve size price additions
    resolvedItems = await validateCakeItemsAndResolvePrices(resolvedItems);
    // Enforce lead time for every item
    await validateCakeLeadTime(resolvedItems, pickupTime);
  }

  // 5. Preorder inventory check (uses PICKUP DATE, not today)
  if (type === 'preorder') {
    const inventoryDate = inventoryDateForPickup(pickupTime);
    await validatePreorderInventory(branchId, inventoryDate, resolvedItems);
  }

  // 6. Total computed server-side (base price + size additions already in unit_price)
  const total = resolvedItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);

  // 7. Atomic create + stock decrement via RPC
  const inventoryDate = type === 'preorder' ? inventoryDateForPickup(pickupTime) : todayInBakeryTz();

  const rpcItems = resolvedItems.map((i) => ({
    product_id:    i.product_id,
    quantity:      i.quantity,
    unit_price:    i.unit_price,
    customisation: i.customisation ?? null,
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: orderId, error: rpcErr } = await (supabase as any).rpc('create_order', {
    p_user_id:        userId,
    p_branch_id:      branchId,
    p_type:           type,
    p_pickup_time:    pickupTime,
    p_notes:          notes ?? null,
    p_total:          total,
    p_items:          rpcItems,
    p_inventory_date: inventoryDate,
  });

  if (rpcErr) {
    // Map Postgres custom SQLSTATE GC001 (oversell race) to 409
    const pgCode = (rpcErr as { code?: string }).code;
    if (pgCode === 'GC001') {
      throw makeError('One or more items sold out — please refresh and try again.', 409);
    }
    throw rpcErr;
  }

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
  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, status, pickup_time, type, user_id')
    .eq('id', orderId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  const o = order as null | { id: string; status: string; pickup_time: string | null; type: string };
  if (!o) throw makeError('Order not found', 404);
  if (o.status !== 'pending') throw makeError('Only pending orders can be cancelled', 409);

  if (o.pickup_time) {
    const pickup = new Date(o.pickup_time);
    if (pickup < new Date(Date.now() + 2 * 60 * 60 * 1000)) {
      throw makeError('Cannot cancel within 2 hours of pickup', 409);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: rpcErr } = await (supabase as any).rpc('cancel_order', {
    p_order_id: orderId,
    p_user_id:  userId,
  });
  if (rpcErr) {
    const pgCode = (rpcErr as { code?: string }).code;
    if (pgCode === 'P0001') throw makeError('Order cannot be cancelled in its current state', 409);
    throw rpcErr;
  }
}

// ─────────────────────────────────────────────────────────────
// Staff operations
// ─────────────────────────────────────────────────────────────

export const ORDER_STATUSES = ['pending', 'confirmed', 'ready', 'collected', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];

const VALID_TRANSITIONS: Record<string, OrderStatus[]> = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['ready',     'cancelled'],
  ready:     ['collected'],
  collected: [],
  cancelled: [],
};

export function isValidStatusTransition(from: string, to: string): boolean {
  return (VALID_TRANSITIONS[from] ?? []).includes(to as OrderStatus);
}

export async function getStaffOrders(params: {
  branchIds: string[] | null;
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

  if (params.branchIds !== null) query = query.in('branch_id', params.branchIds);
  if (params.branchFilter)       query = query.eq('branch_id', params.branchFilter);
  if (params.status)             query = query.eq('status', params.status);
  if (params.date) {
    query = query
      .gte('pickup_time', `${params.date}T00:00:00`)
      .lte('pickup_time', `${params.date}T23:59:59`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function advanceOrderStatus(
  orderId: string,
  newStatus: string,
  staffBranchIds: string[] | null,
): Promise<void> {
  // Fetch current status to validate transition and prevent lost-update races
  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, status, branch_id')
    .eq('id', orderId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  const o = order as null | { id: string; status: string; branch_id: string };
  if (!o) throw makeError('Order not found', 404);

  if (staffBranchIds !== null && !staffBranchIds.includes(o.branch_id)) {
    throw makeError('Not authorised for this branch', 403);
  }

  if (!isValidStatusTransition(o.status, newStatus)) {
    throw makeError(`Cannot transition from ${o.status} to ${newStatus}`, 409);
  }

  // Conditional update — only succeeds if status hasn't changed since we read it
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: updateErr, data: updated } = await (supabase as any)
    .from('orders')
    .update({ status: newStatus })
    .eq('id', orderId)
    .eq('status', o.status)   // optimistic concurrency
    .select('id');            // return the updated rows so we can count them

  if (updateErr) throw updateErr;

  // If 0 rows updated, the status changed between our read and write
  if (!updated || updated.length === 0) {
    throw makeError('Order status changed concurrently — please refresh and try again', 409);
  }
}

export async function staffCancelOrder(
  orderId: string,
  staffUserId: string,
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: rpcErr } = await (supabase as any).rpc('staff_cancel_order', {
    p_order_id:  orderId,
    p_staff_uid: staffUserId,
  });
  if (rpcErr) {
    const pgCode = (rpcErr as { code?: string }).code;
    if (pgCode === 'P0002') throw makeError('Order not found', 404);
    if (pgCode === 'P0001') throw makeError('Order cannot be cancelled in its current state', 409);
    if (pgCode === '42501') throw makeError('Not authorised for this branch', 403);
    throw rpcErr;
  }
}

export async function getStaffBranchIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('staff_assignments')
    .select('branch_id')
    .eq('user_id', userId);

  if (error) throw error;
  return ((data ?? []) as Array<{ branch_id: string }>).map((r) => r.branch_id);
}
