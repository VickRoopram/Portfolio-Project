/**
 * /api/contact: the Contact form on the tape deck.
 *   POST { name, email, about, message, ms, "bot-field" } → { ok: true } and the message is kept privately for /admin (Messages).
 * Public, so: this site's pages only, 8 KB at most, checked fields, a honeypot and a minimum fill time, and Netlify's rate limit.
 */
import type { Config } from '@netlify/functions';
import { getStore } from '@netlify/blobs';
import { checkMessage, fromThisSite, json, parse, readText } from '../lib/guard.mts';
import { newId } from '../lib/cms.mts';

export default async (req: Request) => {
  if (!fromThisSite(req)) return json({ error: 'Send this from the Contact page.' }, 403);
  const body = parse(await readText(req, 8 * 1024));
  const r = checkMessage(body);
  if (!r.ok) return json({ error: r.error }, 400);
  if (r.drop) return json({ ok: true });
  const at = new Date().toISOString();
  await getStore({ name: 'inbox', consistency: 'strong' }).setJSON(`msg/${at}-${newId()}`, {
    ...r.msg,
    at,
    read: false,
  });
  return json({ ok: true });
};

export const config: Config = {
  path: '/api/contact',
  method: ['POST'],
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
