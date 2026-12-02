/**
 * Shared API response types — mirrors the server's database shapes.
 * Keep this in sync with server/src/types/database.ts.
 */

export type Role = 'super_admin' | 'branch_manager' | 'staff' | 'customer';
export type OrderType = 'preorder' | 'cake' | 'catering';
export type OrderStatus = 'pending' | 'confirmed' | 'ready' | 'collected' | 'cancelled';

export interface Branch {
  id: string;
  name: string;
  slug: string;
  address: string;
  phone: string | null;
  opens_at: string;   // "HH:MM"
  closes_at: string;  // "HH:MM"
  features: string[];
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
}

export interface CakeSize {
  label: string;
  price_addition: number;
}

export interface CakeFlavour {
  label: string;
  available: boolean;
}

export interface CakeOptions {
  id: string;
  product_id: string;
  sizes: CakeSize[];
  flavours: CakeFlavour[];
  lead_time_hours: number;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  image_url: string | null;
  allergens: string[];
  tags: string[];
  is_vegan: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, 'id' | 'name' | 'slug'> | null;
  cake_options?: CakeOptions | null;
}

export interface InventoryItem {
  id: string;
  branch_id: string;
  product_id: string;
  date: string;
  qty_baked: number;
  qty_left: number;
  ready_at: string | null;
  sold_out_at: string | null;
  products?: Pick<Product, 'id' | 'name' | 'slug' | 'price' | 'image_url' | 'allergens' | 'tags' | 'is_vegan'>;
}

export interface JournalPost {
  id: string;
  author_id: string | null;
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  cover_url: string | null;
  tags: string[];
  published_at: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  user_id: string;
  product_id: string | null;
  branch_id: string | null;
  rating: number;
  body: string | null;
  is_approved: boolean;
  created_at: string;
  profiles?: { full_name: string | null } | null;
}

export interface ApiResponse<T> {
  data: T;
}

export interface ApiListResponse<T> {
  data: T[];
  total?: number;
  page?: number;
  pageSize?: number;
}

export interface ApiError {
  error: string;
  issues?: Array<{ path: string; message: string }>;
}

export interface Order {
  id: string;
  user_id?: string;
  branch_id?: string;
  type: OrderType;
  status: OrderStatus;
  pickup_time: string | null;
  total: number;
  notes: string | null;
  created_at: string;
  updated_at?: string;
  branches?: Pick<Branch, 'id' | 'name' | 'slug' | 'address' | 'phone'> | null;
  order_items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id?: string;
  product_id?: string;
  quantity: number;
  unit_price: number;
  customisation: Record<string, unknown> | null;
  products?: Pick<Product, 'id' | 'name' | 'slug' | 'image_url' | 'price'> | null;
}

export interface CreateOrderPayload {
  branch_id: string;
  type: 'preorder' | 'cake';
  pickup_time: string;   // ISO timestamp
  notes?: string;
  items: Array<{
    product_id: string;
    quantity: number;
    customisation?: Record<string, unknown>;
  }>;
}

export interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface NewsletterData {
  email: string;
}
