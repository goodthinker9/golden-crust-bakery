import { useQuery } from '@tanstack/react-query';
import { apiFetch } from './useApi';
import type { Product, Category, ApiListResponse, ApiResponse } from '@/types/api';

export const productKeys = {
  all: ['products'] as const,
  list: (params?: Record<string, string | boolean | undefined>) =>
    [...productKeys.all, 'list', params] as const,
  detail: (slug: string) => [...productKeys.all, 'detail', slug] as const,
  cakes: () => [...productKeys.all, 'cakes'] as const,
  coffee: () => [...productKeys.all, 'coffee'] as const,
};

export const categoryKeys = {
  all: ['categories'] as const,
  list: () => [...categoryKeys.all, 'list'] as const,
};

interface ProductFilters {
  category?: string;
  q?: string;
  vegan?: boolean;
  branch?: string;
  page?: number;
}

function buildQuery(filters: ProductFilters): string {
  const params = new URLSearchParams();
  if (filters.category) params.set('category', filters.category);
  if (filters.q) params.set('q', filters.q);
  if (filters.vegan) params.set('vegan', 'true');
  if (filters.branch) params.set('branch', filters.branch);
  if (filters.page) params.set('page', String(filters.page));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function useProducts(filters: ProductFilters = {}) {
  return useQuery({
    queryKey: productKeys.list(filters as Record<string, string | boolean | undefined>),
    queryFn: () =>
      apiFetch<ApiListResponse<Product>>(`/api/products${buildQuery(filters)}`).then(
        (r) => r.data
      ),
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: productKeys.detail(slug),
    queryFn: () =>
      apiFetch<ApiResponse<Product>>(`/api/products/${slug}`).then((r) => r.data),
    enabled: !!slug,
  });
}

export function useCakes() {
  return useQuery({
    queryKey: productKeys.cakes(),
    queryFn: () => apiFetch<ApiListResponse<Product>>('/api/cakes').then((r) => r.data),
  });
}

export function useCoffee() {
  return useQuery({
    queryKey: productKeys.coffee(),
    queryFn: () => apiFetch<ApiListResponse<Product>>('/api/coffee').then((r) => r.data),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.list(),
    queryFn: () =>
      apiFetch<ApiListResponse<Category>>('/api/categories').then((r) => r.data),
  });
}
