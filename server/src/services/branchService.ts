import { supabase } from '../lib/supabase';

export async function getAllBranches(activeOnly = true) {
  let query = supabase
    .from('branches')
    .select('*')
    .order('name', { ascending: true });

  if (activeOnly) query = query.eq('is_active', true);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getBranchBySlug(slug: string) {
  const { data, error } = await supabase
    .from('branches')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw error;
  return data;
}
