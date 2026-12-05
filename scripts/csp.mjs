#!/usr/bin/env node
// The site's Content-Security-Policy allows inline <script>s only by their sha256 hash (synth.html has three).
// This keeps the hashes in netlify.toml in step with the pages:
//   node scripts/csp.mjs           → rewrites the hash list in netlify.toml
//   node scripts/csp.mjs --check   → fails (exit 1) if an inline script changed and its hash wasn't updated (run in CI and npm run check)
// Data blocks (application/ld+json) don't run, so they need no hash. tools/ pages are local helpers and aren't checked.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const pages = execFileSync('git', ['ls-files', '*.html'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !f.startsWith('tools/'));
const hashes = new Set();
for (const f of pages) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    const type = (m[1].match(/type="([^"]+)"/) || [])[1] || '';
    if (/json$/.test(type) && type !== 'importmap') continue;
    hashes.add(`'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  }
}
const want = [...hashes].sort().join(' ');
const toml = readFileSync('netlify.toml', 'utf8');
const re = /(\n\s*script-src 'self' https:\/\/cdn\.jsdelivr\.net)([^;]*)(;)/;
if (!re.test(toml)) {
  console.error('netlify.toml: the Content-Security-Policy script-src line is missing.');
  process.exit(1);
}
const have = toml.match(re)[2].trim().split(/\s+/).filter(Boolean).sort().join(' ');
if (process.argv.includes('--check')) {
  if (have !== want) {
    console.error(
      `✗ CSP: an inline <script> changed. Run "node scripts/csp.mjs" and commit netlify.toml.\n  have: ${have}\n  want: ${want}`,
    );
    process.exit(1);
  }
  console.log(`✓ CSP: ${hashes.size} inline script hash(es) match netlify.toml`);
} else {
  writeFileSync('netlify.toml', toml.replace(re, `$1 ${want}$3`));
  console.log(`netlify.toml: ${hashes.size} inline script hash(es) written`);
}
