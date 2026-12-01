import { supabase } from '../lib/supabase';

export interface ProductFilters {
  category?: string;  // category slug
  branch?: string;    // branch id — filters via branch_inventory
  vegan?: boolean;
  q?: string;         // full-text search on name/description
  page?: number;
  pageSize?: number;
}

export async function getProducts(filters: ProductFilters = {}) {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 50;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from('products')
    .select(`
      *,
      categories ( id, name, slug )
    `, { count: 'exact' })
    .eq('is_active', true)
    .order('name', { ascending: true })
    .range(from, from + pageSize - 1);

  if (filters.vegan) query = query.eq('is_vegan', true);
  if (filters.category) query = query.eq('categories.slug', filters.category);
  if (filters.q) query = query.ilike('name', `%${filters.q}%`);

  const { data, error, count } = await query;
  if (error) throw error;

  // Branch availability filter
  if (filters.branch && data) {
    const { data: inventory } = await supabase
      .from('branch_inventory')
      .select('product_id')
      .eq('branch_id', filters.branch)
      .is('sold_out_at', null);

    const availableIds = new Set(
      ((inventory ?? []) as Array<{ product_id: string }>).map((r) => r.product_id)
    );
    const filtered = (data as Array<{ id: string }>).filter((p) => availableIds.has(p.id));
    return { data: filtered, total: filtered.length };
  }

  return { data: data ?? [], total: count ?? 0 };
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
