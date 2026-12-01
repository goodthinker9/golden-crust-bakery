import { supabase } from '../lib/supabase';

export async function getTodayBake(branchId: string) {
  const today = new Date().toISOString().split('T')[0];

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
