import { useQuery } from '@tanstack/react-query';
import { apiFetch } from './useApi';
import type { Branch, ApiListResponse, ApiResponse, InventoryItem } from '@/types/api';

export const branchKeys = {
  all: ['branches'] as const,
  list: () => [...branchKeys.all, 'list'] as const,
  detail: (slug: string) => [...branchKeys.all, 'detail', slug] as const,
  today: (slug: string) => [...branchKeys.all, 'today', slug] as const,
};

export function useBranches() {
  return useQuery({
    queryKey: branchKeys.list(),
    queryFn: () => apiFetch<ApiListResponse<Branch>>('/api/branches').then((r) => r.data),
  });
}

export function useBranch(slug: string) {
  return useQuery({
    queryKey: branchKeys.detail(slug),
    queryFn: () => apiFetch<ApiResponse<Branch>>(`/api/branches/${slug}`).then((r) => r.data),
    enabled: !!slug,
  });
}

export function useBranchToday(slug: string) {
  return useQuery({
    queryKey: branchKeys.today(slug),
    queryFn: () =>
      apiFetch<ApiListResponse<InventoryItem>>(`/api/branches/${slug}/today`).then((r) => r.data),
    enabled: !!slug,
    staleTime: 1000 * 60,  // re-fetch every minute — inventory changes
  });
}
