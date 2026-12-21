#!/usr/bin/env node
// Post-deploy smoke test, run by .github/workflows/ci.yml after a push to main or version-01, and on a release
// pull request (version-01 → main) against staging, so what's about to go live is checked first.
// Netlify (not GitHub) does the deploying. This waits until the site at SITE_URL serves the files
// this commit changed, byte for byte, then checks the pages that must always load.
//
// Usage: SITE_URL=https://version-01--vick-does-creative.netlify.app node scripts/smoke-check.mjs
// Env:   SITE_URL (required), TIMEOUT_S (default 420), INTERVAL_S (default 15)

import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, appendFileSync } from 'node:fs';

const site = (process.env.SITE_URL || '').replace(/\/$/, '');
if (!site) {
  console.log('::error::SITE_URL is not set');
  process.exit(1);
}
const timeout = Number(process.env.TIMEOUT_S || 420) * 1000;
const interval = Number(process.env.INTERVAL_S || 15) * 1000;
const bust = `cb=${Date.now()}`;

// Files Netlify serves as-is (publish = "."). Skip anything not served or rewritten.
// Anything inside a dot-folder or dot-file (.github, .githooks, .vscode, .gitignore…) is skipped too.
const NOT_SERVED =
  /(^|\/)\.|^(docs|netlify|scripts|tools|node_modules)\/|^(package(-lock)?\.json|netlify\.toml)$|\.md$/;

let changed = [];
try {
  changed = execFileSync('git', ['diff', '--name-only', '--diff-filter=AM', 'HEAD~1', 'HEAD'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
    .filter((f) => !NOT_SERVED.test(f) && existsSync(f));
} catch {
  /* first commit or shallow history: fall back to the always-load checks */
}
changed = changed.slice(0, 6);

// Netlify changes the HTML it serves: it adds a "hosted on Netlify" comment and its badge script (/.netlify/scripts/),
// and its pretty URLs rewrite links (href="/synth.html" becomes href='/synth'). So an HTML file is compared after the
// same clean-up on both sides: comments and Netlify's scripts out, one kind of quote, links without .html / index.html,
// runs of whitespace as one space. Every other file is compared byte for byte.
const strip = (b) =>
  b
    .toString('utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*\bsrc=["']\/\.netlify\/[^"']*["'][^>]*>\s*<\/script>/g, '')
    .replace(/'/g, '"')
    .replace(/((?:href|src)=")([^"#?]*?)(?:index)?\.html(?=[#?"])/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
const same = (f, body) => (/\.html?$/.test(f) ? strip(body) === strip(readFileSync(f)) : body.equals(readFileSync(f)));

const get = async (path) => {
  const res = await fetch(`${site}/${path}${path.includes('?') ? '&' : '?'}${bust}`, {
    redirect: 'follow',
    cache: 'no-store',
  });
  return { status: res.status, body: Buffer.from(await res.arrayBuffer()) };
};

const summary = [`### Smoke test: ${site}`, ''];
const writeSummary = (status) => {
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, [...summary, '', `**Result: ${status}**`, ''].join('\n') + '\n');
};

const started = Date.now();
if (changed.length) {
  console.log(`Waiting for ${site} to serve this commit's changes:\n  ${changed.join('\n  ')}`);
  for (;;) {
    const pending = [];
    for (const f of changed) {
      try {
        const { status, body } = await get(f);
        if (status !== 200 || !same(f, body)) pending.push(`${f} (${status})`);
      } catch (e) {
        pending.push(`${f} (${e.message})`);
      }
    }
    if (!pending.length) {
      const secs = Math.round((Date.now() - started) / 1000);
      console.log(`✓ Live after ${secs}s.`);
      summary.push(
        `✅ This commit's ${changed.length} changed file(s) were live after ${secs}s: ${changed.map((f) => `\`${f}\``).join(', ')}`,
      );
      break;
    }
    if (Date.now() - started > timeout) {
      console.log(
        `::error title=Netlify didn't publish this commit::After ${timeout / 1000}s these were still old or missing: ${pending.join(', ')}. Check the deploy log at app.netlify.com.`,
      );
      summary.push(
        `❌ Netlify hadn't published this commit after ${timeout / 1000}s. Still old or missing: ${pending.join(', ')}`,
      );
      writeSummary('failed');
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, interval));
  }
} else {
  console.log('No served files changed in this commit; checking the pages load.');
  summary.push('No served files changed in this commit, so only the always-load checks ran.');
}
summary.push('', '| | Path | HTTP |', '| --- | --- | --- |');

// Pages that must always load. `has` is text the page must contain, so a page that loads but is the wrong one fails.
// Version 03 (the homepage) and its code. Version 02 (the TV) at tapes.html: its code and every address it serves
// (netlify.toml rewrites them to tapes.html), and the version-01 synth it keeps at synth.html.
// Plus the content admin, the Contact form's code and robots.txt.
const TV = 'src/deck/deck.js';
const HOME = 'src/v3/home.js';
const CHECKS = [
  ['', ['name="site-version" content="version-03', HOME]],
  [HOME, ['function sea(']],
  ['tapes.html', ['name="site-version" content="version-02', TV]],
  [TV, ['function route()']],
  ['src/deck/art.js', ['export async function sleeve']],
  ['src/deck/deck.css', ['.vcr']],
  ['profile', [TV]],
  ['contact', [TV]],
  ['src/deck/contact.js', ['/api/contact']],
  ['src/deck/visit.js', ['/api/track']],
  ['robots.txt', ['User-agent: GPTBot', 'Sitemap:']],
  ['work/plug-our-potholes', [TV]],
  ['synth.html', ['name="site-version" content="version-01', 'src/boot.js']],
  ['src/main.js', []],
  ['src/styles.css', []],
  ['admin/', []],
];
let bad = 0;
for (const [path, has] of CHECKS) {
  let status = 0,
    missing = [];
  try {
    const r = await get(path);
    status = r.status;
    const text = r.body.toString('utf8');
    missing = has.filter((h) => !text.includes(h));
  } catch (e) {
    missing = [e.message];
  }
  const ok = status === 200 && !missing.length;
  const note = missing.length ? ` (missing: ${missing.map((m) => `\`${m}\``).join(', ')})` : '';
  console.log(`${ok ? '✓' : '✗'} /${path} → ${status}${note}`);
  summary.push(`| ${ok ? '✅' : '❌'} | \`/${path}\` | ${status}${note} |`);
  if (!ok) {
    bad++;
    console.log(`::error title=Page didn't load right::/${path} returned ${status}${note} on ${site}`);
  }
}
writeSummary(bad ? 'failed' : 'passed');
process.exit(bad ? 1 : 0);
