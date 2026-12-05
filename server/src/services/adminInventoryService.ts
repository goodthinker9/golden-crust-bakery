import { supabase } from '../lib/supabase';
import {
  assertBranchAccess,
  assertManagerRole,
  badRequest,
  conflict,
  notFound,
} from './adminAccess';
import { recordAudit } from './auditService';
import { timeOfDayInZone, zonedDateTimeToUtcIso } from '../lib/timezone';
import type { Role } from '../types/database';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export interface PlanItemInput {
  product_id: string;
  qty_baked: number;
  ready_at?: string | null;
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Returns the bake grid for a branch/date: every sellable product, merged
 * with its inventory row (zeroes when nothing has been planned yet).
 */
export async function getBakePlan(branchId: string, date: string) {
  const [productsRes, inventoryRes] = await Promise.all([
    db
      .from('products')
      .select('id, name, slug, price, image_url, is_vegan, allergens, category_id, categories ( slug )')
      .eq('is_active', true)
      .order('name'),
    db
      .from('branch_inventory')
      .select('id, product_id, date, qty_baked, qty_left, ready_at, sold_out_at')
      .eq('branch_id', branchId)
      .eq('date', date),
  ]);

  if (productsRes.error) throw productsRes.error;
  if (inventoryRes.error) throw inventoryRes.error;

  const byProduct = new Map(
    ((inventoryRes.data ?? []) as Array<{ product_id: string }>).map((row) => [
      row.product_id,
      row,
    ])
  );

  const items = ((productsRes.data ?? []) as Array<Record<string, unknown>>)
    // Cakes are made to order and never part of daily stock.
    .filter((p) => (p.categories as { slug?: string } | null)?.slug !== 'cakes')
    .map((product) => {
      const row = byProduct.get(String(product.id)) as Record<string, unknown> | undefined;

      return {
        id: (row?.id as string | undefined) ?? null,
        branch_id: branchId,
        date,
        product_id: product.id,
        qty_baked: (row?.qty_baked as number | undefined) ?? 0,
        qty_left: (row?.qty_left as number | undefined) ?? 0,
        ready_at: (row?.ready_at as string | undefined) ?? null,
        sold_out_at: (row?.sold_out_at as string | undefined) ?? null,
        products: product,
      };
    });

  return { branch_id: branchId, date, items };
}

/** Branch that owns an inventory row (used for access checks before edits). */
export async function getInventoryBranch(inventoryId: string): Promise<string> {
  const { data, error } = await db
    .from('branch_inventory')
    .select('branch_id')
    .eq('id', inventoryId)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw notFound('Inventory row not found');
  return String(data.branch_id);
}

export async function saveBakePlan(params: {
  branchId: string;
  date: string;
  items: PlanItemInput[];
  actorId: string;
  role: Role;
}) {
  assertManagerRole(params.role);
  await assertBranchAccess(params.actorId, params.role, params.branchId);

  const productIds = params.items.map((i) => i.product_id);

  const { data: existing, error: existingErr } = await db
    .from('branch_inventory')
    .select('id, product_id, qty_baked, qty_left, ready_at, sold_out_at')
    .eq('branch_id', params.branchId)
    .eq('date', params.date)
    .in('product_id', productIds);

  if (existingErr) throw existingErr;

  const existingByProduct = new Map(
    ((existing ?? []) as Array<Record<string, unknown>>).map((row) => [
      String(row.product_id),
      row,
    ])
  );

  const written: unknown[] = [];

  for (const item of params.items) {
    if (!Number.isInteger(item.qty_baked) || item.qty_baked < 0) {
      throw badRequest('qty_baked must be a whole number of zero or more');
    }

    const previous = existingByProduct.get(item.product_id);

    if (previous) {
      const sold = Number(previous.qty_baked) - Number(previous.qty_left);
      const qtyLeft = Math.max(0, item.qty_baked - sold);

      const patch: Record<string, unknown> = {
        qty_baked: item.qty_baked,
        qty_left: qtyLeft,
      };
      if (item.ready_at !== undefined) patch.ready_at = item.ready_at;
      if (qtyLeft > 0) patch.sold_out_at = null;

      const { data, error } = await db
        .from('branch_inventory')
        .update(patch)
        .eq('id', previous.id)
        .select()
        .single();

      if (error) throw error;

      await recordAudit({
        actorId: params.actorId,
        action: 'inventory.plan',
        entity: 'branch_inventory',
        entityId: String(previous.id),
        before: previous,
        after: data,
      });

      written.push(data);
    } else {
      const { data, error } = await db
        .from('branch_inventory')
        .insert({
          branch_id: params.branchId,
          product_id: item.product_id,
          date: params.date,
          qty_baked: item.qty_baked,
          qty_left: item.qty_baked,
          ready_at: item.ready_at ?? null,
        })
        .select()
        .single();

      if (error) throw error;

      await recordAudit({
        actorId: params.actorId,
        action: 'inventory.plan',
        entity: 'branch_inventory',
        entityId: String((data as { id: string }).id),
        before: null,
        after: data,
      });

      written.push(data);
    }
  }

  return written;
}

/**
 * Staff and up: sell `qty` units.
 *
 * The check-and-decrement happens inside one atomic UPDATE in the
 * decrement_stock RPC, so concurrent taps can never oversell.
 */
export async function decrementStock(params: {
  inventoryId: string;
  qty: number;
  actorId: string;
}) {
  const { data: updated, error } = await db.rpc('decrement_stock', {
    p_inventory_id: params.inventoryId,
    p_qty: params.qty,
  });

  if (error) {
    const code = (error as { code?: string }).code;
    if (code === 'GC002') throw conflict('Not enough stock available');
    if (code === 'P0002') throw notFound('Inventory row not found');
    throw error;
  }

  await recordAudit({
    actorId: params.actorId,
    action: 'inventory.decrement',
    entity: 'branch_inventory',
    entityId: params.inventoryId,
    before: { qty_left: Number(updated.qty_left) + params.qty },
    after: { qty_left: updated.qty_left },
  });

  return updated;
}

/** Managers only: manual sold-out toggle. */
export async function setSoldOut(params: {
  inventoryId: string;
  soldOut: boolean;
  actorId: string;
  role: Role;
}) {
  assertManagerRole(params.role);

  const { data: row, error } = await db
    .from('branch_inventory')
    .select('id, branch_id, qty_left, sold_out_at')
    .eq('id', params.inventoryId)
    .maybeSingle();

  if (error) throw error;
  if (!row) throw notFound('Inventory row not found');

  await assertBranchAccess(params.actorId, params.role, row.branch_id);

  const { data: updated, error: updateErr } = await db
    .from('branch_inventory')
    .update({
      // Never zero qty_left: the sold-out marker alone takes the item off
      // sale, and reopening restores the remaining count exactly as it was.
      sold_out_at: params.soldOut ? new Date().toISOString() : null,
    })
    .eq('id', params.inventoryId)
    .select()
    .single();

  if (updateErr) throw updateErr;

  await recordAudit({
    actorId: params.actorId,
    action: params.soldOut ? 'inventory.sold_out' : 'inventory.reopen',
    entity: 'branch_inventory',
    entityId: params.inventoryId,
    before: { sold_out_at: row.sold_out_at, qty_left: row.qty_left },
    after: { sold_out_at: params.soldOut ? new Date().toISOString().slice(0, 10) : null },
  });

  return updated;
}

/** Managers only: copy the previous day's plan into `date`. */
export async function copyPreviousDay(params: {
  branchId: string;
  date: string;
  actorId: string;
  role: Role;
}) {
  assertManagerRole(params.role);
  await assertBranchAccess(params.actorId, params.role, params.branchId);

  const sourceDate = addDays(params.date, -1);

  const { data: source, error } = await db
    .from('branch_inventory')
    .select('product_id, qty_baked, ready_at, date')
    .eq('branch_id', params.branchId)
    .eq('date', sourceDate);

  if (error) throw error;

  const rows = (source ?? []) as Array<{
    product_id: string;
    qty_baked: number;
    ready_at: string | null;
  }>;

  if (rows.length === 0) {
    throw badRequest(`No plan found for ${sourceDate} to copy`);
  }

  let copied = 0;

  for (const row of rows) {
    // Preserve the bakery-local time of day, not the UTC clock, when moving
    // the plan onto the target date (DST-safe).
    let readyAt: string | null = null;
    if (row.ready_at) {
      const time = timeOfDayInZone(row.ready_at);
      readyAt = zonedDateTimeToUtcIso(params.date, time);
    }

    const { error: upsertErr } = await db.from('branch_inventory').upsert(
      {
        branch_id: params.branchId,
        product_id: row.product_id,
        date: params.date,
        qty_baked: row.qty_baked,
        qty_left: row.qty_baked,
        ready_at: readyAt,
      },
      { onConflict: 'branch_id,product_id,date' }
    );

    if (upsertErr) throw upsertErr;
    copied += 1;
  }

  await recordAudit({
    actorId: params.actorId,
    action: 'inventory.copy_day',
    entity: 'branch_inventory',
    entityId: `${params.branchId}:${params.date}`,
    before: { source_date: sourceDate, rows: rows.length },
    after: { date: params.date, rows: copied },
  });

  return { date: params.date, copied };
}

/** Managers only: create blank rows for every sellable product on a date. */
export async function planDay(params: {
  branchId: string;
  date: string;
  actorId: string;
  role: Role;
}) {
  assertManagerRole(params.role);
  await assertBranchAccess(params.actorId, params.role, params.branchId);

  const { data: products, error } = await db
    .from('products')
    .select('id, categories ( slug )')
    .eq('is_active', true);

  if (error) throw error;

  const sellable = ((products ?? []) as Array<{
    id: string;
    categories?: { slug?: string } | null;
  }>).filter((p) => p.categories?.slug !== 'cakes');

  const rows = sellable.map((p) => ({
    branch_id: params.branchId,
    product_id: p.id,
    date: params.date,
    qty_baked: 0,
    qty_left: 0,
  }));

  if (rows.length === 0) return { date: params.date, created: 0 };

  const { error: upsertErr } = await db
    .from('branch_inventory')
    .upsert(rows, { onConflict: 'branch_id,product_id,date', ignoreDuplicates: true });

  if (upsertErr) throw upsertErr;

  await recordAudit({
    actorId: params.actorId,
    action: 'inventory.plan_day',
    entity: 'branch_inventory',
    entityId: `${params.branchId}:${params.date}`,
    after: { date: params.date, products: rows.length },
  });

  return { date: params.date, created: rows.length };
}
