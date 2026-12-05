import { useState } from 'react';
import { clsx } from 'clsx';
import { useAdminContext } from '@/components/admin/AdminShell';
import {
  useAdminOrder,
  useAdminOrders,
  useCancelAdminOrder,
  useSetOrderStatus,
} from '@/hooks/useAdmin';
import {
  AdminEmpty,
  Badge,
  ConfirmDialog,
  PageHeader,
  Pagination,
  TableSkeleton,
  TableShell,
  Td,
  Th,
  inputClass,
  selectClass,
} from '@/components/admin/AdminKit';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import {
  formatDateTime,
  formatMoney,
  formatTime,
  STATUS_TONES,
} from '@/lib/adminFormat';
import type { AdminOrder } from '@/lib/adminApi';
import type { OrderStatus } from '@/types/api';

const STATUS_LABEL: Record<string, string> = {
  confirmed: 'Confirm',
  ready: 'Mark ready',
  collected: 'Mark collected',
  cancelled: 'Cancel order',
};

function TicketButton({ order }: { order: AdminOrder }) {
  function print() {
    const win = window.open('', '_blank', 'width=420,height=640');
    if (!win) return;

    const rows = (order.order_items ?? [])
      .map(
        (item) =>
          `<tr><td>${item.quantity} × ${item.products?.name ?? 'Item'}</td>
           <td style="text-align:right">${formatMoney(item.unit_price * item.quantity)}</td></tr>`
      )
      .join('');

    win.document.write(`<!doctype html><html><head><title>Ticket ${order.id.slice(0, 8)}</title>
      <style>
        body{font-family:ui-monospace,monospace;padding:24px;color:#111;max-width:340px}
        h1{font-size:16px;margin:0 0 4px} .muted{color:#666;font-size:12px}
        table{width:100%;border-collapse:collapse;margin:16px 0;font-size:13px}
        td{padding:4px 0;border-bottom:1px dashed #ddd}
        .total{font-weight:700;font-size:15px;border-top:2px solid #111}
        hr{border:none;border-top:1px dashed #999;margin:12px 0}
      </style></head><body>
      <h1>Golden Crust</h1>
      <div class="muted">${order.branches?.name ?? ''}</div>
      <hr/>
      <div><strong>#${order.id.slice(0, 8).toUpperCase()}</strong></div>
      <div class="muted">${order.profiles?.full_name ?? 'Guest'}${order.profiles?.phone ? ` · ${order.profiles.phone}` : ''}</div>
      <div class="muted">Pickup ${formatDateTime(order.pickup_time)}</div>
      <div class="muted">Type ${order.type} · Status ${order.status}</div>
      <table>${rows}
        <tr class="total"><td>Total</td><td style="text-align:right">${formatMoney(order.total)}</td></tr>
      </table>
      ${order.notes ? `<div class="muted">Notes: ${order.notes}</div>` : ''}
      <hr/><div class="muted">Thank you — baked fresh today.</div>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  }

  return (
    <button
      type="button"
      onClick={print}
      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-text-secondary hover:border-accent"
    >
      Print ticket
    </button>
  );
}

export default function AdminOrders() {
  const { branchId, isSuper } = useAdminContext();
  const { toast } = useToast();

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [date, setDate] = useState('');
  const [search, setSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sort, setSort] = useState<'created_at' | 'pickup_time' | 'total'>('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [selected, setSelected] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);

  const params = {
    branch_id: branchId || undefined,
    status: status || undefined,
    type: type || undefined,
    date: date || undefined,
    q: searchTerm || undefined,
    sort,
    order,
    page,
    pageSize: 20,
  };

  const { data, isLoading } = useAdminOrders(params);
  const detail = useAdminOrder(selected);
  const updateStatus = useSetOrderStatus();
  const cancel = useCancelAdminOrder();

  const orders = data?.data ?? [];
  const active = detail.data;

  function toggleSort(column: 'pickup_time' | 'total') {
    if (sort === column) setOrder(order === 'asc' ? 'desc' : 'asc');
    else {
      setSort(column);
      setOrder(column === 'total' ? 'desc' : 'asc');
    }
    setPage(1);
  }

  async function advance(target: AdminOrder, next: OrderStatus) {
    try {
      await updateStatus.mutateAsync({ id: target.id, status: next });
      toast(`Order #${target.id.slice(0, 6).toUpperCase()} → ${next}`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update the order', 'error');
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    try {
      await cancel.mutateAsync(cancelTarget);
      toast('Order cancelled and stock restored', 'success');
      setCancelTarget(null);
      setSelected(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not cancel the order', 'error');
    }
  }

  return (
    <>
      <SEO title="Orders — Admin" noIndex />
      <PageHeader
        eyebrow="Operations"
        title="Orders"
        description={
          isSuper
            ? 'Every branch, newest first. Filter by status, date, type or customer.'
            : 'Orders for your branch. Advance them as customers collect.'
        }
      />

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <form
          className="flex-1 min-w-[200px]"
          onSubmit={(event) => {
            event.preventDefault();
            setSearchTerm(search);
            setPage(1);
          }}
        >
          <label className="sr-only" htmlFor="order-search">
            Search orders
          </label>
          <input
            id="order-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by customer name or order id…"
            className={inputClass}
          />
        </form>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className={clsx(selectClass, 'w-auto')}
        >
          <option value="">All statuses</option>
          {['pending', 'confirmed', 'ready', 'collected', 'cancelled'].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by type"
          value={type}
          onChange={(event) => {
            setType(event.target.value);
            setPage(1);
          }}
          className={clsx(selectClass, 'w-auto')}
        >
          <option value="">All types</option>
          <option value="preorder">Preorder</option>
          <option value="cake">Cake</option>
          <option value="catering">Catering</option>
        </select>

        <div>
          <label className="sr-only" htmlFor="order-date">
            Filter by pickup date
          </label>
          <input
            id="order-date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setPage(1);
            }}
            className={clsx(inputClass, 'w-auto')}
          />
        </div>

        {(searchTerm || status || type || date) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSearchTerm('');
              setStatus('');
              setType('');
              setDate('');
              setPage(1);
            }}
            className="h-10 rounded-lg px-3 text-xs font-medium text-text-muted hover:text-text-primary"
          >
            Clear filters
          </button>
        )}
      </div>

      {isLoading ? (
        <TableSkeleton rows={8} cols={7} />
      ) : orders.length === 0 ? (
        <AdminEmpty
          title="No orders match"
          description="Try widening the date range or clearing the filters."
        />
      ) : (
        <>
          <TableShell>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Branch</Th>
                <Th onClick={() => toggleSort('pickup_time')}>
                  Pickup {sort === 'pickup_time' ? (order === 'asc' ? '↑' : '↓') : ''}
                </Th>
                <Th>Items</Th>
                <Th onClick={() => toggleSort('total')}>
                  Total {sort === 'total' ? (order === 'asc' ? '↑' : '↓') : ''}
                </Th>
                <Th>Status</Th>
                <Th>Next</Th>
              </tr>
            </thead>
            <tbody>
              {orders.map((row) => (
                <tr
                  key={row.id}
                  className="cursor-pointer transition-colors hover:bg-cream-50 dark:hover:bg-brown-800/60"
                  onClick={() => setSelected(row.id)}
                >
                  <Td className="font-mono text-xs">
                    #{row.id.slice(0, 8).toUpperCase()}
                    <span className="ml-1.5 rounded bg-cream-100 px-1 py-0.5 text-2xs uppercase text-text-muted dark:bg-brown-700">
                      {row.type}
                    </span>
                  </Td>
                  <Td className="max-w-[10rem] truncate">{row.profiles?.full_name ?? 'Guest'}</Td>
                  <Td className="text-text-muted">
                    {row.branches?.name?.replace('Golden Crust – ', '') ?? '—'}
                  </Td>
                  <Td className="whitespace-nowrap tabular-nums">
                    {formatDateTime(row.pickup_time)}
                  </Td>
                  <Td className="text-text-muted">{row.order_items?.length ?? 0}</Td>
                  <Td className="tabular-nums font-semibold">{formatMoney(row.total)}</Td>
                  <Td>
                    <Badge tone={STATUS_TONES[row.status]}>{row.status}</Badge>
                  </Td>
                  <Td>
                    {row.allowed_next.filter((s) => s !== 'cancelled').length > 0 ? (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          const next = row.allowed_next.find((s) => s !== 'cancelled');
                          if (next) advance(row, next as OrderStatus);
                        }}
                        className="rounded-lg bg-brown-900 px-2.5 py-1.5 text-2xs font-semibold text-cream-50 hover:bg-brown-700 dark:bg-gold-500 dark:text-brown-900"
                      >
                        {STATUS_LABEL[
                          row.allowed_next.find((s) => s !== 'cancelled') ?? ''
                        ] ?? 'Advance'}
                      </button>
                    ) : (
                      <span className="text-2xs text-text-muted">—</span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>

          <Pagination
            page={data?.page ?? 1}
            pageSize={data?.pageSize ?? 20}
            total={data?.total ?? 0}
            onChange={setPage}
          />
        </>
      )}

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <button
            type="button"
            aria-label="Close order detail"
            className="absolute inset-0 bg-brown-900/50 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          />
          <aside
            className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-border bg-surface shadow-2xl"
            aria-label="Order detail"
          >
            <div className="flex items-start justify-between border-b border-border p-4">
              <div>
                <p className="text-2xs uppercase tracking-widest text-text-muted">Order</p>
                <h2 className="font-display text-xl">
                  #{selected.slice(0, 8).toUpperCase()}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-text-muted hover:bg-cream-100 dark:hover:bg-brown-800"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {detail.isLoading ? (
              <div className="p-4">
                <TableSkeleton rows={5} cols={2} />
              </div>
            ) : active ? (
              <>
                <div className="flex-1 space-y-4 p-4 text-sm">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={STATUS_TONES[active.status]}>{active.status}</Badge>
                    <Badge>{active.type}</Badge>
                  </div>

                  <dl className="grid grid-cols-2 gap-3">
                    <div>
                      <dt className="text-2xs uppercase tracking-widest text-text-muted">Customer</dt>
                      <dd>{active.profiles?.full_name ?? 'Guest'}</dd>
                    </div>
                    <div>
                      <dt className="text-2xs uppercase tracking-widest text-text-muted">Phone</dt>
                      <dd>{active.profiles?.phone ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-2xs uppercase tracking-widest text-text-muted">Branch</dt>
                      <dd>{active.branches?.name ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-2xs uppercase tracking-widest text-text-muted">Pickup</dt>
                      <dd>{formatDateTime(active.pickup_time)}</dd>
                    </div>
                    <div>
                      <dt className="text-2xs uppercase tracking-widest text-text-muted">Placed</dt>
                      <dd>{formatDateTime(active.created_at)}</dd>
                    </div>
                    <div>
                      <dt className="text-2xs uppercase tracking-widest text-text-muted">Total</dt>
                      <dd className="font-semibold">{formatMoney(active.total)}</dd>
                    </div>
                  </dl>

                  <div>
                    <h3 className="mb-2 text-2xs uppercase tracking-widest text-text-muted">
                      Items
                    </h3>
                    <ul className="divide-y divide-border/70 rounded-xl border border-border">
                      {(active.order_items ?? []).map((item) => (
                        <li key={item.id} className="flex justify-between gap-2 px-3 py-2">
                          <span>
                            {item.quantity} × {item.products?.name ?? 'Item'}
                            {item.customisation && (
                              <span className="mt-0.5 block text-2xs text-text-muted">
                                {Object.entries(item.customisation)
                                  .filter(([, value]) => value)
                                  .map(([key, value]) => `${key}: ${String(value)}`)
                                  .join(' · ')}
                              </span>
                            )}
                          </span>
                          <span className="tabular-nums">
                            {formatMoney(item.unit_price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {active.notes && (
                    <div>
                      <h3 className="mb-1 text-2xs uppercase tracking-widest text-text-muted">
                        Notes
                      </h3>
                      <p className="rounded-xl bg-cream-100 p-3 text-text-secondary dark:bg-brown-800">
                        {active.notes}
                      </p>
                    </div>
                  )}

                  <div>
                    <h3 className="mb-2 text-2xs uppercase tracking-widest text-text-muted">
                      Allowed next steps
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {active.allowed_next
                        .filter((next) => next !== 'cancelled')
                        .map((next) => (
                          <button
                            key={next}
                            type="button"
                            onClick={() => advance(active, next)}
                            disabled={updateStatus.isPending}
                            className="rounded-lg bg-brown-900 px-3 py-2 text-xs font-semibold text-cream-50 hover:bg-brown-700 disabled:opacity-50 dark:bg-gold-500 dark:text-brown-900"
                          >
                            {STATUS_LABEL[next] ?? next}
                          </button>
                        ))}
                      {active.allowed_next.length === 0 && (
                        <span className="text-xs text-text-muted">No further transitions.</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-4">
                  <TicketButton order={active} />
                  {['pending', 'confirmed'].includes(active.status) && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(active.id)}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-500/40 dark:text-red-300 dark:hover:bg-red-500/10"
                    >
                      Cancel order
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="p-4">
                <AdminEmpty title="Order not found" description="It may belong to another branch." />
              </div>
            )}
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel this order?"
        description="The order is marked cancelled and preordered stock is returned to the bake plan. This cannot be undone."
        confirmLabel="Cancel order"
        destructive
        loading={cancel.isPending}
        onConfirm={confirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      <span className="sr-only" aria-live="polite">
        {orders.length} orders · last updated {formatTime(new Date().toISOString())}
      </span>
    </>
  );
}
