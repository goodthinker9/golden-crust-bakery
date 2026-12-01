import { supabase } from '../lib/supabase';

export interface ProductFilters {
  category?: string;  // category slug
  branch?: string;    // branch id — filters via branch_inventory
  vegan?: boolean;
}

export async function getProducts(filters: ProductFilters = {}) {
  let query = supabase
    .from('products')
    .select(`
      *,
      categories ( id, name, slug )
    `)
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (filters.vegan) query = query.eq('is_vegan', true);

  if (filters.category) {
    // Join through categories table
    query = query.eq('categories.slug', filters.category);
  }

  const { data, error } = await query;
  if (error) throw error;

  // If filtering by branch, fetch inventory and intersect
  if (filters.branch && data) {
    const { data: inventory } = await supabase
      .from('branch_inventory')
      .select('product_id')
      .eq('branch_id', filters.branch)
      .is('sold_out_at', null);

    const availableIds = new Set(
      ((inventory ?? []) as Array<{ product_id: string }>).map((r) => r.product_id)
    );
    return (data as Array<{ id: string }>).filter((p) => availableIds.has(p.id));
  }

  return data;
}

export async function getProductBySlug(slug: string) {
  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      categories ( id, name, slug ),
      cake_options ( sizes, flavours, lead_time_hours )
    `)
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (error) throw error;
  return data;
}
