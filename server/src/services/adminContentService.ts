import { supabase } from '../lib/supabase';
import { notFound } from './adminAccess';
import { recordAudit } from './auditService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export function toCsv(headers: string[], rows: Array<Array<string | number | null>>): string {
  const escape = (value: string | number | null): string => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };

  return [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join(
    '\n'
  );
}

// ─────────────────────────────────────────────────────────────
// Reviews
// ─────────────────────────────────────────────────────────────

export async function listReviews(params: {
  status?: 'pending' | 'approved';
  page: number;
  pageSize: number;
}) {
  const from = (params.page - 1) * params.pageSize;

  let query = db
    .from('reviews')
    .select(
      `id, rating, body, is_approved, created_at, user_id, product_id, branch_id,
       profiles:user_id ( id, full_name ),
       products ( id, name ),
       branches ( id, name )`,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, from + params.pageSize - 1);

  if (params.status === 'pending') query = query.eq('is_approved', false);
  if (params.status === 'approved') query = query.eq('is_approved', true);

  const { data, error, count } = await query;
  if (error) throw error;

  return { data: data ?? [], total: count ?? 0, page: params.page, pageSize: params.pageSize };
}

export async function moderateReview(params: {
  reviewId: string;
  isApproved: boolean;
  actorId: string;
}) {
  const { data: before, error: fetchErr } = await db
    .from('reviews')
    .select('id, is_approved')
    .eq('id', params.reviewId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Review not found');

  const { data, error } = await db
    .from('reviews')
    .update({ is_approved: params.isApproved })
    .eq('id', params.reviewId)
    .select()
    .single();

  if (error) throw error;

  await recordAudit({
    actorId: params.actorId,
    action: params.isApproved ? 'review.approve' : 'review.reject',
    entity: 'reviews',
    entityId: params.reviewId,
    before: { is_approved: before.is_approved },
    after: { is_approved: params.isApproved },
  });

  return data;
}

// ─────────────────────────────────────────────────────────────
// Contact inbox
// ─────────────────────────────────────────────────────────────

export async function listMessages(params: {
  archived: boolean;
  page: number;
  pageSize: number;
}) {
  const from = (params.page - 1) * params.pageSize;

  let query = db
    .from('contact_messages')
    .select('id, name, email, subject, message, created_at, archived_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, from + params.pageSize - 1);

  query = params.archived
    ? query.not('archived_at', 'is', null)
    : query.is('archived_at', null);

  const { data, error, count } = await query;
  if (error) throw error;

  return { data: data ?? [], total: count ?? 0, page: params.page, pageSize: params.pageSize };
}

export async function archiveMessage(params: {
  messageId: string;
  archived: boolean;
  actorId: string;
}) {
  const { data: before, error: fetchErr } = await db
    .from('contact_messages')
    .select('id, archived_at')
    .eq('id', params.messageId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Message not found');

  const { data, error } = await db
    .from('contact_messages')
    .update({ archived_at: params.archived ? new Date().toISOString() : null })
    .eq('id', params.messageId)
    .select()
    .single();

  if (error) throw error;

  await recordAudit({
    actorId: params.actorId,
    action: params.archived ? 'message.archive' : 'message.restore',
    entity: 'contact_messages',
    entityId: params.messageId,
    after: { archived: params.archived },
  });

  return data;
}

// ─────────────────────────────────────────────────────────────
// Newsletter
// ─────────────────────────────────────────────────────────────

export async function listSubscribers(params: { page: number; pageSize: number; q?: string }) {
  const from = (params.page - 1) * params.pageSize;

  let query = db
    .from('newsletter_subscribers')
    .select('id, email, confirmed, subscribed_at', { count: 'exact' })
    .order('subscribed_at', { ascending: false })
    .range(from, from + params.pageSize - 1);

  if (params.q) query = query.ilike('email', `%${params.q}%`);

  const { data, error, count } = await query;
  if (error) throw error;

  return { data: data ?? [], total: count ?? 0, page: params.page, pageSize: params.pageSize };
}

export async function subscribersCsv(): Promise<string> {
  const { data, error } = await db
    .from('newsletter_subscribers')
    .select('email, confirmed, subscribed_at')
    .order('subscribed_at', { ascending: false });

  if (error) throw error;

  return toCsv(
    ['email', 'confirmed', 'subscribed_at'],
    ((data ?? []) as Array<{ email: string; confirmed: boolean; subscribed_at: string }>).map(
      (row) => [row.email, row.confirmed ? 'yes' : 'no', row.subscribed_at]
    )
  );
}

// ─────────────────────────────────────────────────────────────
// Journal
// ─────────────────────────────────────────────────────────────

export interface JournalInput {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  body?: string;
  cover_url?: string | null;
  tags?: string[];
  is_published?: boolean;
}

export async function listJournalPosts(params: {
  q?: string;
  status?: 'draft' | 'published';
  page: number;
  pageSize: number;
}) {
  const from = (params.page - 1) * params.pageSize;

  let query = db
    .from('journal_posts')
    .select(
      'id, title, slug, excerpt, body, cover_url, tags, is_published, published_at, created_at, updated_at',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, from + params.pageSize - 1);

  if (params.q) query = query.ilike('title', `%${params.q}%`);
  if (params.status === 'draft') query = query.eq('is_published', false);
  if (params.status === 'published') query = query.eq('is_published', true);

  const { data, error, count } = await query;
  if (error) throw error;

  return { data: data ?? [], total: count ?? 0, page: params.page, pageSize: params.pageSize };
}

export async function getJournalPost(id: string) {
  const { data, error } = await db
    .from('journal_posts')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw notFound('Post not found');
  return data;
}

export async function createJournalPost(input: JournalInput, actorId: string) {
  const slug =
    input.slug?.trim() || (input.title ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const { data, error } = await db
    .from('journal_posts')
    .insert({
      author_id: actorId,
      title: input.title,
      slug,
      excerpt: input.excerpt ?? null,
      body: input.body ?? '',
      cover_url: input.cover_url ?? null,
      tags: input.tags ?? [],
      is_published: input.is_published ?? false,
      published_at: input.is_published ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (error) throw error;

  await recordAudit({
    actorId,
    action: 'journal.create',
    entity: 'journal_posts',
    entityId: String(data.id),
    after: data,
  });

  return data;
}

export async function updateJournalPost(
  id: string,
  input: JournalInput,
  actorId: string
) {
  const { data: before, error: fetchErr } = await db
    .from('journal_posts')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Post not found');

  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.slug !== undefined) patch.slug = input.slug;
  if (input.excerpt !== undefined) patch.excerpt = input.excerpt;
  if (input.body !== undefined) patch.body = input.body;
  if (input.cover_url !== undefined) patch.cover_url = input.cover_url;
  if (input.tags !== undefined) patch.tags = input.tags;

  if (input.is_published !== undefined) {
    patch.is_published = input.is_published;
    // Publish stamps the date the first time; unpublishing keeps history.
    if (input.is_published && !before.published_at) {
      patch.published_at = new Date().toISOString();
    }
  }

  const { data, error } = await db
    .from('journal_posts')
    .update(patch)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  await recordAudit({
    actorId,
    action: input.is_published === undefined ? 'journal.update' : 'journal.publish',
    entity: 'journal_posts',
    entityId: id,
    before: { is_published: before.is_published, title: before.title },
    after: { is_published: data.is_published, title: data.title },
  });

  return data;
}

export async function deleteJournalPost(id: string, actorId: string) {
  const { data: before, error: fetchErr } = await db
    .from('journal_posts')
    .select('id, title, slug')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Post not found');

  const { error } = await db.from('journal_posts').delete().eq('id', id);
  if (error) throw error;

  await recordAudit({
    actorId,
    action: 'journal.delete',
    entity: 'journal_posts',
    entityId: id,
    before,
  });

  return { id };
}
