// Minimal Stripe client using the REST API (no extra package needed).
import { env, siteUrl, PER_PLAYER_CENTS, SOLO_CENTS } from './config.mjs';

export const paymentsOn = () => !!env('STRIPE_SECRET_KEY');

// Turn {a:{b:[1]}} into a=...&a[b][0]=1 the way Stripe expects.
function form(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

async function stripe(path, params) {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env('STRIPE_SECRET_KEY'),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form(params)
  });
  const data = await r.json();
  if (!r.ok) throw new Error('Stripe: ' + (data.error && data.error.message || r.status));
  return data;
}

// Short name for emails, Stripe and the studio.
export function orderName(order) {
  if (order.kind === 'solo') { const p = order.players[0] || {}; return `My Rookie Pack · ${p.f} ${p.l}`.trim(); }
  return `${order.team.town} ${order.team.team} ${order.team.age}`.trim();
}

// extra = { cents, players } charges only an added amount on an order that is already paid
// (players added after payment). Shipping address is already known, so none is asked.
export async function createCheckout(order, extra) {
  const base = siteUrl();
  const n = order.players.length;
  const name = orderName(order);
  const tax = env('STRIPE_TAX') === 'on' ? { tax_behavior: 'exclusive' } : {};
  let item;
  if (extra) item = { quantity: 1, price_data: { currency: 'usd', unit_amount: extra.cents, product_data: { name: `Added to your order · ${name}`, description: extra.label || 'Extra player packs added to your order' }, ...tax } };
  else if (order.kind === 'solo') item = { quantity: 1, price_data: { currency: 'usd', unit_amount: SOLO_CENTS, product_data: { name, description: 'One sealed foil pack of 10 cards, 10 different designs, with a Gold Foil 1/1. Free US shipping.' }, ...tax } };
  else item = { quantity: n, price_data: { currency: 'usd', unit_amount: PER_PLAYER_CENTS, product_data: { name: `Rookie Rip team packs · ${name}`, description: `One sealed foil pack per player (${n} packs), team box and free US shipping. Gold 1/1 in every pack.` }, ...tax } };
  const params = {
    mode: 'payment',
    client_reference_id: order.id,
    customer_email: order.contact.email,
    allow_promotion_codes: extra ? 'false' : 'true',
    billing_address_collection: 'auto',
    line_items: [item],
    metadata: { order_id: order.id, team: name, players: n, purpose: extra ? 'extra' : 'order' },
    payment_intent_data: { metadata: { order_id: order.id, purpose: extra ? 'extra' : 'order' }, description: `Rookie Rip ${order.id} · ${name}${extra ? ' · added' : ''}` },
    success_url: `${base}/thanks.html?order=${order.id}&paid=1${extra ? '&extra=1' : ''}`,
    cancel_url: `${base}/${order.kind === 'solo' ? '#mypack' : '#order'}`,
    expires_at: Math.floor(Date.now() / 1000) + 23 * 3600
  };
  if (!extra) {
    params.shipping_address_collection = { allowed_countries: ['US'] };
    params.phone_number_collection = { enabled: 'true' };
    params.shipping_options = [{
      shipping_rate_data: {
        display_name: 'Free US shipping',
        type: 'fixed_amount',
        fixed_amount: { amount: 0, currency: 'usd' },
        delivery_estimate: { minimum: { unit: 'business_day', value: 10 }, maximum: { unit: 'business_day', value: 18 } }
      }
    }];
  }
  if (env('STRIPE_TAX') === 'on') params.automatic_tax = { enabled: 'true' };
  const s = await stripe('checkout/sessions', params);
  return { id: s.id, url: s.url };
}

// Close an unpaid checkout page so an old link can no longer be paid.
export async function expireCheckout(sessionId) {
  if (!sessionId || !paymentsOn()) return;
  try { await stripe(`checkout/sessions/${encodeURIComponent(sessionId)}/expire`, {}); }
  catch (e) { console.log('expire skipped:', e.message); } // already paid, expired or closed
}

// Check the Stripe-Signature header against STRIPE_WEBHOOK_SECRET.
export async function verifyWebhook(raw, header) {
  const secret = env('STRIPE_WEBHOOK_SECRET');
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(',').map(p => p.split('=')).map(([k, ...v]) => [k, v.join('=')]));
  const t = parts.t;
  const sigs = header.split(',').filter(p => p.startsWith('v1=')).map(p => p.slice(3));
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${raw}`));
  const hex = Array.from(new Uint8Array(mac), b => b.toString(16).padStart(2, '0')).join('');
  return sigs.some(s => safeEqual(s, hex));
}

export function safeEqual(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
