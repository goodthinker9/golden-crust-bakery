import { supabase } from '../lib/supabase';
import { getTodayDateString } from './productService';

export async function getTodayBake(branchId: string) {
  const today = getTodayDateString(); // BAKERY_TZ-aware, not UTC

  const { data, error } = await supabase
    .from('branch_inventory')
    .select(`
      *,
      products (
        id, name, slug, price, image_url, allergens, tags, is_vegan
      )
    `)
    .eq('branch_id', branchId)
    .eq('date', today)
    .order('ready_at', { ascending: true });

  if (error) throw error;
  return data;
}

export async function decrementInventory(
  branchId: string,
  productId: string,
  qty: number
): Promise<void> {
  const today = getTodayDateString();

  const { data: row, error: fetchErr } = await supabase
    .from('branch_inventory')
    .select('id, qty_left')
    .eq('branch_id', branchId)
    .eq('product_id', productId)
    .eq('date', today)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!row) return; // no inventory row — not tracked today

  const newQty = Math.max(0, (row as unknown as { qty_left: number }).qty_left - qty);
  const soldOutAt = newQty === 0 ? new Date().toISOString() : null;

  const updateData: Record<string, unknown> = { qty_left: newQty };
  if (soldOutAt) updateData.sold_out_at = soldOutAt;

  // Cast away the strict Database type since branch_inventory is not in our stub
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: updateErr } = await (supabase.from('branch_inventory') as any)
    .update(updateData)
    .eq('id', (row as unknown as { id: string }).id);

  if (updateErr) throw updateErr;
}
