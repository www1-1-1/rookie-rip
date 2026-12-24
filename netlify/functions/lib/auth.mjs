import { env, json } from './config.mjs';
import { safeEqual } from './stripe.mjs';

// The print studio sends "Authorization: Bearer <ADMIN_TOKEN>".
export function requireAdmin(req) {
  const token = env('ADMIN_TOKEN');
  if (!token || token.length < 24) return json(503, { error: 'Set ADMIN_TOKEN (24+ characters) in Netlify first' });
  const got = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!safeEqual(got, token)) return json(401, { error: 'Wrong admin key' });
  return null;
}
