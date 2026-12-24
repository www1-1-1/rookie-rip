// Admin API for the print studio (studio.html). Every call needs the ADMIN_TOKEN.
// GET  /api/admin            -> list of orders (short)
// GET  /api/admin?id=RR-...  -> one full order
// POST /api/admin {action, id, ...}
//   action "status"       {status, carrier?, number?, url?}  ("shipped" emails the customer)
//   action "note"         {note}
//   action "payment-link" -> creates a Stripe Checkout link for a reservation and emails it
//   action "edit-player"  {index, f, l, n, pos}  fix a typo after a customer email
//   action "delete"       -> removes the order and its photos
import { json } from './lib/config.mjs';
import { requireAdmin } from './lib/auth.mjs';
import { getOrder, saveOrder, listOrders, orders, photos, photoKeys, index } from './lib/store.mjs';
import { paymentsOn, createCheckout, expireCheckout } from './lib/stripe.mjs';
import { sendShipped, sendPaymentLink } from './lib/email.mjs';

const STATUSES = ['reserved', 'awaiting_payment', 'payment_expired', 'paid', 'checked', 'sent_to_printer', 'printing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export default async (req) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const url = new URL(req.url);

  if (req.method === 'GET') {
    const id = url.searchParams.get('id');
    if (id) {
      const o = await getOrder(id);
      return o ? json(200, o) : json(404, { error: 'Not found' });
    }
    const all = await listOrders();
    return json(200, all.map(o => ({
      id: o.id, createdAt: o.createdAt, status: o.status, players: o.players.length,
      team: `${o.team.town} ${o.team.team} ${o.team.age}`.trim(), sport: o.team.sport,
      name: o.contact.name, email: o.contact.email, amount: o.amountPaid ?? o.amount, partyDate: o.contact.partyDate
    })));
  }

  if (req.method !== 'POST') return json(405, { error: 'Use GET or POST' });
  const b = await req.json().catch(() => ({}));
  const o = await getOrder(String(b.id || ''));
  if (!o) return json(404, { error: 'Not found' });
  const log = (status, extra) => (o.history = o.history || []).push({ at: new Date().toISOString(), status, ...extra });

  switch (b.action) {
    case 'status': {
      if (!STATUSES.includes(b.status)) return json(400, { error: 'Unknown status' });
      o.status = b.status;
      if (b.status === 'shipped') o.tracking = { carrier: String(b.carrier || '').slice(0, 30), number: String(b.number || '').slice(0, 60), url: /^https:\/\//.test(b.url || '') ? String(b.url).slice(0, 300) : '' };
      if (b.status === 'shipped') o.shippedAt = new Date().toISOString();
      log(b.status);
      await saveOrder(o);
      if (b.status === 'shipped' && b.notify !== false) await sendShipped(o);
      return json(200, o);
    }
    case 'note':
      o.adminNote = String(b.note || '').slice(0, 2000);
      await saveOrder(o);
      return json(200, o);
    case 'edit-player': {
      const p = o.players[Number(b.index)];
      if (!p) return json(400, { error: 'No such player' });
      const max = { f: 12, l: 14, n: 2, pos: 5 };
      for (const k of ['f', 'l', 'n', 'pos']) if (b[k] != null) {
        let v = String(b[k]).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
        if (k === 'n') v = v.replace(/\D/g, '');
        p[k] = v.slice(0, max[k]);
      }
      if (!p.f || !p.l) return json(400, { error: 'First and last name cannot be empty' });
      log('edited', { player: Number(b.index) });
      await saveOrder(o);
      return json(200, o);
    }
    case 'payment-link': {
      if (!paymentsOn()) return json(400, { error: 'Turn on payments first: add STRIPE_SECRET_KEY in Netlify' });
      if (o.paidAt) return json(400, { error: 'Already paid' });
      await expireCheckout(o.stripeSession); // an older link stops working, so nobody pays twice
      const s = await createCheckout(o);
      o.stripeSession = s.id;
      o.status = 'awaiting_payment';
      log('payment_link_sent');
      await saveOrder(o);
      await sendPaymentLink(o, s.url);
      return json(200, { ...o, paymentUrl: s.url });
    }
    case 'delete':
      if (!o.paidAt) await expireCheckout(o.stripeSession);
      await Promise.all(photoKeys(o).map(k => photos().delete(k)));
      await orders().delete(o.id);
      if (o.draft) await index().delete('draft/' + o.draft);
      return json(200, { deleted: o.id });
    default:
      return json(400, { error: 'Unknown action' });
  }
};

export const config = { path: '/api/admin' };
