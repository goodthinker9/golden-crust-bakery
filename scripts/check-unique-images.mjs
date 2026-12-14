#!/usr/bin/env node
/**
 * CI guard: every image path in supabase/seed.sql must be unique.
 *
 * Images are self-hosted now (" /images/... "), so this matches both local
 * paths and any remaining absolute URL. Duplicates make the seeded catalogue
 * look repetitive and hide missing assets, so the build fails when two rows
 * share one image.
 */
import { readFileSync } from 'node:fs';

const SEED = 'supabase/seed.sql';
const sql = readFileSync(SEED, 'utf8');

const matches = [
  ...sql.matchAll(/(?:https?:\/\/|\/images\/)[^\s'"()]+/g),
].map((m) => m[0].replace(/[;,]+$/, ''));

const seen = new Map();
const duplicates = new Map();

for (const url of matches) {
  if (seen.has(url)) {
    duplicates.set(url, (duplicates.get(url) ?? 1) + 1);
  }
  seen.set(url, (seen.get(url) ?? 0) + 1);
}

if (matches.length === 0) {
  console.error(`✗ ${SEED}: no image paths found — is the seed file empty?`);
  process.exit(1);
}

if (duplicates.size > 0) {
  console.error(`✗ ${SEED}: ${duplicates.size} duplicate image URL(s):`);
  for (const [url, count] of duplicates) {
    console.error(`  ${count}× ${url}`);
  }
  process.exit(1);
}

console.log(`✓ ${matches.length} unique image paths in ${SEED}`);
