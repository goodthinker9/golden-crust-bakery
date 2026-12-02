import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from './useApi';
import type { Order, ApiResponse, ApiListResponse, CreateOrderPayload } from '@/types/api';

export const orderKeys = {
  all:    ['orders'] as const,
  list:   () => [...orderKeys.all, 'list'] as const,
  detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
  staff:  (params?: Record<string, string>) => ['staff-orders', params] as const,
};

export function useMyOrders() {
  return useQuery({
    queryKey: orderKeys.list(),
    queryFn:  () => apiFetch<ApiListResponse<Order>>('/api/orders').then((r) => r.data),
  });
}

export function useMyOrder(id: string) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn:  () => apiFetch<ApiResponse<Order>>(`/api/orders/${id}`).then((r) => r.data),
    enabled:  !!id,
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOrderPayload) =>
      apiFetch<ApiResponse<{ id: string }>>('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      }).then((r) => r.data.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: orderKeys.list() }),
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) =>
      apiFetch<{ message: string }>(`/api/orders/${orderId}/cancel`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: orderKeys.all }),
  });
}

// Staff hooks
export function useStaffOrders(params?: { branch?: string; status?: string; date?: string }) {
  const qs = new URLSearchParams(
    Object.entries(params ?? {}).filter(([, v]) => !!v) as [string, string][]
  ).toString();
  return useQuery({
    queryKey: orderKeys.staff(params as Record<string, string>),
    queryFn:  () =>
      apiFetch<ApiListResponse<Order>>(`/api/staff/orders${qs ? `?${qs}` : ''}`).then((r) => r.data),
  });
}

export function useAdvanceOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: string }) =>
      apiFetch<{ message: string }>(`/api/staff/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: orderKeys.staff() }),
  });
}
