/**
 * In-memory Supabase stand-in for admin API tests.
 *
 * Supports the subset of the PostgREST builder the admin services use:
 * select/insert/update/upsert/delete plus eq/neq/in/is/not/gte/lte/ilike,
 * order/range/limit, single/maybeSingle and exact counts.
 *
 * Rows are plain objects, so tests can include the nested shapes the
 * services select (profiles, branches, products, …).
 */
import { randomUUID } from 'node:crypto';

export type Row = Record<string, unknown>;

export interface MockDatabase {
  tables: Record<string, Row[]>;
  rpcCalls: Array<{ fn: string; args: Row }>;
  uploads: Array<{ path: string; contentType?: string }>;
}

const AUTH_TOKENS: Record<string, string> = {
  'token-admin': 'd0000000-0000-4000-8000-000000000001',
  'token-customer': 'a0000000-0000-4000-8000-000000000001',
  'token-manager': 'c0000000-0000-4000-8000-000000000001',
  'token-staff-1': 'b0000000-0000-4000-8000-000000000001',
  'token-staff-2': 'b0000000-0000-4000-8000-000000000002',
  'token-manager-2': 'c0000000-0000-4000-8000-000000000002',
};

export function createMockDatabase(): MockDatabase {
  return { tables: {}, rpcCalls: [], uploads: [] };
}

function matches(row: Row, filters: Array<(row: Row) => boolean>): boolean {
  return filters.every((fn) => fn(row));
}

