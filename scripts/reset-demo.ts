#!/usr/bin/env tsx
/**
 * Reset demo data and inventory.
 *
 *   npm run reset:demo
 *   npm run reset:demo -- --force     # required when NODE_ENV=production
 *
 * What it does, idempotently:
 *   • deletes orders, reviews and marketing rows belonging to demo accounts
 *   • clears per-branch product availability overrides
 *   • resets stock for today + the next two days to a known 24 units per
 *     sellable product, ready at 07:30 bakery time
 *
 * It never touches real customer accounts, the catalogue or the audit log.
 */
import { createClient } from '@supabase/supabase-js';
import { zonedDateTimeToUtcIso } from '../server/src/lib/timezone';

const force = process.argv.includes('--force');

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

if (process.env.NODE_ENV === 'production' && !force) {
  fail('Refusing to reset demo data with NODE_ENV=production. Pass --force to override.');
}

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const domain = process.env.DEMO_EMAIL_DOMAIN ?? 'goldencrust.test';

if (!url) fail('SUPABASE_URL is not set');
if (!serviceKey) fail('SUPABASE_SERVICE_ROLE_KEY is not set');

const db = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_QTY = 24;

function todayInBakeryTz(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: process.env.BAKERY_TZ ?? 'Europe/London',
  }).format(new Date());
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function demoUserIds(): Promise<string[]> {
  const ids: string[] = [];
  const suffix = `@${domain}`.toLowerCase();

  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`Could not list users: ${error.message}`);

    for (const user of data.users) {
      if (user.email?.toLowerCase().endsWith(suffix)) ids.push(user.id);
    }
    if (data.users.length < 200) break;
  }

  return ids;
}

async function main() {
  const { data: branches, error: branchErr } = await db.from('branches').select('id, name');
  if (branchErr) fail(`Could not load branches: ${branchErr.message}`);
  if (!branches || branches.length === 0) fail('No branches found — run supabase/seed.sql first');

  const { data: products, error: productErr } = await db
    .from('products')
    .select('id, name, categories ( slug )');
  if (productErr) fail(`Could not load products: ${productErr.message}`);

  const sellable = (products ?? []).filter(
    (product) => (product.categories as { slug?: string } | null)?.slug !== 'cakes'
  );

  const users = await demoUserIds();

  let ordersDeleted = 0;
  let reviewsDeleted = 0;

  if (users.length > 0) {
    const { data: orders } = await db.from('orders').select('id').in('user_id', users);
    ordersDeleted = orders?.length ?? 0;

    const { error: orderErr } = await db.from('orders').delete().in('user_id', users);
    if (orderErr) fail(`Could not delete demo orders: ${orderErr.message}`);

    const { error: reviewErr } = await db.from('reviews').delete().in('user_id', users);
    if (reviewErr) fail(`Could not delete demo reviews: ${reviewErr.message}`);

    const { count: reviewCount } = await db
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .in('user_id', users);
    reviewsDeleted = reviewCount ?? 0;
  }

  const { error: contactsErr } = await db
    .from('contact_messages')
    .delete()
    .like('email', `%@${domain}`);
  if (contactsErr) fail(`Could not clear demo messages: ${contactsErr.message}`);

  const { error: subscribersErr } = await db
    .from('newsletter_subscribers')
    .delete()
    .like('email', `%@${domain}`);
  if (subscribersErr) fail(`Could not clear demo subscribers: ${subscribersErr.message}`);

  const branchIds = branches.map((branch) => branch.id);
  const { error: availabilityErr } = await db
    .from('product_branch_availability')
    .delete()
    .in('branch_id', branchIds);
  if (availabilityErr) fail(`Could not reset availability: ${availabilityErr.message}`);

  const today = todayInBakeryTz();
  const dates = [today, addDays(today, 1), addDays(today, 2)];

  const rows = branches.flatMap((branch) =>
    dates.flatMap((date) =>
      sellable.map((product) => ({
        branch_id: branch.id,
        product_id: product.id,
        date,
        qty_baked: DEMO_QTY,
        qty_left: DEMO_QTY,
        sold_out_at: null,
        ready_at: zonedDateTimeToUtcIso(date, '07:30:00'),
      }))
    )
  );

  const CHUNK = 500;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await db
      .from('branch_inventory')
      .upsert(rows.slice(i, i + CHUNK), { onConflict: 'branch_id,product_id,date' });
    if (error) fail(`Could not reset inventory: ${error.message}`);
  }

  console.log('✓ Demo reset complete');
  console.log(`  accounts:        ${users.length}`);
  console.log(`  orders removed:  ${ordersDeleted}`);
  console.log(`  reviews checked: ${reviewsDeleted}`);
  console.log(`  inventory rows:  ${rows.length} (${branches.length} branches × ${dates.length} days)`);
  void reviewsDeleted;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
