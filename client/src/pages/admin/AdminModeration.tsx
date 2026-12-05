import { useState } from 'react';
import { clsx } from 'clsx';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  useAdminJournal,
  useAdminReviews,
  useArchiveMessage,
  useContactMessages,
  useDeleteJournal,
  useModerateReview,
  useSaveJournal,
  useSubscribers,
} from '@/hooks/useAdmin';
import {
  AdminEmpty,
  Badge,
  ConfirmDialog,
  Field,
  PageHeader,
  Pagination,
  TableSkeleton,
  TableShell,
  Td,
  Th,
  inputClass,
  selectClass,
  textareaClass,
} from '@/components/admin/AdminKit';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { downloadCsv } from '@/lib/adminApi';
import { formatDateTime } from '@/lib/adminFormat';
import type { JournalPost } from '@/types/api';

type Tab = 'reviews' | 'messages' | 'newsletter' | 'journal';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'reviews', label: 'Reviews' },
  { id: 'messages', label: 'Inbox' },
  { id: 'newsletter', label: 'Newsletter' },
  { id: 'journal', label: 'Journal' },
];

// ── Reviews ──────────────────────────────────────────────────
function ReviewsTab() {
  const { toast } = useToast();
  const [status, setStatus] = useState<'pending' | 'approved' | ''>('pending');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useAdminReviews({
    status: status || undefined,
    page,
    pageSize: 20,
  });
  const moderate = useModerateReview();

  const reviews = data?.data ?? [];

  async function handle(id: string, approved: boolean) {
    try {
      await moderate.mutateAsync({ id, approved });
      toast(approved ? 'Review approved' : 'Review rejected', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update the review', 'error');
    }
  }

  return (
    <>
      <div className="mb-4 flex gap-2">
        <select
          aria-label="Filter reviews"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as typeof status);
            setPage(1);
          }}
          className={clsx(selectClass, 'w-auto')}
        >
          <option value="pending">Awaiting moderation</option>
          <option value="approved">Approved</option>
          <option value="">All reviews</option>
        </select>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : reviews.length === 0 ? (
        <AdminEmpty title="Nothing to moderate" description="New reviews will appear here." />
      ) : (
        <>
          <TableShell>
            <thead>
              <tr>
                <Th>Customer</Th>
                <Th>Rating</Th>
                <Th>Review</Th>
                <Th>Target</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <tr key={review.id} className="hover:bg-cream-50 dark:hover:bg-brown-800/50">
                  <Td>
                    <span className="font-medium">{review.profiles?.full_name ?? 'Guest'}</span>
                    <span className="block text-2xs text-text-muted">
                      {formatDateTime(review.created_at)}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-amber-600">
                    {'★'.repeat(review.rating)}
                    <span className="text-cream-200 dark:text-brown-700">
                      {'★'.repeat(5 - review.rating)}
                    </span>
                  </Td>
                  <Td className="max-w-md text-text-secondary">{review.body ?? '—'}</Td>
                  <Td className="text-2xs text-text-muted">
                    {review.products?.name ?? review.branches?.name ?? 'General'}
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      {review.is_approved ? (
                        <Badge tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                          approved
                        </Badge>
                      ) : (
                        <Badge tone="bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">
                          pending
                        </Badge>
                      )}
                      {!review.is_approved && (
                        <button
                          type="button"
                          onClick={() => handle(review.id, true)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-2xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Approve
                        </button>
                      )}
                      {review.is_approved && (
                        <button
                          type="button"
                          onClick={() => handle(review.id, false)}
                          className="rounded-lg border border-red-300 px-2.5 py-1.5 text-2xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-500/40 dark:text-red-300"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
          <Pagination
            page={data?.page ?? 1}
            pageSize={data?.pageSize ?? 20}
            total={data?.total ?? 0}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}

// ── Inbox ────────────────────────────────────────────────────
function MessagesTab() {
  const { toast } = useToast();
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useContactMessages({
    archived: archived ? 'true' : 'false',
    page,
    pageSize: 20,
  });
  const archive = useArchiveMessage();

  async function handle(id: string) {
    try {
      await archive.mutateAsync({ id, archived: !archived });
      toast(archived ? 'Message restored' : 'Message archived', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update the message', 'error');
    }
  }

  const messages = data?.data ?? [];

  return (
    <>
      <div className="mb-4 flex gap-2">
        {[
          { id: false, label: 'Inbox' },
          { id: true, label: 'Archived' },
        ].map((option) => (
          <button
            key={String(option.id)}
            type="button"
            onClick={() => {
              setArchived(option.id);
              setPage(1);
            }}
            className={clsx(
              'rounded-full px-3 py-1.5 text-xs font-semibold',
              archived === option.id
                ? 'bg-brown-900 text-cream-50 dark:bg-gold-500 dark:text-brown-900'
                : 'border border-border text-text-secondary'
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} cols={2} />
      ) : messages.length === 0 ? (
        <AdminEmpty
          title={archived ? 'Archive is empty' : 'No messages'}
          description="Contact form submissions land here."
        />
      ) : (
        <>
          <ul className="space-y-2">
            {messages.map((message) => (
              <li key={message.id} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {message.subject}
                      <span className="ml-2 text-2xs font-normal text-text-muted">
                        from {message.name} · {message.email}
                      </span>
                    </p>
                    <p className="text-2xs text-text-muted">
                      {formatDateTime(message.created_at)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <a
                      href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject)}`}
                      className="rounded-lg border border-border px-2.5 py-1.5 text-2xs font-semibold hover:border-accent"
                    >
                      Reply
                    </a>
                    <button
                      type="button"
                      onClick={() => handle(message.id)}
                      disabled={archive.isPending}
                      className="rounded-lg border border-border px-2.5 py-1.5 text-2xs font-semibold hover:border-accent disabled:opacity-50"
                    >
                      {archived ? 'Restore' : 'Archive'}
                    </button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-text-secondary">
                  {message.message}
                </p>
              </li>
            ))}
          </ul>
          <Pagination
            page={data?.page ?? 1}
            pageSize={data?.pageSize ?? 20}
            total={data?.total ?? 0}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}

// ── Newsletter ───────────────────────────────────────────────
function NewsletterTab() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useSubscribers({ page, pageSize: 20 });
  const subscribers = data?.data ?? [];

  async function exportCsv() {
    try {
      await downloadCsv('/api/admin/newsletter.csv', 'newsletter-subscribers.csv');
      toast('CSV downloaded', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Export failed', 'error');
    }
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={exportCsv}
          className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-accent"
        >
          Export CSV
        </button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} cols={3} />
      ) : subscribers.length === 0 ? (
        <AdminEmpty title="No subscribers yet" description="Sign-ups from the footer appear here." />
      ) : (
        <>
          <TableShell>
            <thead>
              <tr>
                <Th>Email</Th>
                <Th>Confirmed</Th>
                <Th>Subscribed</Th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((subscriber) => (
                <tr key={subscriber.id}>
                  <Td className="font-mono text-xs">{subscriber.email}</Td>
                  <Td>
                    {subscriber.confirmed ? (
                      <Badge tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                        yes
                      </Badge>
                    ) : (
                      <Badge>pending</Badge>
                    )}
                  </Td>
                  <Td className="text-text-muted">{formatDateTime(subscriber.subscribed_at)}</Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
          <Pagination
            page={data?.page ?? 1}
            pageSize={data?.pageSize ?? 20}
            total={data?.total ?? 0}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}

// ── Journal ──────────────────────────────────────────────────
interface JournalForm {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover_url: string;
  tags: string;
  is_published: boolean;
}

const emptyJournal: JournalForm = {
  title: '',
  slug: '',
  excerpt: '',
  body: '',
  cover_url: '',
  tags: '',
  is_published: false,
};

function JournalTab() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<JournalPost | null>(null);
  const [form, setForm] = useState<JournalForm>(emptyJournal);
  const [preview, setPreview] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<JournalPost | null>(null);

  const { data, isLoading } = useAdminJournal({ page, pageSize: 20 });
  const save = useSaveJournal();
  const remove = useDeleteJournal();

  const posts = data?.data ?? [];

  function openCreate() {
    setEditing(null);
    setForm(emptyJournal);
    setPreview(false);
    setOpen(true);
  }

  function openEdit(post: JournalPost) {
    setEditing(post);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt ?? '',
      body: post.body,
      cover_url: post.cover_url ?? '',
      tags: post.tags.join(', '),
      is_published: post.is_published,
    });
    setPreview(false);
    setOpen(true);
  }

  async function submit(publish?: boolean) {
    try {
      await save.mutateAsync({
        id: editing?.id,
        payload: {
          title: form.title.trim(),
          slug: form.slug.trim() || undefined,
          excerpt: form.excerpt.trim() || null,
          body: form.body,
          cover_url: form.cover_url.trim() || null,
          tags: form.tags
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean),
          is_published: publish ?? form.is_published,
        },
      });
      toast(editing ? 'Post saved' : 'Post created', 'success');
      setOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save the post', 'error');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await remove.mutateAsync(deleteTarget.id);
      toast('Post deleted', 'success');
      setDeleteTarget(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete the post', 'error');
    }
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-semibold text-cream-50 hover:bg-brown-700 dark:bg-gold-500 dark:text-brown-900"
        >
          New post
        </button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : posts.length === 0 ? (
        <AdminEmpty title="No journal posts" description="Write the first one." />
      ) : (
        <>
          <TableShell>
            <thead>
              <tr>
                <Th>Title</Th>
                <Th>Status</Th>
                <Th>Published</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id} className="hover:bg-cream-50 dark:hover:bg-brown-800/50">
                  <Td>
                    <span className="font-medium">{post.title}</span>
                    <span className="block font-mono text-2xs text-text-muted">{post.slug}</span>
                  </Td>
                  <Td>
                    {post.is_published ? (
                      <Badge tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                        published
                      </Badge>
                    ) : (
                      <Badge>draft</Badge>
                    )}
                  </Td>
                  <Td className="text-text-muted">{formatDateTime(post.published_at)}</Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(post)}
                        className="rounded-lg border border-border px-2.5 py-1.5 text-2xs font-semibold hover:border-accent"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        className="rounded-lg border border-red-300 px-2.5 py-1.5 text-2xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-500/40 dark:text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
          <Pagination
            page={data?.page ?? 1}
            pageSize={data?.pageSize ?? 20}
            total={data?.total ?? 0}
            onChange={setPage}
          />
        </>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit post' : 'New journal post'}
        size="lg"
      >
        <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title">
              <input
                className={inputClass}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
              />
            </Field>
            <Field label="Slug" hint="Leave blank to derive it from the title.">
              <input
                className={inputClass}
                value={form.slug}
                onChange={(event) => setForm({ ...form, slug: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Excerpt">
            <input
              className={inputClass}
              value={form.excerpt}
              onChange={(event) => setForm({ ...form, excerpt: event.target.value })}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cover image URL">
              <input
                className={inputClass}
                value={form.cover_url}
                onChange={(event) => setForm({ ...form, cover_url: event.target.value })}
              />
            </Field>
            <Field label="Tags" hint="Comma separated.">
              <input
                className={inputClass}
                value={form.tags}
                onChange={(event) => setForm({ ...form, tags: event.target.value })}
              />
            </Field>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Body (Markdown)
              </span>
              <button
                type="button"
                onClick={() => setPreview(!preview)}
                className="text-xs font-medium text-accent hover:underline"
              >
                {preview ? 'Write' : 'Preview'}
              </button>
            </div>
            {preview ? (
              <div className="max-w-none space-y-3 rounded-lg border border-border bg-background p-4 text-sm text-text-secondary [&_h1]:text-xl [&_h2]:text-lg [&_h3]:text-base [&_li]:ml-4 [&_li]:list-disc [&_strong]:text-text-primary">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{form.body}</ReactMarkdown>
              </div>
            ) : (
              <textarea
                rows={12}
                className={clsx(textareaClass, 'font-mono text-xs')}
                value={form.body}
                onChange={(event) => setForm({ ...form, body: event.target.value })}
              />
            )}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(event) => setForm({ ...form, is_published: event.target.checked })}
              className="h-4 w-4 accent-[var(--color-accent)]"
            />
            Published
          </label>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => submit(false)}
            disabled={save.isPending}
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            Save draft
          </button>
          <button
            type="button"
            onClick={() => submit(true)}
            disabled={save.isPending}
            className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-semibold text-cream-50 disabled:opacity-50 dark:bg-gold-500 dark:text-brown-900"
          >
            Publish
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete “${deleteTarget?.title ?? 'post'}”?`}
        description="The post is removed from the journal permanently."
        confirmLabel="Delete post"
        destructive
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────
export default function AdminModeration() {
  const [tab, setTab] = useState<Tab>('reviews');

  return (
    <>
      <SEO title="Moderation — Admin" noIndex />
      <PageHeader
        eyebrow="Community"
        title="Moderation"
        description="Reviews, the contact inbox, newsletter subscribers and the journal."
      />

      <div
        className="mb-5 flex gap-1 overflow-x-auto border-b border-border"
        role="tablist"
        aria-label="Moderation sections"
      >
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={clsx(
              'whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
              tab === item.id
                ? 'border-gold-500 text-text-primary'
                : 'border-transparent text-text-muted hover:text-text-secondary'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'reviews' && <ReviewsTab />}
      {tab === 'messages' && <MessagesTab />}
      {tab === 'newsletter' && <NewsletterTab />}
      {tab === 'journal' && <JournalTab />}
    </>
  );
}
