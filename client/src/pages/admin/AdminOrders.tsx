import { useState, useEffect } from 'react';
import { useStaffOrders, useAdvanceOrderStatus } from '@/hooks/useOrders';
import { useBranches } from '@/hooks/useBranches';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Order, Branch } from '@/types/api';

const STATUS_STYLES: Record<string, string> = {
  pending:   'bg-amber-100  text-amber-800',
  confirmed: 'bg-blue-100   text-blue-800',
  ready:     'bg-emerald-100 text-emerald-800',
  collected: 'bg-cream-200  text-text-muted',
  cancelled: 'bg-red-100    text-red-700',
};

const NEXT_STATUS: Record<string, string | null> = {
  pending:   'confirmed',
  confirmed: 'ready',
  ready:     'collected',
  collected: null,
  cancelled: null,
};

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Confirm',
  ready:     'Mark ready',
  collected: 'Mark collected',
};

export default function AdminOrders() {
  const { toast } = useToast();
  const { data: branches = [] } = useBranches();
  const advance = useAdvanceOrderStatus();

  // Filters
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter,   setDateFilter]   = useState('');
  const [newOrderIds,  setNewOrderIds]  = useState<Set<string>>(new Set());

  const { data: orders = [], isLoading, refetch } = useStaffOrders({
    branch: branchFilter || undefined,
    status: statusFilter || undefined,
    date:   dateFilter   || undefined,
  });

  // Realtime new-order highlight
  useEffect(() => {
    const channel = supabase
      .channel('admin-new-orders')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'orders',
      }, (payload) => {
        const id = (payload.new as { id: string }).id;
        setNewOrderIds((prev) => new Set([...prev, id]));
        toast('New order received!', 'info');
        refetch();
        setTimeout(() => {
          setNewOrderIds((prev) => { const next = new Set(prev); next.delete(id); return next; });
        }, 8000);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [toast, refetch]);

  async function handleAdvance(orderId: string, nextStatus: string) {
    try {
      await advance.mutateAsync({ orderId, status: nextStatus });
      toast(`Status → ${nextStatus}`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  }

  return (
    <PageTransition>
      <SEO title="Orders — Admin" noIndex />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <SectionHeader eyebrow="Staff view" title="Orders" className="mb-8" />

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-8">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            aria-label="Filter by branch"
          >
            <option value="">All branches</option>
            {(branches as Branch[]).map((b) => (
              <option key={b.id} value={b.id}>{b.name.replace('Golden Crust – ', '')}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {['pending', 'confirmed', 'ready', 'collected', 'cancelled'].map((s) => (
              <option key={s} value={s} className="capitalize">{s}</option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            aria-label="Filter by date"
          />
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState title="No orders" description="No orders match the current filters." icon="📋" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-sm font-sans">
              <thead className="bg-cream-100 dark:bg-brown-800 border-b border-border">
                <tr>
                  {['Order', 'Customer', 'Branch', 'Pickup', 'Items', 'Total', 'Status', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(orders as Order[]).map((order) => {
                  const isNew = newOrderIds.has(order.id);
                  const nextStatus = NEXT_STATUS[order.status];
                  const customer = (order as unknown as { profiles?: { full_name?: string } }).profiles;
                  return (
                    <tr
                      key={order.id}
                      className={`bg-surface transition-colors ${isNew ? 'bg-gold-300/10 animate-pulse-gold' : 'hover:bg-cream-50 dark:hover:bg-brown-800'}`}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-text-muted">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="px-4 py-3 text-text-secondary">
                        {customer?.full_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-text-secondary">
                        {(order.branches as { name?: string } | null)?.name?.replace('Golden Crust – ', '') ?? '—'}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-text-secondary">
                        {order.pickup_time
                          ? new Date(order.pickup_time).toLocaleString('en-GB', {
                              day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                            })
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-text-muted">
                        {order.order_items?.length ?? 0} item{order.order_items?.length !== 1 ? 's' : ''}
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold">
                        £{order.total.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[order.status] ?? ''}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {nextStatus && (
                          <button
                            onClick={() => handleAdvance(order.id, nextStatus)}
                            disabled={advance.isPending}
                            className="px-3 py-1.5 text-xs font-medium bg-accent text-cream-50 rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50"
                          >
                            {STATUS_LABELS[nextStatus] ?? nextStatus}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
