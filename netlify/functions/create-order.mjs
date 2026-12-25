// POST /api/create-order
// Saves the order (team set or My Rookie Pack; (photos are already uploaded) and either
//  - returns a Stripe Checkout link (when STRIPE_SECRET_KEY is set), or
//  - saves it as a reservation and emails the customer (before payments are switched on).
import { json, orderId } from './lib/config.mjs';
import { readOrder } from './lib/order-input.mjs';
import { saveOrder, getOrder, orders, index } from './lib/store.mjs';
import { buildPlan } from './lib/plan.mjs';
import { paymentsOn, createCheckout, expireCheckout } from './lib/stripe.mjs';
import { sendReserved, sendOwner } from './lib/email.mjs';
import { underLimit } from './lib/limit.mjs';

const ORDERS_PER_HOUR = 10;

export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST' });
  let body;
  try { body = await req.json(); } catch { return json(400, { error: 'Bad request' }); }
  if (body.website) return json(200, { ok: true }); // honeypot field filled in: a bot
  let input;
  try { input = await readOrder(body); } catch (e) { return json(422, { error: e.message }); }
  // Only complete orders count toward the limit (each one can send emails).
  if (!(await underLimit('order', context, req, ORDERS_PER_HOUR))) return json(429, { error: 'Too many orders from this connection. Please wait an hour or email us.' });

  // Same builder session sent again (double click, or the parent came back from
  // the payment page and changed something): replace the unpaid order, never pay twice.
  const prevId = await index().get('draft/' + input.draft);
  if (prevId) {
    const prev = await getOrder(prevId);
    if (prev && prev.paidAt) return json(409, { error: `This ${input.kind === 'solo' ? 'pack' : 'team'} is already paid (order ${prev.id}). Check your email, or tap Start over to build a new one.` });
    if (prev) {
      await expireCheckout(prev.stripeSession); // the old payment page stops working
      await orders().delete(prev.id);           // photos stay: the new order uses the same ones
    }
  }

  const now = new Date().toISOString();
  const order = {
    id: orderId(),
    createdAt: now,
    status: paymentsOn() ? 'awaiting_payment' : 'reserved',
    ...input,
    plan: input.kind === 'solo' ? null : buildPlan(input.players.length),
    history: [{ at: now, status: paymentsOn() ? 'awaiting_payment' : 'reserved', ...(prevId ? { replaces: prevId } : {}) }]
  };

  if (paymentsOn()) {
    try {
      const s = await createCheckout(order);
      order.stripeSession = s.id;
      await saveOrder(order);
      await index().set('draft/' + input.draft, order.id);
      return json(200, { id: order.id, url: s.url, mode: 'pay' });
    } catch (e) {
      console.error(e);
      return json(502, { error: 'Payment page could not be opened. Please try again in a minute.' });
    }
  }

  await saveOrder(order);
  await index().set('draft/' + input.draft, order.id);
  await Promise.allSettled([sendReserved(order), prevId ? null : sendOwner(order, 'New reservation')]);
  return json(200, { id: order.id, url: `/thanks.html?order=${order.id}`, mode: 'reserve' });
};

export const config = { path: '/api/create-order' };
