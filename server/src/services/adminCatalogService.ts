import { randomUUID } from 'node:crypto';
import { supabase } from '../lib/supabase';
import {
  assertBranchAccess,
  assertManagerRole,
  badRequest,
  notFound,
} from './adminAccess';
import { recordAudit } from './auditService';
import type { Role } from '../types/database';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const BUCKET = 'product-images';
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

// ─────────────────────────────────────────────────────────────
// Products
// ─────────────────────────────────────────────────────────────

export interface ProductInput {
  category_id: string;
  name: string;
  slug?: string;
  description?: string | null;
  price: number;
  image_url?: string | null;
  allergens?: string[];
  tags?: string[];
  is_vegan?: boolean;
  is_active?: boolean;
  cake_options?: {
    sizes: Array<{ label: string; price_addition: number }>;
    flavours: Array<{ label: string; available: boolean }>;
    lead_time_hours: number;
  } | null;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function listProducts(params: {
  q?: string;
  category?: string;
  branchId?: string;
  page: number;
  pageSize: number;
  sort: 'name' | 'price' | 'created_at';
  order: 'asc' | 'desc';
}) {
  const from = (params.page - 1) * params.pageSize;

  let query = db
    .from('products')
    .select(
      `id, category_id, name, slug, description, price, image_url, allergens, tags,
       is_vegan, is_active, created_at, updated_at,
       categories ( id, name, slug ),
       cake_options ( sizes, flavours, lead_time_hours )`,
      { count: 'exact' }
    )
    .order(params.sort, { ascending: params.order === 'asc' })
    .range(from, from + params.pageSize - 1);

  if (params.q) query = query.ilike('name', `%${params.q}%`);
  if (params.category) query = query.eq('category_id', params.category);

  const { data, error, count } = await query;
  if (error) throw error;

  let products = (data ?? []) as Array<Record<string, unknown>>;

  // Per-branch availability overlay
  if (params.branchId && products.length > 0) {
    const { data: availability, error: availErr } = await db
      .from('product_branch_availability')
      .select('product_id, is_available')
      .eq('branch_id', params.branchId)
      .in('product_id', products.map((p) => p.id));

    if (availErr) throw availErr;

    const map = new Map(
      ((availability ?? []) as Array<{ product_id: string; is_available: boolean }>).map(
        (row) => [row.product_id, row.is_available]
      )
    );

    products = products.map((p) => ({
      ...p,
      availability: map.get(String(p.id)) ?? true,
    }));
  }

  return {
    data: products,
    total: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

async function upsertCakeOptions(productId: string, input: ProductInput['cake_options']) {
  if (input === undefined) return;

  if (input === null) {
    const { error } = await db.from('cake_options').delete().eq('product_id', productId);
    if (error) throw error;
    return;
  }

  if (
    input.sizes.some((s) => !s.label?.trim() || s.price_addition < 0) ||
    input.flavours.some((f) => !f.label?.trim())
  ) {
    throw badRequest('Cake sizes and flavours need a label and a non-negative price');
  }

  const { error } = await db.from('cake_options').upsert(
    {
      product_id: productId,
      sizes: input.sizes,
      flavours: input.flavours,
      lead_time_hours: input.lead_time_hours,
    },
    { onConflict: 'product_id' }
  );

  if (error) throw error;
}

export async function createProduct(input: ProductInput, actorId: string) {
  const slug = slugify(input.slug?.trim() || input.name);

  const { data, error } = await db
    .from('products')
    .insert({
      category_id: input.category_id,
      name: input.name.trim(),
      slug,
      description: input.description ?? null,
      price: input.price,
      image_url: input.image_url ?? null,
      allergens: input.allergens ?? [],
      tags: input.tags ?? [],
      is_vegan: input.is_vegan ?? false,
      is_active: input.is_active ?? true,
    })
    .select()
    .single();

  if (error) {
    if ((error as { code?: string }).code === '23505') {
      throw badRequest(`A product with the slug "${slug}" already exists`);
    }
    throw error;
  }

  await upsertCakeOptions(String(data.id), input.cake_options);

  await recordAudit({
    actorId,
    action: 'product.create',
    entity: 'products',
    entityId: String(data.id),
    after: data,
  });

  return data;
}

export async function updateProduct(
  productId: string,
  input: Partial<ProductInput>,
  actorId: string
) {
  const { data: before, error: fetchErr } = await db
    .from('products')
    .select('*')
    .eq('id', productId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Product not found');

  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.category_id !== undefined) patch.category_id = input.category_id;
  if (input.description !== undefined) patch.description = input.description;
  if (input.price !== undefined) patch.price = input.price;
  if (input.image_url !== undefined) patch.image_url = input.image_url;
  if (input.allergens !== undefined) patch.allergens = input.allergens;
  if (input.tags !== undefined) patch.tags = input.tags;
  if (input.is_vegan !== undefined) patch.is_vegan = input.is_vegan;
  if (input.is_active !== undefined) patch.is_active = input.is_active;

  const { data, error } = await db
    .from('products')
    .update(patch)
    .eq('id', productId)
    .select()
    .single();

  if (error) {
    if ((error as { code?: string }).code === '23505') {
      throw badRequest('That slug is already in use');
    }
    throw error;
  }

  await upsertCakeOptions(productId, input.cake_options);

  await recordAudit({
    actorId,
    action: 'product.update',
    entity: 'products',
    entityId: productId,
    before,
    after: data,
  });

  return data;
}

export async function deleteProduct(productId: string, actorId: string) {
  const { data: before, error: fetchErr } = await db
    .from('products')
    .select('*')
    .eq('id', productId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Product not found');

  const { error } = await db.from('products').delete().eq('id', productId);

  if (error) {
    if ((error as { code?: string }).code === '23503') {
      const err = new Error(
        'This product appears in existing orders. Deactivate it instead of deleting.'
      ) as import('../middleware/errorHandler').AppError;
      err.statusCode = 409;
      throw err;
    }
    throw error;
  }

  await recordAudit({
    actorId,
    action: 'product.delete',
    entity: 'products',
    entityId: productId,
    before,
  });

  return { id: productId };
}

/** Managers: per-branch availability only, never the global catalogue. */
export async function setProductAvailability(params: {
  branchId: string;
  productId: string;
  isAvailable: boolean;
  actorId: string;
  role: Role;
}) {
  assertManagerRole(params.role);
  await assertBranchAccess(params.actorId, params.role, params.branchId);

  const { data, error } = await db
    .from('product_branch_availability')
    .upsert(
      {
        branch_id: params.branchId,
        product_id: params.productId,
        is_available: params.isAvailable,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'branch_id,product_id' }
    )
    .select()
    .single();

  if (error) throw error;

  await recordAudit({
    actorId: params.actorId,
    action: 'product.availability',
    entity: 'product_branch_availability',
    entityId: `${params.branchId}:${params.productId}`,
    after: data,
  });

  return data;
}

// ─────────────────────────────────────────────────────────────
// Image upload — validated on the server
// ─────────────────────────────────────────────────────────────

interface ImageKind {
  mime: string;
  ext: string;
}

function detectImage(buffer: Buffer): ImageKind | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  return null;
}

async function ensureBucket(): Promise<void> {
  const { error } = await db.storage.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: MAX_IMAGE_BYTES,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  });

  // "already exists" is fine; anything else is a real failure.
  if (error && !/already exists|duplicate/i.test(error.message ?? '')) {
    throw error;
  }
}

export async function uploadProductImage(params: {
  productId: string;
  buffer: Buffer;
  declaredType?: string;
  actorId: string;
}) {
  if (!params.buffer || params.buffer.length === 0) {
    throw badRequest('No image data received');
  }

  if (params.buffer.length > MAX_IMAGE_BYTES) {
    const err = new Error('Images must be 3 MB or smaller') as import('../middleware/errorHandler').AppError;
    err.statusCode = 413;
    throw err;
  }

  const detected = detectImage(params.buffer);
  if (!detected) {
    throw badRequest('Only JPEG, PNG and WebP images are accepted');
  }

  if (params.declaredType && params.declaredType !== detected.mime) {
    throw badRequest('The file content does not match its declared type');
  }

  const { data: product, error: productErr } = await db
    .from('products')
    .select('id, image_url')
    .eq('id', params.productId)
    .maybeSingle();

  if (productErr) throw productErr;
  if (!product) throw notFound('Product not found');

  await ensureBucket();

  // Randomised file name: never trust the client's filename.
  const path = `${params.productId}/${randomUUID()}.${detected.ext}`;

  const { error: uploadErr } = await db.storage
    .from(BUCKET)
    .upload(path, params.buffer, { contentType: detected.mime, upsert: false });

  if (uploadErr) throw uploadErr;

  const { data: publicUrl } = db.storage.from(BUCKET).getPublicUrl(path);
  const url = publicUrl.publicUrl as string;

  const { data: updated, error: updateErr } = await db
    .from('products')
    .update({ image_url: url })
    .eq('id', params.productId)
    .select()
    .single();

  if (updateErr) throw updateErr;

  await recordAudit({
    actorId: params.actorId,
    action: 'product.image',
    entity: 'products',
    entityId: params.productId,
    before: { image_url: product.image_url },
    after: { image_url: url },
  });

  return { image_url: url, product: updated };
}

// ─────────────────────────────────────────────────────────────
// Categories
// ─────────────────────────────────────────────────────────────

export interface CategoryInput {
  name: string;
  slug?: string;
  description?: string | null;
  display_order?: number;
}

export async function listCategories() {
  const { data, error } = await db
    .from('categories')
    .select('id, name, slug, description, display_order, created_at')
    .order('display_order', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function createCategory(input: CategoryInput, actorId: string) {
  const slug = slugify(input.slug?.trim() || input.name);

  const { data, error } = await db
    .from('categories')
    .insert({
      name: input.name.trim(),
      slug,
      description: input.description ?? null,
      display_order: input.display_order ?? 0,
    })
    .select()
    .single();

  if (error) {
    if ((error as { code?: string }).code === '23505') {
      throw badRequest('That category slug is already in use');
    }
    throw error;
  }

  await recordAudit({
    actorId,
    action: 'category.create',
    entity: 'categories',
    entityId: String(data.id),
    after: data,
  });

  return data;
}

export async function updateCategory(
  categoryId: string,
  input: Partial<CategoryInput>,
  actorId: string
) {
  const { data: before, error: fetchErr } = await db
    .from('categories')
    .select('*')
    .eq('id', categoryId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Category not found');

  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.description !== undefined) patch.description = input.description;
  if (input.display_order !== undefined) patch.display_order = input.display_order;

  const { data, error } = await db
    .from('categories')
    .update(patch)
    .eq('id', categoryId)
    .select()
    .single();

  if (error) throw error;

  await recordAudit({
    actorId,
    action: 'category.update',
    entity: 'categories',
    entityId: categoryId,
    before,
    after: data,
  });

  return data;
}

export async function deleteCategory(categoryId: string, actorId: string) {
  const { data: before, error: fetchErr } = await db
    .from('categories')
    .select('*')
    .eq('id', categoryId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Category not found');

  const { error } = await db.from('categories').delete().eq('id', categoryId);

  if (error) {
    if ((error as { code?: string }).code === '23503') {
      const err = new Error(
        'Move or delete this category’s products before removing it.'
      ) as import('../middleware/errorHandler').AppError;
      err.statusCode = 409;
      throw err;
    }
    throw error;
  }

  await recordAudit({
    actorId,
    action: 'category.delete',
    entity: 'categories',
    entityId: categoryId,
    before,
  });

  return { id: categoryId };
}

// ─────────────────────────────────────────────────────────────
// Branches
// ─────────────────────────────────────────────────────────────

export interface BranchInput {
  name?: string;
  slug?: string;
  address?: string;
  phone?: string | null;
  opens_at?: string;
  closes_at?: string;
  features?: string[];
  image_url?: string | null;
  is_active?: boolean;
}

export async function listBranches() {
  const { data, error } = await db
    .from('branches')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function createBranch(
  input: Required<Pick<BranchInput, 'name' | 'address'>> & BranchInput,
  actorId: string
) {
  const slug = slugify(input.slug?.trim() || input.name);

  const { data, error } = await db
    .from('branches')
    .insert({
      name: input.name.trim(),
      slug,
      address: input.address.trim(),
      phone: input.phone ?? null,
      opens_at: input.opens_at ?? '07:00',
      closes_at: input.closes_at ?? '18:00',
      features: input.features ?? [],
      image_url: input.image_url ?? null,
      is_active: input.is_active ?? true,
    })
    .select()
    .single();

  if (error) {
    if ((error as { code?: string }).code === '23505') {
      throw badRequest('That branch slug is already in use');
    }
    throw error;
  }

  await recordAudit({
    actorId,
    action: 'branch.create',
    entity: 'branches',
    entityId: String(data.id),
    after: data,
  });

  return data;
}

export async function updateBranch(params: {
  branchId: string;
  input: BranchInput;
  actorId: string;
  role: Role;
}) {
  const { branchId, input, actorId, role } = params;

  if (role !== 'super_admin') {
    await assertBranchAccess(actorId, role, branchId);
    if (input.is_active !== undefined) {
      const err = new Error('Only super admins can activate or deactivate a branch') as import('../middleware/errorHandler').AppError;
      err.statusCode = 403;
      throw err;
    }
  }

  const { data: before, error: fetchErr } = await db
    .from('branches')
    .select('*')
    .eq('id', branchId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!before) throw notFound('Branch not found');

  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.address !== undefined) patch.address = input.address.trim();
  if (input.phone !== undefined) patch.phone = input.phone;
  if (input.opens_at !== undefined) patch.opens_at = input.opens_at;
  if (input.closes_at !== undefined) patch.closes_at = input.closes_at;
  if (input.features !== undefined) patch.features = input.features;
  if (input.image_url !== undefined) patch.image_url = input.image_url;
  if (input.is_active !== undefined) patch.is_active = input.is_active;

  const { data, error } = await db
    .from('branches')
    .update(patch)
    .eq('id', branchId)
    .select()
    .single();

  if (error) throw error;

  await recordAudit({
    actorId,
    action: 'branch.update',
    entity: 'branches',
    entityId: branchId,
    before,
    after: data,
  });

  return data;
}
