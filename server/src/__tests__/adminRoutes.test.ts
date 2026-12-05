/**
 * Admin API tests: the permission matrix plus the behavioural rules that
 * matter for Phase 4 (inventory edits, role changes, audit logging).
 *
 * Supabase is replaced with an in-memory PostgREST stand-in so the real
 * middleware → controller → service path runs end to end.
 */
import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';

// ── Identifiers ───────────────────────────────────────────────
const BR1 = '11111111-1111-4111-8111-111111111111';
const P1 = '33333333-3333-4333-8333-333333333331';
const CAT1 = '44444444-4444-4444-8444-444444444441';
const INV1 = '55555555-5555-4555-8555-555555555551';

const ADMIN = 'd0000000-0000-4000-8000-000000000001';
const CUSTOMER = 'a0000000-0000-4000-8000-000000000001';
const STAFF1 = 'b0000000-0000-4000-8000-000000000001';
const STAFF2 = 'b0000000-0000-4000-8000-000000000002';

const TOKEN = {
  admin: 'token-admin',
  customer: 'token-customer',
  manager: 'token-manager',
  staff1: 'token-staff-1',
  staff2: 'token-staff-2',
};

const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
const TOMORROW = new Date(Date.now() + 86_400_000).toISOString();

let orderCounter = 0;
function newOrder(branchId = BR1, status = 'pending') {
  orderCounter += 1;
  return {
    id: `e0000000-0000-4000-8000-${String(orderCounter).padStart(12, '0')}`,
    user_id: CUSTOMER,
    branch_id: branchId,
    type: 'preorder',
    status,
    total: 12.5,
    notes: null,
    pickup_time: TOMORROW,
    created_at: new Date().toISOString(),
    profiles: { id: CUSTOMER, full_name: 'Demo Customer', phone: null, role: 'customer' },
    branches: { id: branchId, name: branchId === BR1 ? 'Marylebone' : 'Shoreditch', slug: 'marylebone' },
    order_items: [
      {
        id: '66666666-6666-4666-8666-666666666661',
        quantity: 2,
        unit_price: 6.25,
        products: { id: P1, name: 'Butter Croissant' },
      },
    ],
  };
}

