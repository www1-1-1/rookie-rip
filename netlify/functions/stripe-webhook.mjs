// POST /api/stripe-webhook  (add this URL in Stripe > Developers > Webhooks)
// Events: checkout.session.completed, checkout.session.async_payment_succeeded,
//         checkout.session.expired, charge.refunded, charge.dispute.created
import { json, money } from './lib/config.mjs';
import { verifyWebhook } from './lib/stripe.mjs';
import { getOrder, saveOrder, index } from './lib/store.mjs';
import { sendPaid, sendOwner, sendAlert } from './lib/email.mjs';

function setStatus(o, status, extra = {}) {
  o.status = status;
  (o.history = o.history || []).push({ at: new Date().toISOString(), status, ...extra });
}
function note(o, text) {
  (o.history = o.history || []).push({ at: new Date().toISOString(), status: o.status, note: text });
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST' });
  const raw = await req.text();
  if (!(await verifyWebhook(raw, req.headers.get('stripe-signature')))) return json(400, { error: 'Bad signature' });
  const event = JSON.parse(raw);
  const obj = event.data && event.data.object || {};
  // Find the order: checkout sessions carry it in metadata; charges and disputes via the payment.
  let id = (obj.metadata && obj.metadata.order_id) || obj.client_reference_id;
  const pi = typeof obj.payment_intent === 'string' ? obj.payment_intent : obj.payment_intent && obj.payment_intent.id;
  if (!id && pi) id = await index().get('pi/' + pi);
  const o = id ? await getOrder(id) : null;
  const paidEvent = (event.type === 'checkout.session.completed' && obj.payment_status === 'paid') || event.type === 'checkout.session.async_payment_succeeded';

  if (!o) {
    // Money came in but there is no order to match it (should never happen): tell the owner.
    if (paidEvent || event.type === 'charge.dispute.created') {
      await sendAlert(paidEvent ? 'Payment without a matching order' : 'Dispute on an unknown payment', [
        `Stripe event: ${event.type}`, `Order id: ${id || 'none'}`, `Payment: ${pi || 'none'}`,
        `Amount: ${money(obj.amount_total || obj.amount || 0)}`, `Customer: ${(obj.customer_details && obj.customer_details.email) || ''}`
      ]);
    }
    return json(200, { ignored: 'unknown order' });
  }

  const extra = obj.metadata && obj.metadata.purpose === 'extra';
  if (paidEvent && extra) {
    // Players added after payment: the parent paid the difference.
    o.extraPayments = o.extraPayments || [];
    if (o.extraPayments.some(x => x.session === obj.id)) return json(200, { duplicate: true });
    o.extraPayments.push({ session: obj.id, amount: obj.amount_total, at: new Date().toISOString(), paymentIntent: pi });
    o.amountPaid = (o.amountPaid || 0) + (obj.amount_total || 0);
    o.extraDue = 0; o.extraSession = null;
    note(o, `Extra payment received: ${money(obj.amount_total || 0)}`);
    await saveOrder(o);
    if (pi) await index().set('pi/' + pi, o.id);
    await Promise.allSettled([sendOwner(o, `EXTRA PAYMENT ${money(obj.amount_total || 0)}`)]);
    return json(200, { received: true, extra: true });
  }

  if (paidEvent) {
    if (o.paidAt) return json(200, { duplicate: true });
    const ship = (obj.collected_information && obj.collected_information.shipping_details) || obj.shipping_details || {};
    const a = ship.address || {};
    const cd = obj.customer_details || {};
    o.paidAt = new Date().toISOString();
    o.amountPaid = obj.amount_total;
    o.tax = obj.total_details ? obj.total_details.amount_tax : 0;
    o.discount = obj.total_details ? obj.total_details.amount_discount : 0;
    o.paymentIntent = pi;
    o.shipping = { name: ship.name || cd.name || o.contact.name, line1: a.line1 || '', line2: a.line2 || '', city: a.city || '', state: a.state || '', zip: a.postal_code || '', country: a.country || 'US', phone: cd.phone || o.contact.phone || '' };
    setStatus(o, 'paid');
    await saveOrder(o);
    if (pi) await index().set('pi/' + pi, o.id);
    await Promise.allSettled([sendPaid(o), sendOwner(o, 'NEW PAID ORDER')]);
  } else if (event.type === 'checkout.session.expired' && !o.paidAt) {
    setStatus(o, 'payment_expired');
    await saveOrder(o);
  } else if (event.type === 'charge.refunded') {
    const full = obj.refunded === true || (obj.amount && obj.amount_refunded >= obj.amount);
    if (extra) note(o, `Refund on the added-players payment, ${money(obj.amount_refunded || 0)} in total`);
    else if (full) setStatus(o, 'refunded', { amount: obj.amount_refunded });
    else note(o, `Partial refund, ${money(obj.amount_refunded || 0)} in total`);
    await saveOrder(o);
  } else if (event.type === 'charge.dispute.created') {
    note(o, `DISPUTE opened: ${obj.reason || 'no reason given'}, ${money(obj.amount || 0)}`);
    await saveOrder(o);
    await sendAlert(`Dispute on order ${o.id}`, [
      `The customer's bank opened a dispute (${obj.reason || 'no reason given'}) for ${money(obj.amount || 0)}.`,
      'Answer it in Stripe > Payments > Disputes before the deadline. Upload the card preview, the order details, the consent the parent gave and the tracking number.'
    ]);
  }
  return json(200, { received: true });
};

export const config = { path: '/api/stripe-webhook' };
