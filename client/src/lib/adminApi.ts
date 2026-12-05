import { supabase } from '@/lib/supabase';
import { apiFetch } from '@/hooks/useApi';
import type { Branch, Category, JournalPost, Order, OrderStatus, Product, Role } from '@/types/api';

const BASE = import.meta.env.VITE_API_URL ?? '';

// ─────────────────────────────────────────────────────────────
// Shared admin shapes
// ─────────────────────────────────────────────────────────────
export interface PageResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminOrder extends Order {
  allowed_next: OrderStatus[];
  profiles?: { id: string; full_name: string | null; phone: string | null; role?: Role } | null;
}

export interface LowStockRow {
  id: string;
  branch_id: string;
  product_id: string;
  qty_left: number;
  qty_baked: number;
  date: string;
  products?: { id: string; name: string } | null;
  branches?: { id: string; name: string } | null;
}

export interface OverviewData {
  date: string;
  stats: {
    ordersToday: number;
    revenueToday: number;
    pendingCount: number;
    lowStockCount: number;
    activeCount: number;
  };
  ordersByHour: Array<{ hour: string; orders: number }>;
  nextPickups: AdminOrder[];
  lowStock: LowStockRow[];
}

export interface BakeItem {
  id: string | null;
  branch_id: string;
  date: string;
  product_id: string;
  qty_baked: number;
  qty_left: number;
  ready_at: string | null;
  sold_out_at: string | null;
  products: Pick<Product, 'id' | 'name' | 'slug' | 'price' | 'image_url' | 'is_vegan' | 'allergens'> & {
    categories?: { slug?: string } | null;
  };
}

export interface BakePlan {
  branch_id: string;
  date: string;
  items: BakeItem[];
}

export interface AdminProduct extends Product {
  availability?: boolean;
}

export interface TeamMember {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: Role;
  created_at: string;
  staff_assignments?: Array<{
    branch_id: string;
    branches?: { id: string; name: string; slug: string } | null;
  }>;
}

export interface AdminReview {
  id: string;
  rating: number;
  body: string | null;
  is_approved: boolean;
  created_at: string;
  profiles?: { id: string; full_name: string | null } | null;
  products?: { id: string; name: string } | null;
  branches?: { id: string; name: string } | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
  archived_at: string | null;
}

export interface Subscriber {
  id: string;
  email: string;
  confirmed: boolean;
  subscribed_at: string;
}

export interface AuditEntry {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  before: unknown;
  after: unknown;
  created_at: string;
  profiles?: { id: string; full_name: string | null; role: Role } | null;
}

export interface SalesReportData {
  from: string;
  to: string;
  totals: {
    orders: number;
    revenue: number;
    itemsSold: number;
    averageOrderValue: number;
  };
  salesByDay: Array<{ date: string; orders: number; revenue: number }>;
  salesByBranch: Array<{ branch: string; orders: number; revenue: number }>;
  salesByProduct: Array<{ product: string; units: number; revenue: number }>;
  topProducts: Array<{ product: string; units: number; revenue: number }>;
  averageSellOutMinutes: number | null;
}

export interface CakeOptionsInput {
  sizes: Array<{ label: string; price_addition: number }>;
  flavours: Array<{ label: string; available: boolean }>;
  lead_time_hours: number;
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function qs(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

export { qs };

/** CSV downloads need the raw response, not JSON. */
export async function downloadCsv(path: string, filename: string): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const res = await fetch(`${BASE}${path}`, {
    headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `Download failed (${res.status})`);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Image uploads bypass apiFetch because the body is binary, not JSON. */
export async function uploadProductImage(productId: string, file: File): Promise<{ image_url: string }> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Only JPEG, PNG and WebP images are accepted');
  }
  if (file.size > 3 * 1024 * 1024) {
    throw new Error('Images must be 3 MB or smaller');
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const res = await fetch(`${BASE}/api/admin/products/${productId}/image`, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: file,
  });

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error((body as { error?: string }).error ?? `Upload failed (${res.status})`);
  }

  return (body as { data: { image_url: string } }).data;
}

