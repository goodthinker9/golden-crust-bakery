import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, uploadProductImage } from '@/lib/adminApi';
import type { OrderStatus, Role } from '@/types/api';

export const adminKeys = {
  all: ['admin'] as const,
  overview: (branchId?: string) => ['admin', 'overview', branchId ?? 'all'] as const,
  orders: (params: Record<string, unknown>) => ['admin', 'orders', params] as const,
  order: (id: string) => ['admin', 'order', id] as const,
  bake: (branchId: string, date: string) => ['admin', 'bake', branchId, date] as const,
  products: (params: Record<string, unknown>) => ['admin', 'products', params] as const,
  categories: () => ['admin', 'categories'] as const,
  branches: () => ['admin', 'branches'] as const,
  team: (params: Record<string, unknown>) => ['admin', 'team', params] as const,
  reviews: (params: Record<string, unknown>) => ['admin', 'reviews', params] as const,
  messages: (params: Record<string, unknown>) => ['admin', 'messages', params] as const,
  subscribers: (params: Record<string, unknown>) => ['admin', 'subscribers', params] as const,
  journal: (params: Record<string, unknown>) => ['admin', 'journal', params] as const,
  journalPost: (id: string) => ['admin', 'journal-post', id] as const,
  report: (from: string, to: string, branchId?: string) =>
    ['admin', 'report', from, to, branchId ?? 'all'] as const,
  audit: (params: Record<string, unknown>) => ['admin', 'audit', params] as const,
};

function useInvalidateAll() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: adminKeys.all });
}

// ── Overview ─────────────────────────────────────────────────
export function useAdminOverview(branchId?: string) {
  return useQuery({
    queryKey: adminKeys.overview(branchId),
    queryFn: () => adminApi.overview(branchId),
    refetchInterval: 60_000,
  });
}

// ── Orders ───────────────────────────────────────────────────
export function useAdminOrders(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: adminKeys.orders(params),
    queryFn: () => adminApi.orders(params),
  });
}

export function useAdminOrder(id: string | null) {
  return useQuery({
    queryKey: adminKeys.order(id ?? ''),
    queryFn: () => adminApi.order(id as string),
    enabled: !!id,
  });
}

export function useSetOrderStatus() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      adminApi.setStatus(id, status),
    onSuccess: invalidate,
  });
}

export function useCancelAdminOrder() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => adminApi.cancelOrder(id),
    onSuccess: invalidate,
  });
}

// ── Daily bake ───────────────────────────────────────────────
export function useBakePlan(branchId: string | undefined, date: string) {
  return useQuery({
    queryKey: adminKeys.bake(branchId ?? '', date),
    queryFn: () => adminApi.bakePlan(branchId as string, date),
    enabled: !!branchId,
  });
}

export function useSavePlan() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: adminApi.savePlan,
    onSuccess: invalidate,
  });
}

export function useDecrementStock() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, qty }: { id: string; qty?: number }) =>
      adminApi.decrement(id, qty ?? 1),
    onSuccess: invalidate,
  });
}

export function useSoldOut() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, soldOut }: { id: string; soldOut: boolean }) =>
      adminApi.soldOut(id, soldOut),
    onSuccess: invalidate,
  });
}

export function useCopyYesterday() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ branchId, date }: { branchId: string; date: string }) =>
      adminApi.copyYesterday(branchId, date),
    onSuccess: invalidate,
  });
}

export function usePlanDay() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ branchId, date }: { branchId: string; date: string }) =>
      adminApi.planDay(branchId, date),
    onSuccess: invalidate,
  });
}

// ── Products ─────────────────────────────────────────────────
export function useAdminProducts(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: adminKeys.products(params),
    queryFn: () => adminApi.products(params),
  });
}

export function useCreateProduct() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => adminApi.createProduct(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminApi.updateProduct(id, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteProduct(id),
    onSuccess: invalidate,
  });
}

export function useUploadImage() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      uploadProductImage(id, file),
    onSuccess: invalidate,
  });
}

export function useSetAvailability() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({
      id,
      branchId,
      isAvailable,
    }: {
      id: string;
      branchId: string;
      isAvailable: boolean;
    }) => adminApi.setAvailability(id, branchId, isAvailable),
    onSuccess: invalidate,
  });
}

// ── Categories / branches ────────────────────────────────────
export function useAdminCategories(enabled = true) {
  return useQuery({
    queryKey: adminKeys.categories(),
    queryFn: adminApi.categories,
    enabled,
  });
}

export function useAdminBranches() {
  return useQuery({ queryKey: adminKeys.branches(), queryFn: adminApi.branches });
}

export function useSaveCategory() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: Record<string, unknown> }) =>
      id ? adminApi.updateCategory(id, payload) : adminApi.createCategory(payload),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteCategory(id),
    onSuccess: invalidate,
  });
}

export function useSaveBranch() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: Record<string, unknown> }) =>
      id ? adminApi.updateBranch(id, payload) : adminApi.createBranch(payload),
    onSuccess: invalidate,
  });
}

// ── Team ─────────────────────────────────────────────────────
export function useTeam(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: adminKeys.team(params),
    queryFn: () => adminApi.team(params),
  });
}

export function useChangeRole() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => adminApi.changeRole(id, role),
    onSuccess: invalidate,
  });
}

export function useAddAssignment() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ userId, branchId }: { userId: string; branchId: string }) =>
      adminApi.addAssignment(userId, branchId),
    onSuccess: invalidate,
  });
}

export function useRemoveAssignment() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ userId, branchId }: { userId: string; branchId: string }) =>
      adminApi.removeAssignment(userId, branchId),
    onSuccess: invalidate,
  });
}

// ── Moderation ───────────────────────────────────────────────
export function useAdminReviews(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: adminKeys.reviews(params),
    queryFn: () => adminApi.reviews(params),
  });
}

export function useModerateReview() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, approved }: { id: string; approved: boolean }) =>
      adminApi.moderateReview(id, approved),
    onSuccess: invalidate,
  });
}

export function useContactMessages(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: adminKeys.messages(params),
    queryFn: () => adminApi.messages(params),
  });
}

export function useArchiveMessage() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      adminApi.archiveMessage(id, archived),
    onSuccess: invalidate,
  });
}

export function useSubscribers(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: adminKeys.subscribers(params),
    queryFn: () => adminApi.subscribers(params),
  });
}

export function useAdminJournal(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: adminKeys.journal(params),
    queryFn: () => adminApi.journal(params),
  });
}

export function useJournalPost(id: string | null) {
  return useQuery({
    queryKey: adminKeys.journalPost(id ?? ''),
    queryFn: () => adminApi.journalPost(id as string),
    enabled: !!id,
  });
}

export function useSaveJournal() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: Record<string, unknown> }) =>
      id ? adminApi.updateJournal(id, payload) : adminApi.createJournal(payload),
    onSuccess: invalidate,
  });
}

export function useDeleteJournal() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteJournal(id),
    onSuccess: invalidate,
  });
}

// ── Reports / audit ──────────────────────────────────────────
export function useAdminReport(from: string, to: string, branchId?: string) {
  return useQuery({
    queryKey: adminKeys.report(from, to, branchId),
    queryFn: () => adminApi.report(from, to, branchId),
  });
}

export function useAuditLog(params: Record<string, string | number | undefined>) {
  return useQuery({
    queryKey: adminKeys.audit(params),
    queryFn: () => adminApi.audit(params),
  });
}
