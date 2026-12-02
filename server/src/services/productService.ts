import { supabase } from '../lib/supabase';

export interface ProductFilters {
  category?: string;  // category slug
  branch?: string;    // branch id — joins branch_inventory!inner
  vegan?: boolean;
  q?: string;         // text search on name
  page?: number;
  pageSize?: number;
}

export async function getProducts(filters: ProductFilters = {}) {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 50;
  const from = (page - 1) * pageSize;

  // Build the select string — when branch filter is active we join inventory
  // using !inner so only products with an inventory row for that branch are returned,
  // which means the server-side count is correct before pagination.
  const selectCols = filters.branch
    ? `*, categories!inner ( id, name, slug ), branch_inventory!inner ( qty_left, sold_out_at )`
    : `*, categories!inner ( id, name, slug )`;

  let query = supabase
    .from('products')
    .select(selectCols, { count: 'exact' })
    .eq('is_active', true)
    .order('name', { ascending: true })
    .range(from, from + pageSize - 1);

  if (filters.vegan) query = query.eq('is_vegan', true);
  if (filters.q) query = query.ilike('name', `%${filters.q}%`);

  // Category filter via inner join — PostgREST filters on the joined table
  if (filters.category) {
    query = (query as typeof query).eq('categories.slug', filters.category);
  }

  // Branch filter: match inventory rows for today and exclude sold-out
  if (filters.branch) {
    const today = getTodayDateString();
    query = (query as typeof query)
      .eq('branch_inventory.branch_id', filters.branch)
      .eq('branch_inventory.date', today)
      .is('branch_inventory.sold_out_at', null);
  }

  const { data, error, count } = await query;
  if (error) throw error;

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
    .maybeSingle();

  if (error) throw error;
  return data; // null when not found — controller should 404
}

// Shared helper used by inventoryService and productService
export function getTodayDateString(): string {
  const tz = process.env.BAKERY_TZ ?? 'Europe/London';
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
}
