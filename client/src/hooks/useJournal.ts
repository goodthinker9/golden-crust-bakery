import { useQuery } from '@tanstack/react-query';
import { apiFetch } from './useApi';
import type { JournalPost, ApiListResponse, ApiResponse } from '@/types/api';

export const journalKeys = {
  all: ['journal'] as const,
  list: () => [...journalKeys.all, 'list'] as const,
  detail: (slug: string) => [...journalKeys.all, 'detail', slug] as const,
};

export function useJournalPosts() {
  return useQuery({
    queryKey: journalKeys.list(),
    queryFn: () =>
      apiFetch<ApiListResponse<JournalPost>>('/api/journal').then((r) => r.data),
  });
}

export function useJournalPost(slug: string) {
  return useQuery({
    queryKey: journalKeys.detail(slug),
    queryFn: () =>
      apiFetch<ApiResponse<JournalPost>>(`/api/journal/${slug}`).then((r) => r.data),
    enabled: !!slug,
  });
}
