import { useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { useAdminContext } from '@/components/admin/AdminShell';
import {
  useBakePlan,
  useCopyYesterday,
  useDecrementStock,
  usePlanDay,
  useSavePlan,
  useSoldOut,
} from '@/hooks/useAdmin';
import {
  AdminEmpty,
  Badge,
  PageHeader,
  TableSkeleton,
  TableShell,
  Td,
  Th,
  inputClass,
} from '@/components/admin/AdminKit';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { addDaysISO, formatDay, todayISO } from '@/lib/adminFormat';

interface Draft {
  qty: number;
  time: string;
}

function timeFromIso(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toISOString().slice(11, 16);
}

export default function AdminInventory() {
  const { activeBranchId, canManage, branches, branchId } = useAdminContext();
  const { toast } = useToast();

  const [date, setDate] = useState(todayISO());
  const [draft, setDraft] = useState<Record<string, Draft>>({});
  const [dirty, setDirty] = useState(false);

  const branch = branches.find((b) => b.id === (branchId || activeBranchId));
  const branchForPlan = branchId || activeBranchId;

  const { data, isLoading, isError, error } = useBakePlan(branchForPlan, date);
  const savePlan = useSavePlan();
  const decrement = useDecrementStock();
  const soldOut = useSoldOut();
  const copyYesterday = useCopyYesterday();
  const planDay = usePlanDay();

  // Re-seed the editable draft whenever the fetched plan changes.
  useEffect(() => {
    if (!data) return;
    const next: Record<string, Draft> = {};
    for (const item of data.items) {
      next[item.product_id] = {
        qty: item.qty_baked,
        time: timeFromIso(item.ready_at),
      };
    }
    setDraft(next);
    setDirty(false);
  }, [data]);

  const totals = useMemo(() => {
    const items = data?.items ?? [];
    const baked = items.reduce((sum, item) => sum + (draft[item.product_id]?.qty ?? item.qty_baked), 0);
    const left = items.reduce((sum, item) => sum + item.qty_left, 0);
    const soldOutCount = items.filter((item) => item.sold_out_at).length;
    return { baked, left, soldOutCount };
  }, [data, draft]);

  async function handleSave() {
    if (!data) return;
    const items = data.items.map((item) => ({
      product_id: item.product_id,
      qty_baked: Math.max(0, Number(draft[item.product_id]?.qty ?? item.qty_baked) || 0),
      ready_at: draft[item.product_id]?.time
        ? new Date(`${date}T${draft[item.product_id].time}:00`).toISOString()
        : null,
    }));

    try {
      await savePlan.mutateAsync({ branch_id: data.branch_id, date, items });
      toast('Bake plan saved', 'success');
      setDirty(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save the plan', 'error');
    }
  }

  async function handleDecrement(itemId: string) {
    try {
      await decrement.mutateAsync({ id: itemId, qty: 1 });
      toast('One item marked sold', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update stock', 'error');
    }
  }

  async function handleSoldOut(itemId: string, next: boolean) {
    try {
      await soldOut.mutateAsync({ id: itemId, soldOut: next });
      toast(next ? 'Marked sold out' : 'Back on sale', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update the item', 'error');
    }
  }

  async function handleCopy() {
    try {
      const result = await copyYesterday.mutateAsync({ branchId: branchForPlan, date });
      toast(`Copied ${result.data.copied} rows from the previous day`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Nothing to copy', 'error');
    }
  }

  async function handlePlanTomorrow() {
    const tomorrow = addDaysISO(date, 1);
    try {
      await planDay.mutateAsync({ branchId: branchForPlan, date: tomorrow });
      setDate(tomorrow);
      toast('Tomorrow’s plan is ready to fill in', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not create the plan', 'error');
    }
  }

  return (
    <>
      <SEO title="Daily bake — Admin" noIndex />
      <PageHeader
        eyebrow={branch?.name?.replace('Golden Crust – ', '') ?? 'Branch'}
        title="Daily bake"
        description="Set what comes out of the oven, when it is ready, and how much is left."
        actions={
          canManage ? (
            <>
              <button
                type="button"
                onClick={handleCopy}
                disabled={copyYesterday.isPending}
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary hover:border-accent disabled:opacity-50"
              >
                Copy yesterday
              </button>
              <button
                type="button"
                onClick={handlePlanTomorrow}
                disabled={planDay.isPending}
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary hover:border-accent disabled:opacity-50"
              >
                Plan tomorrow
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={savePlan.isPending || !dirty}
                className="rounded-lg bg-brown-900 px-4 py-2 text-xs font-semibold text-cream-50 hover:bg-brown-700 disabled:opacity-50 dark:bg-gold-500 dark:text-brown-900"
              >
                {savePlan.isPending ? 'Saving…' : 'Save plan'}
              </button>
            </>
          ) : (
            <span className="rounded-lg bg-cream-100 px-3 py-2 text-2xs text-text-muted dark:bg-brown-800">
              Staff can sell stock; a manager edits the plan.
            </span>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div>
          <label htmlFor="bake-date" className="sr-only">
            Bake date
          </label>
          <input
            id="bake-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={clsx(inputClass, 'w-auto')}
          />
        </div>
        <span className="text-sm text-text-muted">{formatDay(date)}</span>
        <div className="ml-auto flex gap-3 text-xs text-text-muted">
          <span>
            Baked <strong className="tabular-nums text-text-primary">{totals.baked}</strong>
          </span>
          <span>
            Left <strong className="tabular-nums text-text-primary">{totals.left}</strong>
          </span>
          <span>
            Sold out{' '}
            <strong className="tabular-nums text-text-primary">{totals.soldOutCount}</strong>
          </span>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={10} cols={5} />
      ) : isError ? (
        <AdminEmpty
          title="Could not load the bake plan"
          description={error instanceof Error ? error.message : 'Try a different branch.'}
        />
      ) : !data || data.items.length === 0 ? (
        <AdminEmpty
          title="No products on this plan"
          description="Add products first, or use “Plan tomorrow” to create the grid."
        />
      ) : (
        <TableShell>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Baked</Th>
              <Th>Ready at</Th>
              <Th>Left</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => {
              const value = draft[item.product_id] ?? {
                qty: item.qty_baked,
                time: timeFromIso(item.ready_at),
              };
              const isSoldOut = !!item.sold_out_at;

              return (
                <tr key={item.product_id} className="hover:bg-cream-50 dark:hover:bg-brown-800/50">
                  <Td>
                    <span className="font-medium">{item.products.name}</span>
                    <span className="ml-2 text-2xs text-text-muted">
                      {item.products.is_vegan ? 'vegan' : ''}
                    </span>
                  </Td>
                  <Td>
                    {canManage ? (
                      <input
                        type="number"
                        min={0}
                        aria-label={`Quantity baked for ${item.products.name}`}
                        value={value.qty}
                        onChange={(event) => {
                          setDraft((prev) => ({
                            ...prev,
                            [item.product_id]: {
                              ...value,
                              qty: Number(event.target.value),
                            },
                          }));
                          setDirty(true);
                        }}
                        className="h-9 w-20 rounded-lg border border-border bg-surface px-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/60"
                      />
                    ) : (
                      <span className="tabular-nums">{value.qty}</span>
                    )}
                  </Td>
                  <Td>
                    {canManage ? (
                      <input
                        type="time"
                        aria-label={`Ready time for ${item.products.name}`}
                        value={value.time}
                        onChange={(event) => {
                          setDraft((prev) => ({
                            ...prev,
                            [item.product_id]: { ...value, time: event.target.value },
                          }));
                          setDirty(true);
                        }}
                        className="h-9 rounded-lg border border-border bg-surface px-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/60"
                      />
                    ) : (
                      <span className="tabular-nums">{value.time || '—'}</span>
                    )}
                  </Td>
                  <Td className="tabular-nums font-semibold">{item.qty_left}</Td>
                  <Td>
                    {isSoldOut ? (
                      <Badge tone="bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-200">
                        Sold out
                      </Badge>
                    ) : item.qty_left === 0 ? (
                      <Badge tone="bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">
                        Empty
                      </Badge>
                    ) : (
                      <Badge tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                        On sale
                      </Badge>
                    )}
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => item.id && handleDecrement(item.id)}
                        disabled={!item.id || item.qty_left === 0 || decrement.isPending}
                        className="rounded-lg border border-border px-2.5 py-1.5 text-2xs font-semibold text-text-secondary hover:border-accent disabled:opacity-40"
                      >
                        −1 sold
                      </button>
                      {canManage && item.id && (
                        <button
                          type="button"
                          onClick={() => handleSoldOut(item.id as string, !isSoldOut)}
                          disabled={soldOut.isPending}
                          className="rounded-lg border border-border px-2.5 py-1.5 text-2xs font-semibold text-text-secondary hover:border-accent disabled:opacity-40"
                        >
                          {isSoldOut ? 'Reopen' : 'Sold out'}
                        </button>
                      )}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      )}

      <p className="mt-3 text-2xs text-text-muted">
        Every plan edit, sale and sold-out toggle is written to the audit log.
        {dirty ? ' Unsaved changes — remember to save the plan.' : ''}
      </p>
    </>
  );
}
