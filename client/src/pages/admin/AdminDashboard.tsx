import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAdminContext } from '@/components/admin/AdminShell';
import { useAdminOverview, adminKeys } from '@/hooks/useAdmin';
import {
  AdminEmpty,
  Badge,
  PageHeader,
  StatCard,
  TableSkeleton,
} from '@/components/admin/AdminKit';
import { formatMoney, formatTime, STATUS_TONES } from '@/lib/adminFormat';
import { SEO } from '@/components/ui/SEO';

export default function AdminDashboard() {
  const { branchId, isSuper, role } = useAdminContext();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useAdminOverview(branchId || undefined);

  // Realtime: refresh the board when an order is created or changes status.
  useEffect(() => {
    const channel = supabase
      .channel('admin-overview-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          queryClient.invalidateQueries({ queryKey: adminKeys.all });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return (
    <>
      <SEO title="Overview — Admin" noIndex />
      <PageHeader
        eyebrow={role === 'staff' ? 'Your shift' : 'Today at a glance'}
        title="Overview"
        description={
          data
            ? `${data.date} · ${isSuper && !branchId ? 'all branches' : 'selected branch'}`
            : 'Live bakery numbers for today.'
        }
        actions={
          <Link
            to="/admin/orders"
            className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-medium text-cream-50 hover:bg-brown-700 dark:bg-gold-500 dark:text-brown-900"
          >
            Open orders
          </Link>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : isError ? (
        <AdminEmpty
          title="Could not load the overview"
          description={error instanceof Error ? error.message : 'Please try again.'}
        />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <StatCard label="Orders today" value={data.stats.ordersToday} />
            <StatCard label="Revenue" value={formatMoney(data.stats.revenueToday)} accent />
            <StatCard label="Pending" value={data.stats.pendingCount} note="awaiting confirmation" />
            <StatCard
              label="Low stock"
              value={data.stats.lowStockCount}
              note="3 or fewer left"
            />
            <StatCard label="Active" value={data.stats.activeCount} note="not collected or cancelled" />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="mb-4 flex items-baseline justify-between gap-2">
                <h2 className="font-display text-lg">Orders by hour</h2>
                <span className="text-2xs uppercase tracking-widest text-text-muted">
                  placed today
                </span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.ordersByHour} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="orders-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e9b923" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="#e9b923" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(154,122,93,0.25)" vertical={false} />
                    <XAxis
                      dataKey="hour"
                      interval={3}
                      tick={{ fontSize: 11, fill: '#9a7a5d' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#9a7a5d' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: '#28170f',
                        border: 'none',
                        borderRadius: 12,
                        fontSize: 12,
                        color: '#fbf7ef',
                      }}
                      labelStyle={{ color: '#f6df92' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="orders"
                      stroke="#e9b923"
                      strokeWidth={2}
                      fill="url(#orders-fill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <h2 className="mb-3 font-display text-lg">Next pickups</h2>
              {data.nextPickups.length === 0 ? (
                <p className="py-6 text-sm text-text-muted">Nothing scheduled yet.</p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {data.nextPickups.slice(0, 6).map((order) => (
                    <li key={order.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {order.profiles?.full_name ?? 'Guest'}
                        </p>
                        <p className="text-2xs text-text-muted">
                          #{order.id.slice(0, 6).toUpperCase()} ·{' '}
                          {order.branches?.name?.replace('Golden Crust – ', '') ?? '—'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm tabular-nums">{formatTime(order.pickup_time)}</p>
                        <Badge tone={STATUS_TONES[order.status]}>{order.status}</Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg">Low stock</h2>
              <Link to="/admin/inventory" className="text-xs font-medium text-accent hover:underline">
                Manage daily bake →
              </Link>
            </div>
            {data.lowStock.length === 0 ? (
              <p className="py-4 text-sm text-text-muted">Every item is comfortably stocked.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {data.lowStock.map((row) => (
                  <li
                    key={row.id}
                    className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm"
                  >
                    <span className="truncate">
                      {row.products?.name ?? 'Unknown product'}
                      <span className="ml-2 text-2xs text-text-muted">
                        {row.branches?.name?.replace('Golden Crust – ', '') ?? ''}
                      </span>
                    </span>
                    <span
                      className={
                        row.qty_left === 0
                          ? 'rounded-full bg-red-100 px-2 py-0.5 text-2xs font-semibold text-red-700 dark:bg-red-400/15 dark:text-red-200'
                          : 'rounded-full bg-amber-100 px-2 py-0.5 text-2xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-200'
                      }
                    >
                      {row.qty_left} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
