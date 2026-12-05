#!/usr/bin/env node
/**
 * CI guard: every image URL in supabase/seed.sql must be unique.
 *
 * Duplicate URLs make the seeded catalogue look repetitive and hide
 * missing assets, so the build fails when two rows share one.
 */
import { readFileSync } from 'node:fs';

const SEED = 'supabase/seed.sql';
const sql = readFileSync(SEED, 'utf8');

const matches = [...sql.matchAll(/https?:\/\/[^\s'"()]+/g)].map((m) =>
  m[0].replace(/[;,]+$/, '')
);

const seen = new Map();
const duplicates = new Map();

for (const url of matches) {
  if (seen.has(url)) {
    duplicates.set(url, (duplicates.get(url) ?? 1) + 1);
  }
  seen.set(url, (seen.get(url) ?? 0) + 1);
}

if (matches.length === 0) {
  console.error(`✗ ${SEED}: no image URLs found — is the seed file empty?`);
  process.exit(1);
}

if (duplicates.size > 0) {
  console.error(`✗ ${SEED}: ${duplicates.size} duplicate image URL(s):`);
  for (const [url, count] of duplicates) {
    console.error(`  ${count}× ${url}`);
  }
  process.exit(1);
}

console.log(`✓ ${matches.length} unique image URLs in ${SEED}`);
