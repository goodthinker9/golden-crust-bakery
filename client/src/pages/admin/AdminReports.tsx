import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdminContext } from '@/components/admin/AdminShell';
import { useAdminReport } from '@/hooks/useAdmin';
import {
  AdminEmpty,
  PageHeader,
  StatCard,
  TableSkeleton,
  TableShell,
  Td,
  Th,
  inputClass,
} from '@/components/admin/AdminKit';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { addDaysISO, formatDay, formatMoney, todayISO } from '@/lib/adminFormat';
import { downloadCsv, qs } from '@/lib/adminApi';

export default function AdminReports() {
  const { branchId } = useAdminContext();
  const { toast } = useToast();

  const [from, setFrom] = useState(addDaysISO(todayISO(), -29));
  const [to, setTo] = useState(todayISO());

  const { data, isLoading, isError, error } = useAdminReport(from, to, branchId || undefined);

  async function exportCsv() {
    try {
      await downloadCsv(
        `/api/admin/reports.csv${qs({ from, to, branch_id: branchId || undefined })}`,
        `sales-${from}-to-${to}.csv`
      );
      toast('Report exported', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Export failed', 'error');
    }
  }

  return (
    <>
      <SEO title="Reports — Admin" noIndex />
      <PageHeader
        eyebrow="Insight"
        title="Reports"
        description="Sales by day, branch and product, plus how quickly the day sells out."
        actions={
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-accent"
          >
            Export CSV
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <label className="text-xs">
          <span className="mb-1 block font-semibold uppercase tracking-wider text-text-muted">
            From
          </span>
          <input
            type="date"
            value={from}
            max={to}
            onChange={(event) => setFrom(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="text-xs">
          <span className="mb-1 block font-semibold uppercase tracking-wider text-text-muted">
            To
          </span>
          <input
            type="date"
            value={to}
            min={from}
            max={todayISO()}
            onChange={(event) => setTo(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : isError ? (
        <AdminEmpty
          title="Could not build the report"
          description={error instanceof Error ? error.message : 'Check the date range.'}
        />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Orders" value={data.totals.orders} />
            <StatCard label="Revenue" value={formatMoney(data.totals.revenue)} accent />
            <StatCard label="Items sold" value={data.totals.itemsSold} />
            <StatCard
              label="Average order"
              value={formatMoney(data.totals.averageOrderValue)}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
            <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <h2 className="mb-4 font-display text-lg">Sales by day</h2>
              {data.salesByDay.length === 0 ? (
                <p className="py-8 text-sm text-text-muted">No sales in this range.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.salesByDay} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(154,122,93,0.25)" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(value: string) => formatDay(value).slice(4)}
                        tick={{ fontSize: 10, fill: '#9a7a5d' }}
                        axisLine={false}
                        tickLine={false}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#9a7a5d' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value) => formatMoney(Number(value ?? 0))}
                        contentStyle={{
                          background: '#28170f',
                          border: 'none',
                          borderRadius: 12,
                          fontSize: 12,
                          color: '#fbf7ef',
                        }}
                        labelFormatter={(label) => formatDay(String(label ?? ''))}
                      />
                      <Bar dataKey="revenue" fill="#e9b923" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <h2 className="mb-1 font-display text-lg">Average sell-out time</h2>
              <p className="text-3xl font-display tabular-nums text-text-primary">
                {data.averageSellOutMinutes === null
                  ? '—'
                  : `${data.averageSellOutMinutes} min`}
              </p>
              <p className="mt-1 text-xs text-text-muted">
                From ready-at to sold-out across the selected range.
              </p>

              <h3 className="mt-6 mb-2 text-2xs font-semibold uppercase tracking-widest text-text-muted">
                By branch
              </h3>
              <ul className="divide-y divide-border/70 text-sm">
                {data.salesByBranch.map((row) => (
                  <li key={row.branch} className="flex justify-between gap-2 py-2">
                    <span className="truncate">
                      {row.branch.replace('Golden Crust – ', '')}
                      <span className="ml-2 text-2xs text-text-muted">{row.orders} orders</span>
                    </span>
                    <span className="tabular-nums">{formatMoney(row.revenue)}</span>
                  </li>
                ))}
                {data.salesByBranch.length === 0 && (
                  <li className="py-2 text-text-muted">No data</li>
                )}
              </ul>
            </section>
          </div>

          <section>
            <h2 className="mb-3 font-display text-lg">Top products</h2>
            {data.topProducts.length === 0 ? (
              <AdminEmpty title="No product sales" description="Nothing sold in this range." />
            ) : (
              <TableShell>
                <thead>
                  <tr>
                    <Th>Product</Th>
                    <Th>Units</Th>
                    <Th>Revenue</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.topProducts.map((row) => (
                    <tr key={row.product}>
                      <Td className="font-medium">{row.product}</Td>
                      <Td className="tabular-nums">{row.units}</Td>
                      <Td className="tabular-nums font-semibold">{formatMoney(row.revenue)}</Td>
                    </tr>
                  ))}
                </tbody>
              </TableShell>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
