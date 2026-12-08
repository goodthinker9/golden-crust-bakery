#!/usr/bin/env tsx
/**
 * Create (or repair) the demo accounts used by the admin dashboard.
 *
 *   DEMO_PASSWORD='…' npx tsx scripts/create-demo-users.ts
 *
 * Uses the Supabase service-role admin API, so it must run somewhere trusted
 * (your machine or CI) — never in the browser. Refuses to run when
 * NODE_ENV=production unless --force is passed.
 *
 *   DEMO_PASSWORD='…' npx tsx scripts/create-demo-users.ts --force
 *
 * Accounts created
 *   admin@<domain>                  super_admin, no branch assignment
 *   manager-<branch-slug>@<domain>  branch_manager, assigned to that branch
 *   staff@<domain>                  staff, assigned to the first branch
 *   customer@<domain>               customer
 *
 * Passwords are never committed: DEMO_PASSWORD is required and only the email
 * addresses are printed. Re-running the script is safe.
 */
import { createClient, type User } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEMO_PASSWORD;
const domain = process.env.DEMO_EMAIL_DOMAIN ?? 'goldencrust.test';
const force = process.argv.includes('--force');

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

if (process.env.NODE_ENV === 'production' && !force) {
  fail(
    'NODE_ENV=production — demo accounts are for a demo project only. ' +
      'Re-run with --force if you really mean it.'
  );
}

if (!url) fail('SUPABASE_URL is not set');
if (!serviceKey) fail('SUPABASE_SERVICE_ROLE_KEY is not set');
if (!password) fail('DEMO_PASSWORD is not set (read from env — never commit it)');
if (password.length < 12) fail('DEMO_PASSWORD must be at least 12 characters');

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

type Role = 'super_admin' | 'branch_manager' | 'staff' | 'customer';

interface DemoAccount {
  email: string;
  fullName: string;
  role: Role;
  branchId?: string;
}

async function listAllUsers(): Promise<User[]> {
  const users: User[] = [];
  const perPage = 200;

  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) fail(`Could not list users: ${error.message}`);

    users.push(...data.users);
    if (data.users.length < perPage) break;
  }

  return users;
}

async function main() {
  const { data: branches, error: branchErr } = await admin
    .from('branches')
    .select('id, slug, name')
    .order('name');

  if (branchErr) fail(`Could not load branches: ${branchErr.message}`);
  if (!branches || branches.length === 0) {
    fail('No branches found — run supabase/seed.sql first');
  }

  const accounts: DemoAccount[] = [
    { email: `admin@${domain}`, fullName: 'Demo Admin', role: 'super_admin' },
    { email: `staff@${domain}`, fullName: 'Demo Staff', role: 'staff', branchId: branches[0].id },
    { email: `customer@${domain}`, fullName: 'Demo Customer', role: 'customer' },
    ...branches.map((b) => ({
      email: `manager-${b.slug}@${domain}`,
      fullName: `Manager — ${b.name}`,
      role: 'branch_manager' as const,
      branchId: b.id,
    })),
  ];

  const existing = await listAllUsers();
  const byEmail = new Map(existing.map((u) => [u.email?.toLowerCase() ?? '', u]));

  for (const account of accounts) {
    const email = account.email.toLowerCase();
    let user = byEmail.get(email);

    if (!user) {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: account.fullName },
      });

      if (error || !data.user) {
        fail(`Could not create ${email}: ${error?.message ?? 'unknown error'}`);
      }

      user = data.user;
      console.log(`• created  ${email}`);
    } else {
      console.log(`• exists   ${email}`);
    }

    // The signup trigger creates the profile; upsert keeps roles in sync.
    const { error: profileErr } = await admin
      .from('profiles')
      .upsert(
        { id: user.id, full_name: account.fullName, role: account.role },
        { onConflict: 'id' }
      );

    if (profileErr) fail(`Could not set role for ${email}: ${profileErr.message}`);
  }

  // Reset assignments so the demo state is deterministic.
  const { data: managers } = await admin
    .from('profiles')
    .select('id, role')
    .eq('role', 'branch_manager');

  const demoIds = accounts
    .map((a) => byEmail.get(a.email.toLowerCase())?.id)
    .filter((id): id is string => Boolean(id));

  // Newly created users are not in byEmail yet — re-read once.
  const refreshed = await listAllUsers();
  const allIds = accounts
    .map((a) => refreshed.find((u) => u.email?.toLowerCase() === a.email.toLowerCase())?.id)
    .filter((id): id is string => Boolean(id));

  const idsToClear = Array.from(new Set([...demoIds, ...allIds, ...(managers ?? []).map((m) => m.id)]));

  if (idsToClear.length > 0) {
    const { error } = await admin
      .from('staff_assignments')
      .delete()
      .in('user_id', idsToClear);
    if (error) fail(`Could not clear demo assignments: ${error.message}`);
  }

  for (const account of accounts) {
    if (!account.branchId) continue;

    const user = refreshed.find(
      (u) => u.email?.toLowerCase() === account.email.toLowerCase()
    );
    if (!user) fail(`Could not resolve ${account.email} after creation`);

    const { error } = await admin.from('staff_assignments').insert({
      user_id: user.id,
      branch_id: account.branchId,
    });

    if (error) fail(`Could not assign ${account.email}: ${error.message}`);
  }

  console.log(`\n✓ ${accounts.length} demo accounts ready on @${domain}`);
  console.log('  Sign in with the address and the DEMO_PASSWORD you set.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
