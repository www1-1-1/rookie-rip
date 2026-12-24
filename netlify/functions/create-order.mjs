// POST /api/create-order
// Saves the team order (photos are already uploaded) and either
//  - returns a Stripe Checkout link (when STRIPE_SECRET_KEY is set), or
//  - saves it as a reservation and emails the customer (before payments are switched on).
import { json, orderId } from './lib/config.mjs';
import { readOrder } from './lib/order-input.mjs';
import { saveOrder } from './lib/store.mjs';
import { buildPlan } from './lib/plan.mjs';
import { paymentsOn, createCheckout } from './lib/stripe.mjs';
import { sendReserved, sendOwner } from './lib/email.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST' });
  let body;
  try { body = await req.json(); } catch { return json(400, { error: 'Bad request' }); }
  if (body.website) return json(200, { ok: true }); // honeypot field filled in: a bot
  let input;
  try { input = await readOrder(body); } catch (e) { return json(422, { error: e.message }); }

  const now = new Date().toISOString();
  const order = {
    id: orderId(),
    createdAt: now,
    status: paymentsOn() ? 'awaiting_payment' : 'reserved',
    ...input,
    plan: buildPlan(input.players.length),
    history: [{ at: now, status: paymentsOn() ? 'awaiting_payment' : 'reserved' }]
  };

  if (paymentsOn()) {
    try {
      const s = await createCheckout(order);
      order.stripeSession = s.id;
      await saveOrder(order);
      return json(200, { id: order.id, url: s.url, mode: 'pay' });
    } catch (e) {
      console.error(e);
      return json(502, { error: 'Payment page could not be opened. Please try again in a minute.' });
    }
  }

  await saveOrder(order);
  await Promise.allSettled([sendReserved(order), sendOwner(order, 'New reservation')]);
  return json(200, { id: order.id, url: `/thanks.html?order=${order.id}`, mode: 'reserve' });
};

export const config = { path: '/api/create-order' };
