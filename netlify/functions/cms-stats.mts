/**
 * /api/stats?days=30 (signed in): visit counts for the last N days (1–180), added up, plus one line per day.
 *   GET → { from, to, total: Summary, days: [{ day, visits, beacons }] }
 * Each finished day is rolled into one summary (day/<date>) the first time it's asked for, and its raw beacons are deleted.
 * Raw beacons older than 180 days are deleted too, so nothing piles up.
 */
import type { Config } from '@netlify/functions';
import { getStore } from '@netlify/blobs';
import { authorised, deny, json } from '../lib/cms.mts';
import { dayOf, emptySummary, merge, summarise, type Beacon, type Summary } from '../lib/guard.mts';

const KEEP_DAYS = 180;

export default async (req: Request) => {
  if (!(await authorised(req))) return deny();
  const store = getStore({ name: 'visits' });
  const want = Math.max(1, Math.min(KEEP_DAYS, Number(new URL(req.url).searchParams.get('days')) || 30));
  const today = dayOf();
  const dayList = Array.from({ length: want }, (_, i) => dayOf(new Date(Date.now() - i * 864e5))).reverse();

  const one = async (day: string): Promise<Summary> => {
    const kept: any = await store.get(`day/${day}`, { type: 'json' });
    if (kept) return kept;
    const { blobs } = await store.list({ prefix: `raw/${day}/` });
    const raw = (await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' })))).filter(Boolean) as Beacon[];
    const s = summarise(raw);
    if (day < today && raw.length) {
      await store.setJSON(`day/${day}`, s);
      await Promise.all(blobs.map((b) => store.delete(b.key)));
    }
    return s;
  };
  const sums = await Promise.all(dayList.map(one));

  /* tidy: raw beacons past the keep window (days nobody looked at) */
  const oldest = dayOf(new Date(Date.now() - KEEP_DAYS * 864e5));
  const { blobs: all } = await store.list({ prefix: 'raw/' });
  await Promise.all(all.filter((b) => b.key.slice(4, 14) < oldest).map((b) => store.delete(b.key)));

  return json({
    from: dayList[0],
    to: today,
    total: sums.reduce(merge, emptySummary()),
    days: dayList.map((day, i) => ({ day, visits: sums[i].visits, beacons: sums[i].beacons })),
  });
};

export const config: Config = { path: '/api/stats', method: ['GET'] };
