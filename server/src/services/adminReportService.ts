import { supabase } from '../lib/supabase';
import { badRequest } from './adminAccess';
import { toCsv } from './adminContentService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export interface ReportParams {
  from: string;
  to: string;
  branchIds: string[] | null;
  branchId?: string;
}

interface ReportOrderItem {
  quantity: number;
  unit_price: number;
  products?: { name?: string } | null;
}

interface ReportOrder {
  id: string;
  total: number;
  created_at: string;
  branch_id: string;
  status: string;
  branches?: { name?: string } | null;
  order_items?: ReportOrderItem[];
}

export interface SalesReport {
  from: string;
  to: string;
  totals: {
    orders: number;
    revenue: number;
    itemsSold: number;
    averageOrderValue: number;
  };
  salesByDay: Array<{ date: string; orders: number; revenue: number }>;
  salesByBranch: Array<{ branch: string; orders: number; revenue: number }>;
  salesByProduct: Array<{ product: string; units: number; revenue: number }>;
  topProducts: Array<{ product: string; units: number; revenue: number }>;
  averageSellOutMinutes: number | null;
}

function money(value: number): number {
  return Number(value.toFixed(2));
}

export async function buildReport(params: ReportParams): Promise<SalesReport> {
  if (params.from > params.to) {
    throw badRequest('`from` must be on or before `to`');
  }

  let query = db
    .from('orders')
    .select(`
      id, total, created_at, branch_id, status,
      branches ( name ),
      order_items ( quantity, unit_price, products ( name ) )
    `)
    .gte('created_at', `${params.from}T00:00:00Z`)
    .lte('created_at', `${params.to}T23:59:59Z`)
    .neq('status', 'cancelled')
    .limit(5000);

  if (params.branchId) query = query.eq('branch_id', params.branchId);
  else if (params.branchIds) query = query.in('branch_id', params.branchIds);

  const { data, error } = await query;
  if (error) throw error;

  const orders = (data ?? []) as ReportOrder[];

  const byDay = new Map<string, { orders: number; revenue: number }>();
  const byBranch = new Map<string, { orders: number; revenue: number }>();
  const byProduct = new Map<string, { units: number; revenue: number }>();
  let itemsSold = 0;

  for (const order of orders) {
    const day = order.created_at.slice(0, 10);
    const dayRow = byDay.get(day) ?? { orders: 0, revenue: 0 };
    dayRow.orders += 1;
    dayRow.revenue += Number(order.total);
    byDay.set(day, dayRow);

    const branchName = order.branches?.name ?? 'Unknown branch';
    const branchRow = byBranch.get(branchName) ?? { orders: 0, revenue: 0 };
    branchRow.orders += 1;
    branchRow.revenue += Number(order.total);
    byBranch.set(branchName, branchRow);

    for (const item of order.order_items ?? []) {
      const name = item.products?.name ?? 'Unknown product';
      const productRow = byProduct.get(name) ?? { units: 0, revenue: 0 };
      productRow.units += item.quantity;
      productRow.revenue += item.quantity * Number(item.unit_price);
      byProduct.set(name, productRow);
      itemsSold += item.quantity;
    }
  }

  const revenue = orders.reduce((sum, o) => sum + Number(o.total), 0);

  const salesByProduct = [...byProduct.entries()]
    .map(([product, row]) => ({
      product,
      units: row.units,
      revenue: money(row.revenue),
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // Average time from ready_at to sold_out_at across the range.
  let stockQuery = db
    .from('branch_inventory')
    .select('ready_at, sold_out_at, branch_id, date')
    .gte('date', params.from)
    .lte('date', params.to)
    .not('sold_out_at', 'is', null)
    .not('ready_at', 'is', null)
    .limit(5000);

  if (params.branchId) stockQuery = stockQuery.eq('branch_id', params.branchId);
  else if (params.branchIds) stockQuery = stockQuery.in('branch_id', params.branchIds);

  const { data: stockRows } = await stockQuery;

  const sellOutMinutes = ((stockRows ?? []) as Array<{ ready_at: string; sold_out_at: string }>)
    .map((row) => (new Date(row.sold_out_at).getTime() - new Date(row.ready_at).getTime()) / 60000)
    .filter((minutes) => Number.isFinite(minutes) && minutes >= 0);

  return {
    from: params.from,
    to: params.to,
    totals: {
      orders: orders.length,
      revenue: money(revenue),
      itemsSold,
      averageOrderValue: orders.length ? money(revenue / orders.length) : 0,
    },
    salesByDay: [...byDay.entries()]
      .map(([date, row]) => ({ date, orders: row.orders, revenue: money(row.revenue) }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    salesByBranch: [...byBranch.entries()]
      .map(([branch, row]) => ({ branch, orders: row.orders, revenue: money(row.revenue) }))
      .sort((a, b) => b.revenue - a.revenue),
    salesByProduct,
    topProducts: salesByProduct.slice(0, 8),
    averageSellOutMinutes:
      sellOutMinutes.length > 0
        ? Math.round(
            sellOutMinutes.reduce((sum, m) => sum + m, 0) / sellOutMinutes.length
          )
        : null,
  };
}

export function reportToCsv(report: SalesReport): string {
  const blocks: string[] = [];

  blocks.push(
    toCsv(
      ['Metric', 'Value'],
      [
        ['From', report.from],
        ['To', report.to],
        ['Orders', report.totals.orders],
        ['Revenue', report.totals.revenue],
        ['Items sold', report.totals.itemsSold],
        ['Average order value', report.totals.averageOrderValue],
        [
          'Average sell-out (minutes)',
          report.averageSellOutMinutes === null ? '' : report.averageSellOutMinutes,
        ],
      ]
    )
  );

  blocks.push(
    toCsv(
      ['Date', 'Orders', 'Revenue'],
      report.salesByDay.map((row) => [row.date, row.orders, row.revenue])
    )
  );

  blocks.push(
    toCsv(
      ['Branch', 'Orders', 'Revenue'],
      report.salesByBranch.map((row) => [row.branch, row.orders, row.revenue])
    )
  );

  blocks.push(
    toCsv(
      ['Product', 'Units', 'Revenue'],
      report.salesByProduct.map((row) => [row.product, row.units, row.revenue])
    )
  );

  return blocks.join('\n\n');
}
