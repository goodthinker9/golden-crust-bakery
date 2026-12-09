import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { useAdminContext } from '@/components/admin/AdminShell';
import {
  useAdminCategories,
  useAdminProducts,
  useCreateProduct,
  useDeleteProduct,
  useSetAvailability,
  useUpdateProduct,
  useUploadImage,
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
import { formatMoney } from '@/lib/adminFormat';
import type { AdminProduct, CakeOptionsInput } from '@/lib/adminApi';
import type { Category } from '@/types/api';

interface ProductForm {
  name: string;
  slug: string;
  category_id: string;
  price: string;
  description: string;
  allergens: string;
  tags: string;
  is_vegan: boolean;
  is_active: boolean;
  sizes: Array<{ label: string; price_addition: string }>;
  flavours: Array<{ label: string; available: boolean }>;
  lead_time_hours: string;
}

const emptyForm: ProductForm = {
  name: '',
  slug: '',
  category_id: '',
  price: '',
  description: '',
  allergens: '',
  tags: '',
  is_vegan: false,
  is_active: true,
  sizes: [{ label: '6"', price_addition: '0' }],
  flavours: [{ label: 'Vanilla', available: true }],
  lead_time_hours: '48',
};

function toForm(product: AdminProduct): ProductForm {
  const options = product.cake_options;
  return {
    name: product.name,
    slug: product.slug,
    category_id: product.category_id,
    price: String(product.price),
    description: product.description ?? '',
    allergens: product.allergens.join(', '),
    tags: product.tags.join(', '),
    is_vegan: product.is_vegan,
    is_active: product.is_active,
    sizes: options?.sizes?.length
      ? options.sizes.map((size) => ({
          label: size.label,
          price_addition: String(size.price_addition),
        }))
      : [{ label: '6"', price_addition: '0' }],
    flavours: options?.flavours?.length
      ? options.flavours.map((flavour) => ({
          label: flavour.label,
          available: flavour.available,
        }))
      : [{ label: 'Vanilla', available: true }],
    lead_time_hours: String(options?.lead_time_hours ?? 48),
  };
}

export default function AdminProducts() {
  const { isSuper, canManage, activeBranchId, branchId } = useAdminContext();
  const { toast } = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<'name' | 'price'>('name');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: categories = [] } = useAdminCategories(isSuper);
  const { data, isLoading } = useAdminProducts({
    q: term || undefined,
    category: category || undefined,
    branch_id: activeBranchId || undefined,
    sort,
    order,
    page,
    pageSize: 20,
  });

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const uploadImage = useUploadImage();
  const setAvailability = useSetAvailability();

  const products = data?.data ?? [];
  const isCakeCategory = (categoryId: string) =>
    (categories as Category[]).find((c) => c.id === categoryId)?.slug === 'cakes';

  useEffect(() => {
    if (!isSuper) setCategory('');
  }, [isSuper]);

  function openCreate() {
    setEditing(null);
    setForm({
      ...emptyForm,
      category_id: (categories as Category[])[0]?.id ?? '',
    });
    setEditorOpen(true);
  }

  function openEdit(product: AdminProduct) {
    setEditing(product);
    setForm(toForm(product));
    setEditorOpen(true);
  }

  async function submit() {
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      category_id: form.category_id,
      price: Number(form.price),
      description: form.description.trim() || null,
      allergens: form.allergens
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      tags: form.tags
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      is_vegan: form.is_vegan,
      is_active: form.is_active,
    };

    if (isCakeCategory(form.category_id)) {
      const options: CakeOptionsInput = {
        sizes: form.sizes
          .filter((size) => size.label.trim())
          .map((size) => ({
            label: size.label.trim(),
            price_addition: Number(size.price_addition) || 0,
          })),
        flavours: form.flavours
          .filter((flavour) => flavour.label.trim())
          .map((flavour) => ({
            label: flavour.label.trim(),
            available: flavour.available,
          })),
        lead_time_hours: Number(form.lead_time_hours) || 0,
      };
      payload.cake_options = options;
    }

    try {
      if (editing) {
        await updateProduct.mutateAsync({ id: editing.id, payload });
        toast('Product updated', 'success');
      } else {
        await createProduct.mutateAsync(payload);
        toast('Product created', 'success');
      }
      setEditorOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save the product', 'error');
    }
  }

  async function handleImage(file: File | undefined) {
    if (!file || !editing) return;
    try {
      await uploadImage.mutateAsync({ id: editing.id, file });
      toast('Image uploaded', 'success');
      setEditing((prev) => (prev ? { ...prev, image_url: URL.createObjectURL(file) } : prev));
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteProduct.mutateAsync(deleteTarget.id);
      toast('Product deleted', 'success');
      setDeleteTarget(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete the product', 'error');
    }
  }

  async function toggleAvailability(product: AdminProduct, next: boolean) {
    if (!activeBranchId) {
      toast('Pick a branch first', 'info');
      return;
    }
    try {
      await setAvailability.mutateAsync({
        id: product.id,
        branchId: branchId || activeBranchId,
        isAvailable: next,
      });
      toast(next ? 'Available at this branch' : 'Hidden at this branch', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update availability', 'error');
    }
  }

  return (
    <>
      <SEO title="Products — Admin" noIndex />
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        description={
          isSuper
            ? 'The full catalogue: pricing, allergens, imagery, cake options and per-branch availability.'
            : 'Toggle which products your branch sells. The shared catalogue is managed by head office.'
        }
        actions={
          isSuper ? (
            <button
              type="button"
              onClick={openCreate}
              className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-semibold text-cream-50 hover:bg-brown-700 dark:bg-gold-500 dark:text-brown-900"
            >
              New product
            </button>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form
          className="min-w-[200px] flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            setTerm(search);
            setPage(1);
          }}
        >
          <label className="sr-only" htmlFor="product-search">
            Search products
          </label>
          <input
            id="product-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name…"
            className={inputClass}
          />
        </form>

        {isSuper && (
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className={clsx(selectClass, 'w-auto')}
          >
            <option value="">All categories</option>
            {(categories as Category[]).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {isLoading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : products.length === 0 ? (
        <AdminEmpty title="No products found" description="Try a different search." />
      ) : (
        <>
          <TableShell>
            <thead>
              <tr>
                <Th
                  onClick={() => {
                    setSort('name');
                    setOrder(sort === 'name' && order === 'asc' ? 'desc' : 'asc');
                    setPage(1);
                  }}
                >
                  Product {sort === 'name' ? (order === 'asc' ? '↑' : '↓') : ''}
                </Th>
                <Th>Category</Th>
                <Th
                  onClick={() => {
                    setSort('price');
                    setOrder(sort === 'price' && order === 'asc' ? 'desc' : 'asc');
                    setPage(1);
                  }}
                >
                  Price {sort === 'price' ? (order === 'asc' ? '↑' : '↓') : ''}
                </Th>
                <Th>Diet</Th>
                <Th>Available here</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const available = product.availability !== false;
                return (
                  <tr key={product.id} className="hover:bg-cream-50 dark:hover:bg-brown-800/50">
                    <Td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-cream-100 dark:bg-brown-700">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt=""
                              width={36}
                              height={36}
                              className="h-full w-full object-cover"
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            <span className="m-auto text-2xs text-text-muted">—</span>
                          )}
                        </span>
                        <span>
                          <span className="block font-medium">{product.name}</span>
                          <span className="block text-2xs text-text-muted">
                            {product.is_active ? product.slug : 'inactive'}
                          </span>
                        </span>
                      </div>
                    </Td>
                    <Td className="text-text-muted">{product.categories?.name ?? '—'}</Td>
                    <Td className="tabular-nums">{formatMoney(product.price)}</Td>
                    <Td>
                      {product.is_vegan ? (
                        <Badge tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                          vegan
                        </Badge>
                      ) : (
                        <span className="text-2xs text-text-muted">—</span>
                      )}
                    </Td>
                    <Td>
                      {canManage ? (
                        <button
                          type="button"
                          onClick={() => toggleAvailability(product, !available)}
                          disabled={setAvailability.isPending}
                          role="switch"
                          aria-checked={available}
                          aria-label={`Availability for ${product.name}`}
                          className={clsx(
                            'relative h-6 w-11 rounded-full transition-colors disabled:opacity-50',
                            available ? 'bg-emerald-500' : 'bg-cream-200 dark:bg-brown-700'
                          )}
                        >
                          <span
                            className={clsx(
                              'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                              available ? 'translate-x-[22px]' : 'translate-x-0.5'
                            )}
                          />
                        </button>
                      ) : (
                        <Badge
                          tone={
                            available
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200'
                              : 'bg-cream-200 text-text-muted dark:bg-brown-700'
                          }
                        >
                          {available ? 'yes' : 'no'}
                        </Badge>
                      )}
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-2">
                        {isSuper ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(product)}
                              className="rounded-lg border border-border px-2.5 py-1.5 text-2xs font-semibold hover:border-accent"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(product)}
                              className="rounded-lg border border-red-300 px-2.5 py-1.5 text-2xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-500/40 dark:text-red-300"
                            >
                              Delete
                            </button>
                          </>
                        ) : (
                          <span className="text-2xs text-text-muted">Availability only</span>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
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
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'New product'}
        size="lg"
      >
        <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input
                className={inputClass}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </Field>
            <Field label="Slug" hint="Leave blank to derive it from the name.">
              <input
                className={inputClass}
                value={form.slug}
                onChange={(event) => setForm({ ...form, slug: event.target.value })}
              />
            </Field>
            <Field label="Category">
              <select
                className={selectClass}
                value={form.category_id}
                onChange={(event) => setForm({ ...form, category_id: event.target.value })}
              >
                <option value="">Choose a category…</option>
                {(categories as Category[]).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Price (£)">
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputClass}
                value={form.price}
                onChange={(event) => setForm({ ...form, price: event.target.value })}
              />
            </Field>
          </div>

          <Field label="Description">
            <textarea
              rows={3}
              className={textareaClass}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Allergens" hint="Comma separated.">
              <input
                className={inputClass}
                value={form.allergens}
                onChange={(event) => setForm({ ...form, allergens: event.target.value })}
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

          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_vegan}
                onChange={(event) => setForm({ ...form, is_vegan: event.target.checked })}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              Vegan
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              Active in the catalogue
            </label>
          </div>

          {editing && (
            <Field label="Image" hint="JPEG, PNG or WebP · max 3 MB.">
              <div className="flex flex-wrap items-center gap-3">
                {editing.image_url && (
                  <img
                    src={editing.image_url}
                    alt=""
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="h-16 w-16 rounded-xl object-cover"
                  />
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => handleImage(event.target.files?.[0])}
                  className="text-sm text-text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brown-900 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-cream-50 dark:file:bg-gold-500 dark:file:text-brown-900"
                />
                {uploadImage.isPending && (
                  <span className="text-xs text-text-muted">Uploading…</span>
                )}
              </div>
            </Field>
          )}

          {isCakeCategory(form.category_id) && (
            <div className="space-y-4 rounded-xl border border-border p-4">
              <h3 className="font-display text-base">Cake options</h3>

              <div>
                <p className="mb-2 text-2xs font-semibold uppercase tracking-widest text-text-muted">
                  Sizes &amp; price additions
                </p>
                {form.sizes.map((size, index) => (
                  <div key={index} className="mb-2 flex gap-2">
                    <input
                      className={inputClass}
                      placeholder='6"'
                      value={size.label}
                      onChange={(event) => {
                        const next = [...form.sizes];
                        next[index] = { ...size, label: event.target.value };
                        setForm({ ...form, sizes: next });
                      }}
                    />
                    <input
                      className={clsx(inputClass, 'w-28')}
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0"
                      value={size.price_addition}
                      onChange={(event) => {
                        const next = [...form.sizes];
                        next[index] = { ...size, price_addition: event.target.value };
                        setForm({ ...form, sizes: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          sizes: form.sizes.filter((_, i) => i !== index),
                        })
                      }
                      className="px-2 text-text-muted hover:text-red-600"
                      aria-label="Remove size"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      sizes: [...form.sizes, { label: '', price_addition: '0' }],
                    })
                  }
                  className="text-xs font-medium text-accent hover:underline"
                >
                  + Add size
                </button>
              </div>

              <div>
                <p className="mb-2 text-2xs font-semibold uppercase tracking-widest text-text-muted">
                  Flavours
                </p>
                {form.flavours.map((flavour, index) => (
                  <div key={index} className="mb-2 flex items-center gap-2">
                    <input
                      className={inputClass}
                      placeholder="Vanilla"
                      value={flavour.label}
                      onChange={(event) => {
                        const next = [...form.flavours];
                        next[index] = { ...flavour, label: event.target.value };
                        setForm({ ...form, flavours: next });
                      }}
                    />
                    <label className="flex shrink-0 items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={flavour.available}
                        onChange={(event) => {
                          const next = [...form.flavours];
                          next[index] = { ...flavour, available: event.target.checked };
                          setForm({ ...form, flavours: next });
                        }}
                        className="h-4 w-4 accent-[var(--color-accent)]"
                      />
                      Available
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          flavours: form.flavours.filter((_, i) => i !== index),
                        })
                      }
                      className="px-2 text-text-muted hover:text-red-600"
                      aria-label="Remove flavour"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      flavours: [...form.flavours, { label: '', available: true }],
                    })
                  }
                  className="text-xs font-medium text-accent hover:underline"
                >
                  + Add flavour
                </button>
              </div>

              <Field label="Lead time (hours)">
                <input
                  type="number"
                  min="0"
                  className={clsx(inputClass, 'w-32')}
                  value={form.lead_time_hours}
                  onChange={(event) =>
                    setForm({ ...form, lead_time_hours: event.target.value })
                  }
                />
              </Field>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => setEditorOpen(false)}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={createProduct.isPending || updateProduct.isPending}
            className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-semibold text-cream-50 disabled:opacity-50 dark:bg-gold-500 dark:text-brown-900"
          >
            {createProduct.isPending || updateProduct.isPending ? 'Saving…' : 'Save product'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.name ?? 'product'}?`}
        description="Products referenced by past orders cannot be deleted — deactivate them instead."
        confirmLabel="Delete product"
        destructive
        loading={deleteProduct.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
