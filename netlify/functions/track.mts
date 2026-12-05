/**
 * /api/track: anonymous visit counts from the tape deck (src/deck/visit.js), sent once when a tab is hidden or closed.
 *   POST (text/plain JSON beacon) → 204. Each beacon is filed under its day; /api/stats rolls past days into one summary
 *   and deletes the raw beacons. No IP, cookie or fingerprint is kept. Browsers that send Do Not Track or Global Privacy
 *   Control never send a beacon (visit.js checks before sending).
 */
import type { Config } from '@netlify/functions';
import { getStore } from '@netlify/blobs';
import { cleanBeacon, dayOf, fromThisSite, parse, readText } from '../lib/guard.mts';
import { newId } from '../lib/cms.mts';

export default async (req: Request) => {
  const none = new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  if (!fromThisSite(req)) return none;
  const b = cleanBeacon(parse(await readText(req, 16 * 1024)));
  if (b) await getStore({ name: 'visits' }).setJSON(`raw/${dayOf()}/${Date.now()}-${newId()}`, b);
  return none;
};

export const config: Config = {
  path: '/api/track',
  method: ['POST'],
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
