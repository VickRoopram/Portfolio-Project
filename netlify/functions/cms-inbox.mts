/**
 * /api/inbox (signed in): the Contact form's messages, newest first.
 *   GET                       → { messages: [{ key, name, email, about, message, at, read }] }
 *   PATCH { key, read }       → mark one read or unread
 *   DELETE { key }            → delete one for good
 */
import type { Config } from '@netlify/functions';
import { getStore } from '@netlify/blobs';
import { authorised, deny, json } from '../lib/cms.mts';

const inbox = () => getStore({ name: 'inbox', consistency: 'strong' });
const KEY = /^msg\/[\w:.-]{10,80}$/;

export default async (req: Request) => {
  if (!(await authorised(req))) return deny();
  const store = inbox();
  if (req.method === 'GET') {
    const { blobs } = await store.list({ prefix: 'msg/' });
    const keys = blobs
      .map((b) => b.key)
      .sort()
      .reverse()
      .slice(0, 300);
    const messages = (
      await Promise.all(keys.map(async (key) => ({ key, ...((await store.get(key, { type: 'json' })) || {}) })))
    ).filter((m: any) => m.at);
    return json({ messages });
  }
  let body: any = {};
  try {
    body = await req.json();
  } catch {}
  if (typeof body.key !== 'string' || !KEY.test(body.key)) return json({ error: 'Unknown message.' }, 400);
  if (req.method === 'DELETE') {
    await store.delete(body.key);
    return json({ ok: true });
  }
  const m: any = await store.get(body.key, { type: 'json' });
  if (!m) return json({ error: 'That message is gone.' }, 404);
  await store.setJSON(body.key, { ...m, read: !!body.read });
  return json({ ok: true });
};

export const config: Config = { path: '/api/inbox', method: ['GET', 'PATCH', 'DELETE'] };
