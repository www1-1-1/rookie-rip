// Admin API for the print studio (studio.html). Every call needs the ADMIN_TOKEN.
// GET  /api/admin            -> list of orders (short)
// GET  /api/admin?id=RR-...  -> one full order
// POST /api/admin {action, id, ...}
//   action "status"       {status, carrier?, number?, url?}  ("shipped" emails the customer)
//   action "note"         {note}
//   action "payment-link" -> creates a Stripe Checkout link for a reservation and emails it
//   action "edit-player"  {index, f, l, n, pos}  fix a typo after a customer email
//   action "add-player"   {player: {f, l, n, pos, photo|nophoto}}  team orders only; the photo is uploaded
//                         first with /api/upload-photo?draft=<order.draft>. Paid order: the price difference
//                         becomes extraDue (send it with "extra-link").
//   action "remove-player" {index}
//   action "extra-link"   -> Stripe link for extraDue on a paid order, emailed to the customer
//   action "delete"       -> removes the order and its photos
// GET  /api/admin?reviews=1 -> every review (pending, published, hidden)
// POST {action:"review", rid, state?: published|hidden|pending|delete, reply?}
import { json, money, PER_PLAYER_CENTS, MIN_PLAYERS, MAX_PLAYERS } from './lib/config.mjs';
import { requireAdmin } from './lib/auth.mjs';
import { getOrder, saveOrder, listOrders, orders, photos, photoKeys, index, reviews, listReviews } from './lib/store.mjs';
import { paymentsOn, createCheckout, expireCheckout, orderName } from './lib/stripe.mjs';
import { sendShipped, sendPaymentLink, sendExtraLink } from './lib/email.mjs';
import { readPlayer } from './lib/order-input.mjs';
import { buildPlan } from './lib/plan.mjs';

const LOCKED = ['sent_to_printer', 'printing', 'shipped', 'delivered', 'cancelled', 'refunded'];

const STATUSES = ['reserved', 'awaiting_payment', 'payment_expired', 'paid', 'checked', 'sent_to_printer', 'printing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export default async (req) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const url = new URL(req.url);

  if (req.method === 'GET' && url.searchParams.get('reviews')) return json(200, await listReviews());
  if (req.method === 'GET') {
    const id = url.searchParams.get('id');
    if (id) {
      const o = await getOrder(id);
      return o ? json(200, o) : json(404, { error: 'Not found' });
    }
    const all = await listOrders();
    return json(200, all.map(o => ({
      id: o.id, createdAt: o.createdAt, status: o.status, players: o.players.length, kind: o.kind || 'team',
      team: orderName(o), sport: o.team.sport, extraDue: o.extraDue || 0,
      name: o.contact.name, email: o.contact.email, amount: o.amountPaid ?? o.amount, partyDate: o.contact.partyDate
    })));
  }

  if (req.method !== 'POST') return json(405, { error: 'Use GET or POST' });
  const b = await req.json().catch(() => ({}));
  if (b.action === 'review') {
    // Publish, hold back or delete a review, or answer it publicly.
    const key = 'r/' + String(b.rid || '').replace(/[^a-z0-9-]/gi, '');
    const r = await reviews().get(key, { type: 'json' });
    if (!r) return json(404, { error: 'Review not found' });
    if (b.state === 'delete') { await reviews().delete(key); return json(200, { deleted: r.id }); }
    if (b.state) { if (!['published', 'hidden', 'pending'].includes(b.state)) return json(400, { error: 'Unknown review state' }); r.state = b.state; }
    if (b.reply != null) r.reply = String(b.reply).replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, '').trim().slice(0, 600);
    r.updatedAt = new Date().toISOString();
    await reviews().setJSON(key, r);
    return json(200, r);
  }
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
    case 'add-player':
    case 'remove-player': {
      if (o.kind === 'solo') return json(400, { error: 'A My Rookie Pack has one player. Edit the name instead.' });
      if (LOCKED.includes(o.status) && b.force !== true) return json(400, { error: `The order is "${o.status}". Change the roster only before it goes to the printer.` });
      const n0 = o.players.length;
      if (b.action === 'add-player') {
        if (n0 >= MAX_PLAYERS) return json(400, { error: `Teams can have up to ${MAX_PLAYERS} players` });
        let p;
        try { p = await readPlayer(b.player, o.draft, 'New player'); } catch (e) { return json(400, { error: e.message }); }
        o.players.push(p);
        log('player_added', { player: `${p.f} ${p.l}` });
      } else {
        const i = Number(b.index);
        if (!o.players[i]) return json(400, { error: 'No such player' });
        if (n0 <= MIN_PLAYERS) return json(400, { error: `Teams need at least ${MIN_PLAYERS} players` });
        const [p] = o.players.splice(i, 1);
        if (p.photo && p.photo.key) await photos().delete(p.photo.key);
        log('player_removed', { player: `${p.f} ${p.l}` });
      }
      o.plan = buildPlan(o.players.length);
      const delta = (o.players.length - n0) * PER_PLAYER_CENTS;
      if (o.paidAt) {
        o.extraDue = Math.max(0, (o.extraDue || 0) + delta);
        if (delta < 0) (o.history).push({ at: new Date().toISOString(), status: o.status, note: `Player removed after payment. Refund ${money(-delta)} in Stripe if you agreed to.` });
        if (o.extraSession) { await expireCheckout(o.extraSession); o.extraSession = null; }
      } else {
        o.amount = o.players.length * PER_PLAYER_CENTS;
        if (o.stripeSession) { await expireCheckout(o.stripeSession); o.stripeSession = null; if (o.status === 'awaiting_payment') o.status = 'reserved'; }
      }
      await saveOrder(o);
      return json(200, o);
    }
    case 'extra-link': {
      if (!paymentsOn()) return json(400, { error: 'Turn on payments first: add STRIPE_SECRET_KEY in Netlify' });
      if (!o.paidAt) return json(400, { error: 'Not paid yet. Use "Send payment link" for the whole order.' });
      if (!(o.extraDue > 0)) return json(400, { error: 'Nothing extra to pay' });
      if (o.extraSession) await expireCheckout(o.extraSession);
      const added = Math.round(o.extraDue / PER_PLAYER_CENTS);
      const s = await createCheckout(o, { cents: o.extraDue, label: `${added} added player pack${added === 1 ? '' : 's'}, same sealed packs as the rest of the team` });
      o.extraSession = s.id;
      log('extra_link_sent', { amount: o.extraDue });
      await saveOrder(o);
      await sendExtraLink(o, s.url, o.extraDue);
      return json(200, { ...o, paymentUrl: s.url });
    }
    case 'delete':
      if (!o.paidAt) await expireCheckout(o.stripeSession);
      if (o.extraSession) await expireCheckout(o.extraSession);
      await Promise.all(photoKeys(o).map(k => photos().delete(k)));
      await orders().delete(o.id);
      if (o.draft) await index().delete('draft/' + o.draft);
      return json(200, { deleted: o.id });
    default:
      return json(400, { error: 'Unknown action' });
  }
};

export const config = { path: '/api/admin' };
