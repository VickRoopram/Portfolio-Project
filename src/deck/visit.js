/**
 * A visitor's place, and anonymous counts of how the site is used.
 *
 *  Resume: the last tape a visitor looked at is kept on their own device (localStorage), so Home opens on it next time.
 *  Counts: pages shown, tapes opened, where clicks land (a 10 × 10 grid of the window), how many tapes they looked at on Home,
 *          seconds per page. Sent to /api/track when the tab is hidden or closed, read in /admin → Visits.
 *          No cookies, no IDs that outlive the tab, nothing about who the visitor is. Not sent at all when the browser
 *          asks not to be tracked (Global Privacy Control or Do Not Track), or on localhost.
 */
const LAST = 'vdc-last';
const KEEP_MS = 30 * 864e5; // resume within 30 days

let store = null;
try {
  store = localStorage;
} catch {
  /* storage blocked: no resume */
}

/* ── resume ── */
export function lastTape() {
  try {
    const v = JSON.parse(store?.getItem(LAST) || 'null');
    return v && Date.now() - v.at < KEEP_MS ? v.slug : '';
  } catch {
    return '';
  }
}
export function rememberTape(slug) {
  if (!slug) return;
  try {
    store?.setItem(LAST, JSON.stringify({ slug, at: Date.now() }));
  } catch {
    /* full or blocked */
  }
}

/* ── counts ── */
const off =
  navigator.globalPrivacyControl === true ||
  navigator.doNotTrack === '1' ||
  /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
let first = true;
try {
  first = !sessionStorage.getItem('vdc-seen');
  sessionStorage.setItem('vdc-seen', '1');
} catch {
  /* counts every beacon as a visit if sessionStorage is blocked: close enough */
}
const B = { views: [], opens: [], clicks: [], far: 0, secs: {} };
let here = '',
  since = performance.now();
const route = (p) => {
  const r = p.replace(/\/+$/, '') || '/';
  return r === '/portfolio' ? '/portfolio/' : r;
};
function clock() {
  if (here && document.visibilityState === 'visible')
    B.secs[here] = (B.secs[here] || 0) + Math.round((performance.now() - since) / 1000);
  since = performance.now();
}
export function page(path) {
  clock();
  here = route(path);
  B.views.push(here);
  const m = here.match(/^\/work\/(.+)$/);
  if (m) (B.opens.push(m[1]), rememberTape(m[1]));
}
const SEEN = new Set();
export function reached(i) {
  SEEN.add(i);
  B.far = SEEN.size; // how many different tapes this visitor has had in the middle of Home
}
addEventListener(
  'pointerdown',
  (e) => {
    if (B.clicks.length < 300 && here)
      B.clicks.push([
        here,
        Math.min(9, Math.floor((e.clientX / innerWidth) * 10)),
        Math.min(9, Math.floor((e.clientY / innerHeight) * 10)),
      ]);
  },
  { passive: true },
);
function send() {
  clock();
  if (off || !(B.views.length || B.clicks.length)) return;
  let ref = '';
  try {
    const h = document.referrer && new URL(document.referrer).hostname;
    ref = h && h !== location.hostname ? h : '';
  } catch {
    /* no referrer */
  }
  const body = JSON.stringify({
    first,
    device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse',
    ref: first ? ref : '',
    ...B,
  });
  if (navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'text/plain' }))) {
    first = false;
    B.views = [];
    B.opens = [];
    B.clicks = [];
    B.secs = {};
  }
}
addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') send();
  else since = performance.now();
});
addEventListener('pagehide', send);
