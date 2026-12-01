import { supabase } from '../lib/supabase';

export async function getApprovedReviews(limit = 8) {
  const { data, error } = await supabase
    .from('reviews')
    .select('*, profiles ( full_name )')
    .eq('is_approved', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data;
}
