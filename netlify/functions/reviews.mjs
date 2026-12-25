// GET  /api/reviews  -> published reviews (no emails), average rating and count
// POST /api/reviews  -> a parent leaves a review; it waits for the owner to publish it in the studio.
//
// Honest-review rules (FTC rule on fake reviews, 2024): we never write reviews ourselves,
// never pay for good ones, and publish negative ones too. The owner only holds back spam,
// abuse, or personal details about children (full names, schools, addresses).
// A review gets "Verified order" when its order number and email match a real order.
import { json } from './lib/config.mjs';
import { reviews, getOrder, listReviews } from './lib/store.mjs';
import { clean } from './lib/order-input.mjs';
import { underLimit } from './lib/limit.mjs';
import { sendReviewNotice } from './lib/email.mjs';

const REVIEWS_PER_HOUR = 5;
const SHOWN = ['paid', 'checked', 'sent_to_printer', 'printing', 'shipped', 'delivered'];

export function publicReview(r) {
  return { id: r.id, name: r.name, role: r.role, kind: r.kind, rating: r.rating, text: r.text, verified: !!r.verified, month: (r.at || '').slice(0, 7), reply: r.reply || '' };
}


export default async (req, context) => {
  if (req.method === 'GET') {
    const pub = (await listReviews()).filter(r => r.state === 'published');
    const avg = pub.length ? Math.round(pub.reduce((s, r) => s + r.rating, 0) / pub.length * 10) / 10 : 0;
    return new Response(JSON.stringify({ count: pub.length, average: avg, reviews: pub.slice(0, 200).map(publicReview) }), {
      status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' }
    });
  }
  if (req.method !== 'POST') return json(405, { error: 'Use GET or POST' });
  let b;
  try { b = await req.json(); } catch { return json(400, { error: 'Bad request' }); }
  if (b.website) return json(200, { ok: true }); // honeypot
  const rating = Math.round(Number(b.rating));
  const r = {
    name: clean(b.name, 40),
    role: clean(b.role, 60),
    kind: b.kind === 'solo' ? 'solo' : 'team',
    rating,
    text: clean(b.text, 800),
    email: clean(b.email, 120).toLowerCase(),
    orderId: /^RR-[A-Z0-9]{6}$/.test(String(b.orderId || '').trim().toUpperCase()) ? String(b.orderId).trim().toUpperCase() : ''
  };
  if (!(rating >= 1 && rating <= 5)) return json(422, { error: 'Pick 1 to 5 stars' });
  if (!r.name) return json(422, { error: 'Add your first name (and last initial if you like)' });
  if (r.text.length < 20) return json(422, { error: 'Tell us a little more: at least a sentence or two' });
  if (r.orderId && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.email)) return json(422, { error: 'Add the email you ordered with so we can mark your review as a verified order' });
  if (b.consent !== true) return json(422, { error: 'Please confirm we may publish your review' });
  if (!(await underLimit('review', context, req, REVIEWS_PER_HOUR))) return json(429, { error: 'Too many reviews from this connection. Please try again later.' });

  if (r.orderId) {
    const o = await getOrder(r.orderId);
    r.verified = !!(o && o.contact && o.contact.email === r.email && SHOWN.includes(o.status));
    if (o && r.verified) r.kind = o.kind === 'solo' ? 'solo' : 'team';
  } else r.verified = false;
  r.id = crypto.randomUUID().slice(0, 12);
  r.at = new Date().toISOString();
  r.state = 'pending';
  r.consent = { at: r.at, text: 'Agreed that Rookie Rip may publish this review with the name given.' };
  await reviews().setJSON('r/' + r.id, r);
  await Promise.allSettled([sendReviewNotice(r)]);
  return json(200, { ok: true, verified: r.verified });
};

export const config = { path: '/api/reviews' };
