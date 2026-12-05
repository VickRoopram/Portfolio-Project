/**
 * Rules for the public endpoints (the Contact form and the visit counter). No storage here, so it can be tested on its own.
 *
 * What the public endpoints accept, and nothing more:
 *   - requests from this site's own pages (a browser on another site gets 403)
 *   - small bodies (a few KB), plain fields, trimmed and cut to length
 *   - no IP addresses, cookies or browser fingerprints are stored. Netlify's own rate limit (config.rateLimit) slows floods.
 */

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/* only this site's pages may post. Browsers send Origin (and Sec-Fetch-Site) on every POST, so another site's page can't
   post here through a visitor's browser. Tools that leave both out still meet the rate limit and the field rules. */
export function fromThisSite(req: Request) {
  const origin = req.headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).host === new URL(req.url).host;
    } catch {
      return false;
    }
  }
  const site = req.headers.get('sec-fetch-site');
  return !site || site === 'same-origin';
}

/* the body as text, refused when it's bigger than `max` bytes */
export async function readText(req: Request, max: number): Promise<string | null> {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > max) return null;
  const t = await req.text();
  return new TextEncoder().encode(t).length > max ? null : t;
}
export const parse = (t: string | null): any => {
  if (!t) return null;
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
};

/* plain text: no control characters or angle brackets, trimmed, cut to length (line breaks kept where asked) */
export const field = (v: unknown, max: number, lines = false) =>
  typeof v === 'string'
    ? v
        .replace(lines ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, '')
        .replace(/[<>]/g, '')
        .trim()
        .slice(0, max)
    : '';
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

/* ── Contact form ── */
export const ABOUT = ['A job', 'A project', 'Just a chat'];
export const MIN_FILL_MS = 2500; // people take longer than this to fill the form; most bots don't

export type Message = { name: string; email: string; about: string; message: string };
/** { ok: true, msg } to keep; { ok: true, drop: true } for a bot (it's told "sent" so it learns nothing); { ok: false, error } to show */
export function checkMessage(b: any): { ok: true; msg?: Message; drop?: true } | { ok: false; error: string } {
  if (!b || typeof b !== 'object') return { ok: false, error: 'That didn’t come through. Try again.' };
  if (b['bot-field'] || (typeof b.ms === 'number' && b.ms < MIN_FILL_MS)) return { ok: true, drop: true };
  const msg: Message = {
    name: field(b.name, 100),
    email: field(b.email, 254).toLowerCase(),
    about: ABOUT.includes(b.about) ? b.about : ABOUT[0],
    message: field(b.message, 4000, true),
  };
  if (!msg.name) return { ok: false, error: 'Add your name, please.' };
  if (!EMAIL.test(msg.email)) return { ok: false, error: 'That email address looks off.' };
  if (msg.message.length < 2) return { ok: false, error: 'Add your message, please.' };
  return { ok: true, msg };
}

/* ── Visit counts ──
   A beacon is one tab's activity since its last beacon: the pages it showed, tapes opened, where clicks landed (a 10 × 10 grid
   of the window), how many tapes were looked at on Home, and seconds on each page. Nothing that identifies a person. */
const ROUTE = /^\/(?:profile|contact|synth\.html|portfolio\/?|work\/[a-z0-9-]{1,80})?$/;
const SLUG = /^[a-z0-9-]{1,80}$/;
const HOST = /^[a-z0-9.-]{1,120}$/i;
const n = (v: unknown, lo: number, hi: number) => {
  const x = Math.round(Number(v));
  return Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : lo;
};

export type Beacon = {
  first: boolean;
  device: 'touch' | 'mouse';
  ref: string;
  views: string[];
  opens: string[];
  clicks: [string, number, number][];
  far: number;
  secs: Record<string, number>;
};
export function cleanBeacon(b: any): Beacon | null {
  if (!b || typeof b !== 'object') return null;
  const routes = (a: unknown, max: number) =>
    (Array.isArray(a) ? a : []).filter((r): r is string => typeof r === 'string' && ROUTE.test(r)).slice(0, max);
  const out: Beacon = {
    first: b.first === true,
    device: b.device === 'touch' ? 'touch' : 'mouse',
    ref: typeof b.ref === 'string' && HOST.test(b.ref) ? b.ref.toLowerCase() : '',
    views: routes(b.views, 60),
    opens: (Array.isArray(b.opens) ? b.opens : [])
      .filter((s: unknown) => typeof s === 'string' && SLUG.test(s))
      .slice(0, 60),
    clicks: (Array.isArray(b.clicks) ? b.clicks : [])
      .filter((c: any) => Array.isArray(c) && typeof c[0] === 'string' && ROUTE.test(c[0]))
      .slice(0, 300)
      .map((c: any) => [c[0], n(c[1], 0, 9), n(c[2], 0, 9)] as [string, number, number]),
    far: n(b.far, 0, 200),
    secs: {},
  };
  if (b.secs && typeof b.secs === 'object')
    for (const [r, s] of Object.entries(b.secs).slice(0, 60)) if (ROUTE.test(r)) out.secs[r] = n(s, 0, 3600);
  return out.views.length || out.opens.length || out.clicks.length ? out : null;
}

/* a day's counts. Two summaries add up into one, so days can be rolled up and the raw beacons thrown away. */
export type Summary = {
  visits: number;
  beacons: number;
  touch: number;
  views: Record<string, number>;
  opens: Record<string, number>;
  refs: Record<string, number>;
  secs: Record<string, number>;
  far: Record<string, number>;
  heat: Record<string, Record<string, number>>;
};
export const emptySummary = (): Summary => ({
  visits: 0,
  beacons: 0,
  touch: 0,
  views: {},
  opens: {},
  refs: {},
  secs: {},
  far: {},
  heat: {},
});
const add = (o: Record<string, number>, k: string, by = 1) => void (o[k] = (o[k] || 0) + by);
export function summarise(list: Beacon[], into = emptySummary()): Summary {
  for (const b of list) {
    into.beacons++;
    if (b.first) {
      into.visits++;
      if (b.device === 'touch') into.touch++;
      if (b.ref) add(into.refs, b.ref);
      if (b.far) add(into.far, String(b.far));
    }
    b.views.forEach((r) => add(into.views, r));
    b.opens.forEach((s) => add(into.opens, s));
    for (const [r, s] of Object.entries(b.secs)) add(into.secs, r, s);
    for (const [r, x, y] of b.clicks) add((into.heat[r] ||= {}), `${x},${y}`);
  }
  return into;
}
export function merge(a: Summary, b: Summary): Summary {
  const out = emptySummary();
  for (const s of [a, b]) {
    out.visits += s.visits || 0;
    out.beacons += s.beacons || 0;
    out.touch += s.touch || 0;
    for (const k of ['views', 'opens', 'refs', 'secs', 'far'] as const)
      for (const [x, v] of Object.entries(s[k] || {})) add(out[k], x, v);
    for (const [r, cells] of Object.entries(s.heat || {}))
      for (const [c, v] of Object.entries(cells)) add((out.heat[r] ||= {}), c, v);
  }
  return out;
}
/* "2026-12-05", the day a beacon is filed under (South African time, since that's where Vick reads the numbers) */
export const dayOf = (d = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(d);
