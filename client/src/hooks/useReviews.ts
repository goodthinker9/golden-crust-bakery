import { useQuery } from '@tanstack/react-query';
import { apiFetch } from './useApi';
import type { Review, ApiListResponse } from '@/types/api';

export const reviewKeys = {
  all: ['reviews'] as const,
  list: (limit?: number) => [...reviewKeys.all, 'list', limit] as const,
};

export function useReviews(limit = 8) {
  return useQuery({
    queryKey: reviewKeys.list(limit),
    queryFn: () =>
      apiFetch<ApiListResponse<Review>>(`/api/reviews?limit=${limit}`).then((r) => r.data),
  });
}
