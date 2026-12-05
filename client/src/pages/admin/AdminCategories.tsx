import { useState } from 'react';
import {
  useAdminCategories,
  useDeleteCategory,
  useSaveCategory,
} from '@/hooks/useAdmin';
import {
  AdminEmpty,
  ConfirmDialog,
  Field,
  PageHeader,
  TableSkeleton,
  TableShell,
  Td,
  Th,
  inputClass,
  textareaClass,
} from '@/components/admin/AdminKit';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import type { Category } from '@/types/api';

interface Form {
  name: string;
  slug: string;
  description: string;
  display_order: string;
}

const empty: Form = { name: '', slug: '', description: '', display_order: '0' };

export default function AdminCategories() {
  const { toast } = useToast();
  const { data: categories = [], isLoading } = useAdminCategories();
  const save = useSaveCategory();
  const remove = useDeleteCategory();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  function openCreate() {
    setEditing(null);
    setForm({
      ...empty,
      display_order: String((categories as Category[]).length + 1),
    });
    setOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
      display_order: String(category.display_order),
    });
    setOpen(true);
  }

  async function submit() {
    try {
      await save.mutateAsync({
        id: editing?.id,
        payload: {
          name: form.name.trim(),
          slug: form.slug.trim() || undefined,
          description: form.description.trim() || null,
          display_order: Number(form.display_order) || 0,
        },
      });
      toast(editing ? 'Category updated' : 'Category created', 'success');
      setOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save the category', 'error');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await remove.mutateAsync(deleteTarget.id);
      toast('Category deleted', 'success');
      setDeleteTarget(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete the category', 'error');
    }
  }

  return (
    <>
      <SEO title="Categories — Admin" noIndex />
      <PageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Group the menu. Display order controls how categories appear on the site."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-semibold text-cream-50 hover:bg-brown-700 dark:bg-gold-500 dark:text-brown-900"
          >
            New category
          </button>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={6} cols={4} />
      ) : (categories as Category[]).length === 0 ? (
        <AdminEmpty
          title="No categories yet"
          description="Create one to start organising the menu."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="text-sm font-medium text-accent hover:underline"
            >
              Create the first category
            </button>
          }
        />
      ) : (
        <TableShell>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Name</Th>
              <Th>Slug</Th>
              <Th>Description</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {(categories as Category[]).map((category) => (
              <tr key={category.id} className="hover:bg-cream-50 dark:hover:bg-brown-800/50">
                <Td className="tabular-nums text-text-muted">{category.display_order}</Td>
                <Td className="font-medium">{category.name}</Td>
                <Td className="font-mono text-2xs text-text-muted">{category.slug}</Td>
                <Td className="max-w-sm truncate text-text-muted">
                  {category.description ?? '—'}
                </Td>
                <Td>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(category)}
                      className="rounded-lg border border-border px-2.5 py-1.5 text-2xs font-semibold hover:border-accent"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(category)}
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
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'New category'}
      >
        <div className="space-y-4">
          <Field label="Name">
            <input
              className={inputClass}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </Field>
          <Field label="Slug" hint="Used in URLs — leave blank to derive it.">
            <input
              className={inputClass}
              value={form.slug}
              onChange={(event) => setForm({ ...form, slug: event.target.value })}
            />
          </Field>
          <Field label="Description">
            <textarea
              rows={3}
              className={textareaClass}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </Field>
          <Field label="Display order">
            <input
              type="number"
              min="0"
              className={inputClass}
              value={form.display_order}
              onChange={(event) => setForm({ ...form, display_order: event.target.value })}
            />
          </Field>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={save.isPending}
            className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-semibold text-cream-50 disabled:opacity-50 dark:bg-gold-500 dark:text-brown-900"
          >
            {save.isPending ? 'Saving…' : 'Save category'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.name ?? 'category'}?`}
        description="Categories that still contain products cannot be removed."
        confirmLabel="Delete category"
        destructive
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