// ── Mock database ─────────────────────────────────────────────
const { mockDb } = vi.hoisted(() => {
  // vi.hoisted runs before module-level constants, so these are computed here.
  const TODAY_SEED = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/London',
  }).format(new Date());
  const YESTERDAY_SEED = new Date(Date.now() - 86_400_000)
    .toISOString()
    .slice(0, 10);

  const tables: Record<string, Array<Record<string, unknown>>> = {
    profiles: [
      { id: 'd0000000-0000-4000-8000-000000000001', role: 'super_admin', full_name: 'Demo Admin' },
      { id: 'a0000000-0000-4000-8000-000000000001', role: 'customer', full_name: 'Demo Customer' },
      { id: 'c0000000-0000-4000-8000-000000000001', role: 'branch_manager', full_name: 'Marylebone Manager' },
      { id: 'b0000000-0000-4000-8000-000000000001', role: 'staff', full_name: 'Marylebone Staff' },
      { id: 'b0000000-0000-4000-8000-000000000002', role: 'staff', full_name: 'Shoreditch Staff' },
      { id: 'c0000000-0000-4000-8000-000000000002', role: 'branch_manager', full_name: 'Shoreditch Manager' },
    ],
    staff_assignments: [
      { user_id: 'c0000000-0000-4000-8000-000000000001', branch_id: '11111111-1111-4111-8111-111111111111' },
      { user_id: 'b0000000-0000-4000-8000-000000000001', branch_id: '11111111-1111-4111-8111-111111111111' },
      { user_id: 'b0000000-0000-4000-8000-000000000002', branch_id: '22222222-2222-4222-8222-222222222222' },
      { user_id: 'c0000000-0000-4000-8000-000000000002', branch_id: '22222222-2222-4222-8222-222222222222' },
    ],
    branches: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Golden Crust – Marylebone',
        slug: 'marylebone',
        address: '42 Chiltern Street',
        phone: null,
        opens_at: '07:00',
        closes_at: '18:00',
        features: ['dine-in'],
        is_active: true,
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Golden Crust – Shoreditch',
        slug: 'shoreditch',
        address: '78 Redchurch Street',
        phone: null,
        opens_at: '08:00',
        closes_at: '17:00',
        features: ['takeaway'],
        is_active: true,
      },
    ],
    categories: [
      { id: '44444444-4444-4444-8444-444444444441', name: 'Pastries', slug: 'pastries', display_order: 1 },
      { id: '44444444-4444-4444-8444-444444444442', name: 'Cakes', slug: 'cakes', display_order: 2 },
    ],
    products: [
      {
        id: '33333333-3333-4333-8333-333333333331',
        category_id: '44444444-4444-4444-8444-444444444441',
        name: 'Butter Croissant',
        slug: 'butter-croissant',
        price: 4.2,
        image_url: null,
        allergens: ['gluten', 'milk'],
        tags: ['bestseller'],
        is_vegan: false,
        is_active: true,
        categories: { id: '44444444-4444-4444-8444-444444444441', name: 'Pastries', slug: 'pastries' },
        cake_options: null,
      },
      {
        id: '33333333-3333-4333-8333-333333333332',
        category_id: '44444444-4444-4444-8444-444444444442',
        name: 'Celebration Cake',
        slug: 'celebration-cake',
        price: 52,
        image_url: null,
        allergens: ['gluten'],
        tags: [],
        is_vegan: false,
        is_active: true,
        categories: { id: '44444444-4444-4444-8444-444444444442', name: 'Cakes', slug: 'cakes' },
        cake_options: { sizes: [], flavours: [], lead_time_hours: 48 },
      },
    ],
    branch_inventory: [
      {
        id: '55555555-5555-4555-8555-555555555551',
        branch_id: '11111111-1111-4111-8111-111111111111',
        product_id: '33333333-3333-4333-8333-333333333331',
        date: TODAY_SEED,
        qty_baked: 20,
        qty_left: 8,
        ready_at: `${TODAY_SEED}T06:30:00Z`,
        sold_out_at: null,
      },
      {
        id: '55555555-5555-4555-8555-555555555552',
        branch_id: '11111111-1111-4111-8111-111111111111',
        product_id: '33333333-3333-4333-8333-333333333331',
        date: YESTERDAY_SEED,
        qty_baked: 18,
        qty_left: 3,
        ready_at: `${YESTERDAY_SEED}T06:30:00Z`,
        sold_out_at: null,
      },
    ],
    product_branch_availability: [],
    orders: [],
    order_items: [],
    reviews: [],
    contact_messages: [],
    newsletter_subscribers: [],
    journal_posts: [],
    audit_log: [],
  };

  return {
    mockDb: {
      tables,
      rpcCalls: [] as Array<{ fn: string; args: Record<string, unknown> }>,
      uploads: [] as Array<{ path: string; contentType?: string }>,
    },
  };
});

vi.mock('../lib/supabase', async () => {
  const { createSupabaseMock } = await import('./helpers/adminSupabaseMock');
  return {
    supabase: createSupabaseMock(mockDb as never),
    createUserClient: vi.fn(),
  };
});

import app from '../app';

// ── Helpers ───────────────────────────────────────────────────
function seedOrder(branchId = BR1, status = 'pending') {
  const order = newOrder(branchId, status);
  mockDb.tables.orders.push(order);
  return order.id;
}

interface EndpointCase {
  name: string;
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  url: () => string;
  body?: () => unknown;
  /** Expected status for a branch_manager; super_admin defaults to 200. */
  manager: number;
  /** Expected status for staff of another branch (default 403). */
  staffOther?: number;
  /** Expected status for super_admin (default 200; creates reply 201). */
  superStatus?: number;
  prepare?: () => void;
}