export function createSupabaseMock(db: MockDatabase) {
  type State = {
    action: 'select' | 'insert' | 'update' | 'upsert' | 'delete';
    payload: unknown;
    filters: Array<(row: Row) => boolean>;
    orderBy: Array<[string, boolean]>;
    range: [number, number] | null;
    limit: number | null;
    single: boolean;
    maybe: boolean;
    head: boolean;
    count: boolean;
  };

  function builder(table: string) {
    const state: State = {
      action: 'select',
      payload: null,
      filters: [],
      orderBy: [],
      range: null,
      limit: null,
      single: false,
      maybe: false,
      head: false,
      count: false,
    };

    const rowsOf = (): Row[] => {
      if (!db.tables[table]) db.tables[table] = [];
      return db.tables[table];
    };

    function execute(): { data: unknown; error: unknown; count: number | null } {
      const all = rowsOf();
      const matched = all.filter((row) => matches(row, state.filters));

      if (state.action === 'insert' || state.action === 'upsert') {
        const incoming = Array.isArray(state.payload) ? state.payload : [state.payload];
        const inserted: Row[] = [];

        for (const raw of incoming as Row[]) {
          const row: Row = {
            id: randomUUID(),
            created_at: new Date().toISOString(),
            ...(raw as Row),
          };

          if (state.action === 'upsert') {
            const keys = ['branch_id', 'product_id', 'date'];
            const existing = all.find((r) => keys.every((k) => r[k] === row[k]));
            if (existing) {
              Object.assign(existing, raw);
              inserted.push(existing);
              continue;
            }
          }

          all.push(row);
          inserted.push(row);
        }

        const data = state.single ? inserted[0] : inserted;
        return { data, error: null, count: inserted.length };
      }

      if (state.action === 'update') {
        for (const row of matched) Object.assign(row, state.payload as Row);
        if (state.head) return { data: null, error: null, count: matched.length };
        const data = state.single ? matched[0] : matched;
        return { data: data ?? null, error: null, count: matched.length };
      }

      if (state.action === 'delete') {
        db.tables[table] = all.filter((row) => !matches(row, state.filters));
        return { data: null, error: null, count: matched.length };
      }

      // select
      let data = [...matched];

      for (const [column, ascending] of [...state.orderBy].reverse()) {
        data.sort((a, b) => {
          const left = a[column] as string | number;
          const right = b[column] as string | number;
          if (left === right) return 0;
          return (left > right ? 1 : -1) * (ascending ? 1 : -1);
        });
      }

      if (state.range) data = data.slice(state.range[0], state.range[1] + 1);
      if (state.limit !== null) data = data.slice(0, state.limit);

      if (state.head) {
        return { data: null, error: null, count: matched.length };
      }

      if (state.single) {
        const row = data[0] ?? null;
        return {
          data: row,
          error: row || state.maybe ? null : { message: 'Row not found', code: 'PGRST116' },
          count: null,
        };
      }

      return {
        data,
        error: null,
        count: state.count ? matched.length : null,
      };
    }

    const api: Record<string, unknown> = {
      select(_columns?: string, options?: { count?: string; head?: boolean }) {
        if (options?.count) state.count = true;
        if (options?.head) state.head = true;
        return api;
      },
      insert(payload: unknown) {
        state.action = 'insert';
        state.payload = payload;
        return api;
      },
      update(payload: unknown) {
        state.action = 'update';
        state.payload = payload;
        return api;
      },
      upsert(payload: unknown) {
        state.action = 'upsert';
        state.payload = payload;
        return api;
      },
      delete() {
        state.action = 'delete';
        return api;
      },
      eq(column: string, value: unknown) {
        state.filters.push((row) => row[column] === value);
        return api;
      },
      neq(column: string, value: unknown) {
        state.filters.push((row) => row[column] !== value);
        return api;
      },
      in(column: string, values: unknown[]) {
        state.filters.push((row) => values.includes(row[column]));
        return api;
      },
      is(column: string, value: unknown) {
        state.filters.push((row) => (row[column] ?? null) === value);
        return api;
      },
      not(column: string, operator: string, value: unknown) {
        if (operator === 'is') {
          state.filters.push((row) => (row[column] ?? null) !== value);
        }
        return api;
      },
      gte(column: string, value: string) {
        state.filters.push((row) => String(row[column] ?? '') >= value);
        return api;
      },
      lte(column: string, value: string) {
        state.filters.push((row) => String(row[column] ?? '') <= value);
        return api;
      },
      ilike(column: string, pattern: string) {
        const needle = pattern.replace(/%/g, '').toLowerCase();
        state.filters.push((row) =>
          String(row[column] ?? '').toLowerCase().includes(needle)
        );
        return api;
      },
      order(column: string, options?: { ascending?: boolean }) {
        state.orderBy.push([column, options?.ascending !== false]);
        return api;
      },
      range(from: number, to: number) {
        state.range = [from, to];
        return api;
      },
      limit(count: number) {
        state.limit = count;
        return api;
      },
      single() {
        state.single = true;
        return api;
      },
      maybeSingle() {
        state.single = true;
        state.maybe = true;
        return api;
      },
      then(onFulfilled: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) {
        try {
          return Promise.resolve(onFulfilled(execute()));
        } catch (err) {
          return onRejected ? Promise.reject(onRejected(err)) : Promise.reject(err);
        }
      },
    };

    return api;
  }

  const client = {
    from(table: string) {
      return builder(table);
    },

    async rpc(fn: string, args: Row) {
      db.rpcCalls.push({ fn, args });

      if (fn === 'staff_cancel_order') {
        const order = (db.tables.orders ?? []).find((row) => row.id === args.p_order_id);
        if (order) order.status = 'cancelled';
      }

      if (fn === 'decrement_stock') {
        const rows = db.tables.branch_inventory ?? [];
        const row = rows.find((r) => r.id === args.p_inventory_id);
        if (!row) {
          return { data: null, error: { code: 'P0002', message: 'Inventory row not found' } };
        }
        const qty = Number(args.p_qty);
        if (Number(row.qty_left) < qty) {
          return { data: null, error: { code: 'GC002', message: 'Not enough stock available' } };
        }

        // The real RPC does this in one UPDATE under a row lock. The mock is
        // synchronous per call, so the same check-and-decrement is atomic.
        row.qty_left = Number(row.qty_left) - qty;
        if (row.qty_left === 0) row.sold_out_at = new Date().toISOString();
        return { data: { ...row }, error: null };
      }

      return { data: null, error: null };
    },

    auth: {
      async getUser(token: string) {
        const id = AUTH_TOKENS[token];
        if (!id) return { data: { user: null }, error: { message: 'invalid token' } };
        return { data: { user: { id, email: `${id}@example.test` } }, error: null };
      },
    },

    storage: {
      async createBucket() {
        return { data: null, error: { message: 'Bucket already exists' } };
      },
      from() {
        return {
          async upload(path: string, _body: Buffer, options?: { contentType?: string }) {
            db.uploads.push({ path, contentType: options?.contentType });
            return { data: { path }, error: null };
          },
          getPublicUrl(path: string) {
            return {
              data: { publicUrl: `https://storage.test/product-images/${path}` },
            };
          },
        };
      },
    },
  };

  return client;
}
