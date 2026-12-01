import { supabase } from '../lib/supabase';

export async function getJournalPosts() {
  const { data, error } = await supabase
    .from('journal_posts')
    .select('id, title, slug, excerpt, cover_url, tags, published_at, body')
    .eq('is_published', true)
    .order('published_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function getJournalPostBySlug(slug: string) {
  const { data, error } = await supabase
    .from('journal_posts')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .single();

  if (error) throw error;
  return data;
}