const cases: EndpointCase[] = [
  {
    name: 'GET /admin/overview',
    method: 'get',
    url: () => `/api/admin/overview?branch_id=${BR1}`,
    manager: 200,
  },
  {
    name: 'GET /admin/orders',
    method: 'get',
    url: () => `/api/admin/orders?branch_id=${BR1}`,
    manager: 200,
  },
  {
    name: 'GET /admin/orders/:id',
    method: 'get',
    url: () => {
      const id = seedOrder();
      return `/api/admin/orders/${id}`;
    },
    manager: 200,
  },
  {
    name: 'PATCH /admin/orders/:id/status',
    method: 'patch',
    url: () => {
      const id = seedOrder();
      return `/api/admin/orders/${id}/status`;
    },
    body: () => ({ status: 'confirmed' }),
    manager: 200,
  },
  {
    name: 'POST /admin/orders/:id/cancel',
    method: 'post',
    url: () => {
      const id = seedOrder();
      return `/api/admin/orders/${id}/cancel`;
    },
    manager: 200,
  },
  {
    name: 'GET /admin/inventory',
    method: 'get',
    url: () => `/api/admin/inventory?branch_id=${BR1}&date=${TODAY}`,
    manager: 200,
  },
  {
    name: 'GET /admin/products',
    method: 'get',
    url: () => `/api/admin/products?branch_id=${BR1}`,
    manager: 200,
  },
  {
    name: 'GET /admin/categories',
    method: 'get',
    url: () => '/api/admin/categories',
    manager: 403,
  },
  {
    name: 'GET /admin/branches',
    method: 'get',
    url: () => '/api/admin/branches',
    manager: 200,
    // Staff may list the branches they are assigned to (for the switcher).
    staffOther: 200,
  },
  {
    name: 'GET /admin/team',
    method: 'get',
    url: () => '/api/admin/team',
    manager: 403,
  },
  {
    name: 'GET /admin/reviews',
    method: 'get',
    url: () => '/api/admin/reviews',
    manager: 403,
  },
  {
    name: 'GET /admin/messages',
    method: 'get',
    url: () => '/api/admin/messages',
    manager: 403,
  },
  {
    name: 'GET /admin/newsletter',
    method: 'get',
    url: () => '/api/admin/newsletter',
    manager: 403,
  },
  {
    name: 'GET /admin/journal',
    method: 'get',
    url: () => '/api/admin/journal',
    manager: 403,
  },
  {
    name: 'GET /admin/reports',
    method: 'get',
    // The explicit branch makes the cross-branch guard testable.
    url: () => `/api/admin/reports?from=2020-01-01&to=2030-12-31&branch_id=${BR1}`,
    manager: 200,
  },
  {
    name: 'GET /admin/audit',
    method: 'get',
    url: () => '/api/admin/audit',
    manager: 403,
  },
  {
    name: 'POST /admin/products',
    method: 'post',
    url: () => '/api/admin/products',
    body: () => ({
      category_id: CAT1,
      name: `Test Product ${Date.now()}`,
      price: 3.5,
    }),
    manager: 403,
    superStatus: 201,
  },
  {
    name: 'POST /admin/branches',
    method: 'post',
    url: () => '/api/admin/branches',
    body: () => ({ name: `Test Branch ${Date.now()}`, address: '1 Test Street' }),
    manager: 403,
    superStatus: 201,
  },
  {
    name: 'DELETE /admin/products/:id',
    method: 'delete',
    url: () => {
      // Delete a throwaway product so later tests still find P1.
      const id = '33333333-3333-4333-8333-333333333399';
      if (!mockDb.tables.products.some((p) => p.id === id)) {
        mockDb.tables.products.push({
          ...mockDb.tables.products[0],
          id,
          name: 'Throwaway Product',
          slug: 'throwaway-product',
        });
      }
      return `/api/admin/products/${id}`;
    },
    manager: 403,
  },
  {
    name: 'PUT /admin/inventory/plan',
    method: 'put',
    url: () => '/api/admin/inventory/plan',
    body: () => ({
      branch_id: BR1,
      date: TODAY,
      items: [{ product_id: P1, qty_baked: 25 }],
    }),
    manager: 200,
  },
  {
    name: 'POST /admin/inventory/:id/decrement',
    method: 'post',
    url: () => `/api/admin/inventory/${INV1}/decrement`,
    body: () => ({ qty: 1 }),
    // Decrementing is a staff-level action; managers may do it too.
    manager: 200,
  },
  {
    name: 'PATCH /admin/inventory/:id/sold-out',
    method: 'patch',
    url: () => `/api/admin/inventory/${INV1}/sold-out`,
    body: () => ({ sold_out: false }),
    manager: 200,
  },
  {
    name: 'POST /admin/inventory/copy-yesterday',
    method: 'post',
    url: () => '/api/admin/inventory/copy-yesterday',
    body: () => ({ branch_id: BR1, date: TODAY }),
    manager: 200,
  },
  {
    name: 'POST /admin/inventory/plan-day',
    method: 'post',
    url: () => '/api/admin/inventory/plan-day',
    body: () => ({ branch_id: BR1, date: TOMORROW.slice(0, 10) }),
    manager: 200,
  },
  {
    name: 'PATCH /admin/team/:id/role',
    method: 'patch',
    url: () => `/api/admin/team/${STAFF2}/role`,
    body: () => ({ role: 'staff' }),
    manager: 403,
    prepare: () => {
      const profile = mockDb.tables.profiles.find((p) => p.id === STAFF2);
      if (profile) profile.role = 'staff';
    },
  },
];

