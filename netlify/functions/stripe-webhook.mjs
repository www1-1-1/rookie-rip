// POST /api/stripe-webhook  (add this URL in Stripe > Developers > Webhooks)
// Events: checkout.session.completed, checkout.session.async_payment_succeeded,
//         checkout.session.expired, charge.refunded
import { json } from './lib/config.mjs';
import { verifyWebhook } from './lib/stripe.mjs';
import { getOrder, saveOrder } from './lib/store.mjs';
import { sendPaid, sendOwner } from './lib/email.mjs';

function setStatus(o, status, extra = {}) {
  o.status = status;
  (o.history = o.history || []).push({ at: new Date().toISOString(), status, ...extra });
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST' });
  const raw = await req.text();
  if (!(await verifyWebhook(raw, req.headers.get('stripe-signature')))) return json(400, { error: 'Bad signature' });
  const event = JSON.parse(raw);
  const obj = event.data && event.data.object || {};
  const id = (obj.metadata && obj.metadata.order_id) || obj.client_reference_id;
  if (!id) return json(200, { ignored: true });
  const o = await getOrder(id);
  if (!o) return json(200, { ignored: 'unknown order' });

  if ((event.type === 'checkout.session.completed' && obj.payment_status === 'paid') || event.type === 'checkout.session.async_payment_succeeded') {
    if (o.paidAt) return json(200, { duplicate: true });
    const ship = (obj.collected_information && obj.collected_information.shipping_details) || obj.shipping_details || {};
    const a = ship.address || {};
    const cd = obj.customer_details || {};
    o.paidAt = new Date().toISOString();
    o.amountPaid = obj.amount_total;
    o.tax = obj.total_details ? obj.total_details.amount_tax : 0;
    o.paymentIntent = obj.payment_intent;
    o.shipping = { name: ship.name || cd.name || o.contact.name, line1: a.line1 || '', line2: a.line2 || '', city: a.city || '', state: a.state || '', zip: a.postal_code || '', country: a.country || 'US', phone: cd.phone || o.contact.phone || '' };
    setStatus(o, 'paid');
    await saveOrder(o);
    await Promise.allSettled([sendPaid(o), sendOwner(o, 'NEW PAID ORDER')]);
  } else if (event.type === 'checkout.session.expired' && !o.paidAt) {
    setStatus(o, 'payment_expired');
    await saveOrder(o);
  } else if (event.type === 'charge.refunded') {
    setStatus(o, 'refunded', { amount: obj.amount_refunded });
    await saveOrder(o);
  }
  return json(200, { received: true });
};

export const config = { path: '/api/stripe-webhook' };
