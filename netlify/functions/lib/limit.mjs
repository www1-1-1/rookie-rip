// Simple per-visitor limits so nobody can flood the photo storage or send
// hundreds of fake orders (and emails) from one connection.
import { getStore } from '@netlify/blobs';

const store = () => getStore({ name: 'limits', consistency: 'strong' });

// Returns true when this visitor is still under `max` calls in the current hour.
export async function underLimit(bucket, context, req, max) {
  const ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  const hour = new Date().toISOString().slice(0, 13); // e.g. 2027-05-01T14
  const key = `${hour}/${bucket}/${String(ip).replace(/[^0-9a-z.:]/gi, '_')}`;
  try {
    const s = store();
    const n = Number(await s.get(key)) || 0;
    if (n >= max) return false;
    await s.set(key, String(n + 1));
  } catch (e) {
    console.error('limit check failed', e); // never block a real customer because of the counter
  }
  return true;
}

// Delete counters from earlier hours (called by the daily cleanup).
export async function clearOldLimits() {
  const s = store(), hour = new Date().toISOString().slice(0, 13);
  const { blobs } = await s.list();
  let n = 0;
  for (const b of blobs) if (!b.key.startsWith(hour)) { await s.delete(b.key); n++; }
  return n;
}
