// GET /api/status               -> { payments: true|false } so the site knows whether to show "Pay" or "Reserve"
// GET /api/status?order=RR-...  -> also { order: { id, status, team, players } } for the thank-you page (no personal data)
import { json, PER_PLAYER_CENTS } from './lib/config.mjs';
import { paymentsOn } from './lib/stripe.mjs';
import { getOrder } from './lib/store.mjs';

export default async (req) => {
  const out = { payments: paymentsOn(), perPlayer: PER_PLAYER_CENTS / 100 };
  const id = new URL(req.url).searchParams.get('order');
  if (id && /^RR-[A-Z0-9]{6}$/.test(id)) {
    const o = await getOrder(id);
    if (o) out.order = { id: o.id, status: o.status, team: `${o.team.town} ${o.team.team} ${o.team.age}`.trim(), players: o.players.length };
  }
  return json(200, out);
};

export const config = { path: '/api/status' };