async function send(c: EndpointCase, token?: string) {
  c.prepare?.();

  let req = request(app)[c.method](c.url());
  if (token) req = req.set('Authorization', `Bearer ${token}`);
  if (c.body) req = req.send(c.body() as object);
  return req;
}

// ── Permission matrix ─────────────────────────────────────────
describe('admin permission matrix', () => {
  for (const c of cases) {
    it(`${c.name} → 401 anonymous`, async () => {
      const res = await send(c);
      expect(res.status).toBe(401);
    });

    it(`${c.name} → 403 as customer`, async () => {
      const res = await send(c, TOKEN.customer);
      expect(res.status).toBe(403);
    });

    it(`${c.name} → ${c.staffOther ?? 403} for staff of another branch`, async () => {
      const res = await send(c, TOKEN.staff2);
      expect(res.status).toBe(c.staffOther ?? 403);
    });

    it(`${c.name} → ${c.manager} as branch_manager`, async () => {
      const res = await send(c, TOKEN.manager);
      expect(res.status).toBe(c.manager);
    });

    it(`${c.name} → ${c.superStatus ?? 200} as super_admin`, async () => {
      const res = await send(c, TOKEN.admin);
      expect(res.status).toBe(c.superStatus ?? 200);
    });
  }
});

// ── Inventory rules ───────────────────────────────────────────
describe('inventory edit rules', () => {
  it('staff can decrement stock in their own branch', async () => {
    const before = Number(
      mockDb.tables.branch_inventory.find((row) => row.id === INV1)?.qty_left ?? 0
    );

    const res = await request(app)
      .post(`/api/admin/inventory/${INV1}/decrement`)
      .set('Authorization', `Bearer ${TOKEN.staff1}`)
      .send({ qty: 1 });

    expect(res.status).toBe(200);
    expect(res.body.data.qty_left).toBe(Math.max(0, before - 1));
  });

  it('staff cannot edit the bake plan', async () => {
    const res = await request(app)
      .put('/api/admin/inventory/plan')
      .set('Authorization', `Bearer ${TOKEN.staff1}`)
      .send({ branch_id: BR1, date: TODAY, items: [{ product_id: P1, qty_baked: 99 }] });

    expect(res.status).toBe(403);
  });

  it('staff cannot toggle sold-out', async () => {
    const res = await request(app)
      .patch(`/api/admin/inventory/${INV1}/sold-out`)
      .set('Authorization', `Bearer ${TOKEN.staff1}`)
      .send({ sold_out: true });

    expect(res.status).toBe(403);
  });

  it('manager can edit the bake plan and the change is audit-logged', async () => {
    const before = mockDb.tables.audit_log.length;

    const res = await request(app)
      .put('/api/admin/inventory/plan')
      .set('Authorization', `Bearer ${TOKEN.manager}`)
      .send({
        branch_id: BR1,
        date: TODAY,
        items: [{ product_id: P1, qty_baked: 33, ready_at: null }],
      });

    expect(res.status).toBe(200);
    expect(mockDb.tables.audit_log.length).toBeGreaterThan(before);

    const entry = mockDb.tables.audit_log.at(-1);
    expect(entry?.action).toBe('inventory.plan');
    expect(entry?.entity).toBe('branch_inventory');
  });

  it('manager of another branch cannot edit this branch', async () => {
    const res = await request(app)
      .put('/api/admin/inventory/plan')
      .set('Authorization', `Bearer ${TOKEN.staff2}`)
      .send({ branch_id: BR1, date: TODAY, items: [{ product_id: P1, qty_baked: 5 }] });

    expect(res.status).toBe(403);
  });

  it('sold-out marks the item without zeroing stock, and reopening restores it', async () => {
    const row = mockDb.tables.branch_inventory.find((r) => r.id === INV1)!;
    const qty = Number(row.qty_left);
    expect(qty).toBeGreaterThan(0);

    const sold = await request(app)
      .patch(`/api/admin/inventory/${INV1}/sold-out`)
      .set('Authorization', `Bearer ${TOKEN.manager}`)
      .send({ sold_out: true });

    expect(sold.status).toBe(200);
    expect(sold.body.data.qty_left).toBe(qty);
    expect(sold.body.data.sold_out_at).toBeTruthy();

    const reopened = await request(app)
      .patch(`/api/admin/inventory/${INV1}/sold-out`)
      .set('Authorization', `Bearer ${TOKEN.manager}`)
      .send({ sold_out: false });

    expect(reopened.status).toBe(200);
    expect(reopened.body.data.qty_left).toBe(qty);
    expect(reopened.body.data.sold_out_at).toBeNull();
  });

  it('concurrent decrements never oversell the last unit', async () => {
    const row = mockDb.tables.branch_inventory.find((r) => r.id === INV1)!;
    row.qty_left = 1;
    row.sold_out_at = null;

    const [first, second] = await Promise.all([
      request(app)
        .post(`/api/admin/inventory/${INV1}/decrement`)
        .set('Authorization', `Bearer ${TOKEN.staff1}`)
        .send({ qty: 1 }),
      request(app)
        .post(`/api/admin/inventory/${INV1}/decrement`)
        .set('Authorization', `Bearer ${TOKEN.staff1}`)
        .send({ qty: 1 }),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([200, 409]);
    expect(Number(row.qty_left)).toBe(0);
    expect(row.sold_out_at).toBeTruthy();

    row.qty_left = 8;
    row.sold_out_at = null;
  });

  it('copies the plan preserving bakery-local ready time, not UTC', async () => {
    const target = '2031-07-15';
    const source = '2031-07-14';

    mockDb.tables.branch_inventory.push({
      id: '55555555-5555-4555-8555-555555555599',
      branch_id: BR1,
      product_id: P1,
      date: source,
      qty_baked: 12,
      qty_left: 4,
      // 00:30 on 14 Jul in London (BST) is 23:30Z on 13 Jul. Copying with
      // UTC arithmetic would land on 23:30Z on the 15th instead.
      ready_at: '2031-07-13T23:30:00.000Z',
      sold_out_at: null,
    });

    const res = await request(app)
      .post('/api/admin/inventory/copy-yesterday')
      .set('Authorization', `Bearer ${TOKEN.manager}`)
      .send({ branch_id: BR1, date: target });

    expect(res.status).toBe(200);

    const copied = mockDb.tables.branch_inventory.find(
      (r) => r.branch_id === BR1 && r.product_id === P1 && r.date === target
    );

    // 00:30 London (BST) on 15 Jul is 23:30Z on 14 Jul.
    expect(copied?.ready_at).toBe('2031-07-14T23:30:00.000Z');
  });
});

// ── Role changes ──────────────────────────────────────────────
describe('role change rules', () => {
  it('blocks a user from changing their own role', async () => {
    const res = await request(app)
      .patch(`/api/admin/team/${ADMIN}/role`)
      .set('Authorization', `Bearer ${TOKEN.admin}`)
      .send({ role: 'customer' });

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/own role/i);
  });

  it('super_admin can change a role and it is audit-logged', async () => {
    const before = mockDb.tables.audit_log.length;

    const res = await request(app)
      .patch(`/api/admin/team/${STAFF2}/role`)
      .set('Authorization', `Bearer ${TOKEN.admin}`)
      .send({ role: 'branch_manager' });

    expect(res.status).toBe(200);
    expect(mockDb.tables.audit_log.length).toBe(before + 1);

    const entry = mockDb.tables.audit_log.at(-1);
    expect(entry?.action).toBe('role.change');
    expect(entry?.entity_id).toBe(STAFF2);
  });

  it('managers cannot change roles', async () => {
    const res = await request(app)
      .patch(`/api/admin/team/${STAFF1}/role`)
      .set('Authorization', `Bearer ${TOKEN.manager}`)
      .send({ role: 'customer' });

    expect(res.status).toBe(403);
  });
});

// ── Image upload validation ───────────────────────────────────
describe('product image upload', () => {
  it('rejects a body that is not a real image', async () => {
    const res = await request(app)
      .put(`/api/admin/products/${P1}/image`)
      .set('Authorization', `Bearer ${TOKEN.admin}`)
      .set('Content-Type', 'image/png')
      .send(Buffer.from('not an image at all'));

    expect(res.status).toBe(400);
  });

  it('stores a valid PNG with a random file name', async () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);

    const res = await request(app)
      .put(`/api/admin/products/${P1}/image`)
      .set('Authorization', `Bearer ${TOKEN.admin}`)
      .set('Content-Type', 'image/png')
      .send(png);

    expect(res.status).toBe(201);
    expect(res.body.data.image_url).toMatch(/^https:\/\/storage\.test\//);

    const upload = mockDb.uploads.at(-1);
    expect(upload?.path).toMatch(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.png$/);
    expect(upload?.contentType).toBe('image/png');
  });

  it('managers cannot upload images', async () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);

    const res = await request(app)
      .put(`/api/admin/products/${P1}/image`)
      .set('Authorization', `Bearer ${TOKEN.manager}`)
      .set('Content-Type', 'image/png')
      .send(png);

    expect(res.status).toBe(403);
  });
});
