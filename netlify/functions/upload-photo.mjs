// POST /api/upload-photo?draft=<draft id>
// Body: one JPEG, PNG or WebP photo (the site shrinks it before upload).
// Returns { key } that the order then points at.
import { json } from './lib/config.mjs';
import { photos } from './lib/store.mjs';

const MAX_BYTES = 4_500_000;

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST' });
  const draft = new URL(req.url).searchParams.get('draft') || '';
  if (!/^[a-z0-9-]{8,48}$/i.test(draft)) return json(400, { error: 'Missing or bad draft id' });
  const type = (req.headers.get('content-type') || '').split(';')[0].trim();
  if (!/^image\/(jpeg|png|webp)$/.test(type)) return json(415, { error: 'Send a JPEG, PNG or WebP image' });
  const buf = await req.arrayBuffer();
  if (!buf.byteLength) return json(400, { error: 'Empty file' });
  if (buf.byteLength > MAX_BYTES) return json(413, { error: 'Photo is too large' });
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const key = `${draft}/${crypto.randomUUID()}.${ext}`;
  await photos().set(key, buf, { metadata: { type, uploadedAt: new Date().toISOString() } });
  return json(200, { key });
};

export const config = { path: '/api/upload-photo' };
