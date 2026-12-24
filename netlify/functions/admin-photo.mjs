// GET /api/admin-photo?key=...  (admin only) returns the original uploaded photo for print files.
import { json } from './lib/config.mjs';
import { requireAdmin } from './lib/auth.mjs';
import { photos } from './lib/store.mjs';

export default async (req) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const key = new URL(req.url).searchParams.get('key') || '';
  const res = await photos().getWithMetadata(key, { type: 'arrayBuffer' });
  if (!res) return json(404, { error: 'Photo not found' });
  return new Response(res.data, { headers: { 'content-type': (res.metadata && res.metadata.type) || 'image/jpeg', 'cache-control': 'private, no-store' } });
};

export const config = { path: '/api/admin-photo' };