// ─────────────────────────────────────────────────────────────
// Endpoint wrappers
// ─────────────────────────────────────────────────────────────
export const adminApi = {
  overview: (branchId?: string) =>
    apiFetch<{ data: OverviewData }>(
      `/api/admin/overview${qs({ branch_id: branchId })}`
    ).then((r) => r.data),

  orders: (params: Record<string, string | number | undefined>) =>
    apiFetch<PageResult<AdminOrder>>(`/api/admin/orders${qs(params)}`),

  order: (id: string) =>
    apiFetch<{ data: AdminOrder }>(`/api/admin/orders/${id}`).then((r) => r.data),

  setStatus: (id: string, status: OrderStatus) =>
    apiFetch<{ data: { id: string; status: string } }>(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  cancelOrder: (id: string) =>
    apiFetch<{ data: { id: string; status: string } }>(`/api/admin/orders/${id}/cancel`, {
      method: 'POST',
    }),

  bakePlan: (branchId: string, date: string) =>
    apiFetch<{ data: BakePlan }>(
      `/api/admin/inventory${qs({ branch_id: branchId, date })}`
    ).then((r) => r.data),

  savePlan: (payload: {
    branch_id: string;
    date: string;
    items: Array<{ product_id: string; qty_baked: number; ready_at: string | null }>;
  }) =>
    apiFetch<{ data: unknown }>('/api/admin/inventory/plan', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  decrement: (id: string, qty = 1) =>
    apiFetch<{ data: unknown }>(`/api/admin/inventory/${id}/decrement`, {
      method: 'POST',
      body: JSON.stringify({ qty }),
    }),

  soldOut: (id: string, soldOut: boolean) =>
    apiFetch<{ data: unknown }>(`/api/admin/inventory/${id}/sold-out`, {
      method: 'PATCH',
      body: JSON.stringify({ sold_out: soldOut }),
    }),

  copyYesterday: (branchId: string, date: string) =>
    apiFetch<{ data: { copied: number } }>('/api/admin/inventory/copy-yesterday', {
      method: 'POST',
      body: JSON.stringify({ branch_id: branchId, date }),
    }),

  planDay: (branchId: string, date: string) =>
    apiFetch<{ data: { created: number } }>('/api/admin/inventory/plan-day', {
      method: 'POST',
      body: JSON.stringify({ branch_id: branchId, date }),
    }),

  products: (params: Record<string, string | number | undefined>) =>
    apiFetch<PageResult<AdminProduct>>(`/api/admin/products${qs(params)}`),

  createProduct: (payload: Record<string, unknown>) =>
    apiFetch<{ data: AdminProduct }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProduct: (id: string, payload: Record<string, unknown>) =>
    apiFetch<{ data: AdminProduct }>(`/api/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteProduct: (id: string) =>
    apiFetch<{ data: { id: string } }>(`/api/admin/products/${id}`, { method: 'DELETE' }),

  setAvailability: (id: string, branchId: string, isAvailable: boolean) =>
    apiFetch<{ data: unknown }>(`/api/admin/products/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ branch_id: branchId, is_available: isAvailable }),
    }),

  categories: () =>
    apiFetch<{ data: Category[] }>('/api/admin/categories').then((r) => r.data),

  createCategory: (payload: Record<string, unknown>) =>
    apiFetch<{ data: Category }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCategory: (id: string, payload: Record<string, unknown>) =>
    apiFetch<{ data: Category }>(`/api/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteCategory: (id: string) =>
    apiFetch<{ data: { id: string } }>(`/api/admin/categories/${id}`, { method: 'DELETE' }),

  branches: () =>
    apiFetch<{ data: Branch[] }>('/api/admin/branches').then((r) => r.data),

  createBranch: (payload: Record<string, unknown>) =>
    apiFetch<{ data: Branch }>('/api/admin/branches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateBranch: (id: string, payload: Record<string, unknown>) =>
    apiFetch<{ data: Branch }>(`/api/admin/branches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  team: (params: Record<string, string | number | undefined>) =>
    apiFetch<PageResult<TeamMember>>(`/api/admin/team${qs(params)}`),

  changeRole: (id: string, role: Role) =>
    apiFetch<{ data: TeamMember }>(`/api/admin/team/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  addAssignment: (userId: string, branchId: string) =>
    apiFetch<{ data: unknown }>('/api/admin/team/assignments', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, branch_id: branchId }),
    }),

  removeAssignment: (userId: string, branchId: string) =>
    apiFetch<{ data: unknown }>(`/api/admin/team/assignments/${userId}/${branchId}`, {
      method: 'DELETE',
    }),

  reviews: (params: Record<string, string | number | undefined>) =>
    apiFetch<PageResult<AdminReview>>(`/api/admin/reviews${qs(params)}`),

  moderateReview: (id: string, isApproved: boolean) =>
    apiFetch<{ data: AdminReview }>(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_approved: isApproved }),
    }),

  messages: (params: Record<string, string | number | undefined>) =>
    apiFetch<PageResult<ContactMessage>>(`/api/admin/messages${qs(params)}`),

  archiveMessage: (id: string, archived: boolean) =>
    apiFetch<{ data: ContactMessage }>(`/api/admin/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ archived }),
    }),

  subscribers: (params: Record<string, string | number | undefined>) =>
    apiFetch<PageResult<Subscriber>>(`/api/admin/newsletter${qs(params)}`),

  journal: (params: Record<string, string | number | undefined>) =>
    apiFetch<PageResult<JournalPost>>(`/api/admin/journal${qs(params)}`),

  journalPost: (id: string) =>
    apiFetch<{ data: JournalPost }>(`/api/admin/journal/${id}`).then((r) => r.data),

  createJournal: (payload: Record<string, unknown>) =>
    apiFetch<{ data: JournalPost }>('/api/admin/journal', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateJournal: (id: string, payload: Record<string, unknown>) =>
    apiFetch<{ data: JournalPost }>(`/api/admin/journal/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteJournal: (id: string) =>
    apiFetch<{ data: { id: string } }>(`/api/admin/journal/${id}`, { method: 'DELETE' }),

  report: (from: string, to: string, branchId?: string) =>
    apiFetch<{ data: SalesReportData }>(
      `/api/admin/reports${qs({ from, to, branch_id: branchId })}`
    ).then((r) => r.data),

  audit: (params: Record<string, string | number | undefined>) =>
    apiFetch<PageResult<AuditEntry>>(`/api/admin/audit${qs(params)}`),
};
