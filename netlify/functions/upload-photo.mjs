// POST /api/upload-photo?draft=<draft id>
// Body: one JPEG, PNG or WebP photo (the site shrinks it before upload).
// Returns { key } that the order then points at.
import { json } from './lib/config.mjs';
import { photos } from './lib/store.mjs';
import { underLimit } from './lib/limit.mjs';

const MAX_BYTES = 4_500_000;
const UPLOADS_PER_HOUR = 200; // a 35-player team with coach and team photo is 37, plus retries

// Check the first bytes of the file, not just what the browser says it is.
function realType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}

export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST' });
  const draft = new URL(req.url).searchParams.get('draft') || '';
  if (!/^[a-z0-9-]{8,48}$/i.test(draft)) return json(400, { error: 'Missing or bad draft id' });
  if (!(await underLimit('upload', context, req, UPLOADS_PER_HOUR))) return json(429, { error: 'Too many uploads. Please wait an hour and try again.' });
  const buf = await req.arrayBuffer();
  if (!buf.byteLength) return json(400, { error: 'Empty file' });
  if (buf.byteLength > MAX_BYTES) return json(413, { error: 'Photo is too large' });
  const type = realType(new Uint8Array(buf, 0, Math.min(12, buf.byteLength)));
  if (!type) return json(415, { error: 'Send a JPEG, PNG or WebP image' });
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const key = `${draft}/${crypto.randomUUID()}.${ext}`;
  await photos().set(key, buf, { metadata: { type, uploadedAt: new Date().toISOString() } });
  return json(200, { key });
};

export const config = { path: '/api/upload-photo' };
