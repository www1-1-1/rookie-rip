// Customer and owner emails, sent with Resend (resend.com, free up to 3,000 emails a month).
// Without RESEND_API_KEY the emails are only written to the function log.
import { env, siteUrl, money, esc } from './config.mjs';

const BRAND = 'Rookie Rip';

async function send({ to, subject, html, text, replyTo }) {
  const key = env('RESEND_API_KEY');
  const from = env('FROM_EMAIL', 'Rookie Rip <orders@rookierip.com>');
  if (!key || !to) {
    console.log(`[email skipped: ${!key ? 'no RESEND_API_KEY' : 'no recipient'}] ${subject} -> ${to}`);
    return { skipped: true };
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text, reply_to: replyTo || env('REPLY_TO_EMAIL') || undefined })
  });
  if (!r.ok) console.error('Resend error', r.status, await r.text());
  return { ok: r.ok };
}

function layout(title, body) {
  return `<!doctype html><html><body style="margin:0;background:#f3efe6;font-family:Arial,Helvetica,sans-serif;color:#1a1410">
<div style="max-width:560px;margin:0 auto;padding:28px 18px">
<div style="background:#0b1019;color:#e9edf3;border-radius:14px 14px 0 0;padding:20px 24px;font-weight:900;letter-spacing:.12em;font-size:18px">ROOKIE RIP</div>
<div style="background:#fff;border-radius:0 0 14px 14px;padding:24px">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25">${title}</h1>
${body}
</div>
<p style="font-size:12px;color:#6b6257;text-align:center;margin-top:16px">${BRAND} · Custom trading card packs for youth teams<br>Reply to this email if you have any questions.</p>
</div></body></html>`;
}

const p = s => `<p style="margin:0 0 12px;font-size:15px;line-height:1.55">${s}</p>`;
const row = (a, b) => `<tr><td style="padding:6px 0;color:#6b6257;font-size:14px">${a}</td><td style="padding:6px 0;text-align:right;font-weight:700;font-size:14px">${b}</td></tr>`;
const btn = (href, label) => `<p style="margin:18px 0"><a href="${href}" style="display:inline-block;background:#e2b444;color:#1a1206;text-decoration:none;font-weight:800;padding:12px 20px;border-radius:999px">${label}</a></p>`;

const solo = o => o.kind === 'solo';
function teamName(o) {
  if (solo(o)) { const q = o.players[0] || {}; return `My Rookie Pack · ${q.f} ${q.l}`; }
  return `${o.team.town} ${o.team.team} ${o.team.age}`.trim();
}
// "the Riverside Tigers 10U packs" or "Jake's My Rookie Pack"
function what(o) { return solo(o) ? `${esc(o.players[0].f)}'s My Rookie Pack` : `the <b>${esc(teamName(o))}</b> packs`; }

function summary(o) {
  const n = o.players.length;
  if (solo(o)) return `<table style="width:100%;border-collapse:collapse;margin:8px 0 16px">
${row('Order', esc(o.id))}
${row('Product', 'My Rookie Pack, 10 cards')}
${row('Player', esc(`${o.players[0].f} ${o.players[0].l}`))}
${o.amountPaid != null ? row('Paid', money(o.amountPaid)) : row('Price', money(o.amount))}
</table>`;
  return `<table style="width:100%;border-collapse:collapse;margin:8px 0 16px">
${row('Order', esc(o.id))}
${row('Team', esc(teamName(o)))}
${row('Packs', `${n} sealed packs`)}
${row('Team boxes', String(Math.ceil(n / 20)))}
${o.amountPaid != null ? row('Paid', money(o.amountPaid)) : row('Price', money(o.amount))}
</table>`;
}

export function sendReserved(o) {
  const html = layout(`Your launch price is reserved, ${esc(o.contact.name.split(' ')[0])}!`,
    p(`Thanks for building ${what(o)}. We saved your cards and photos and we're holding the price of <b>${money(o.amount)}</b> for ${solo(o) ? 'your pack' : 'your team'}.`) +
    summary(o) +
    p(`Ordering opens soon. We'll email you a secure payment link, and your packs go to print as soon as it's paid. Nothing is charged until then.`) +
    p(`Need to change a name, number or photo? Just reply to this email.`));
  return send({ to: o.contact.email, subject: `Reserved: ${teamName(o)}${solo(o) ? '' : ' trading card packs'} (${o.id})`, html, text: `Your launch price is reserved for ${teamName(o)}. Order ${o.id}. We'll email you a payment link when ordering opens.` });
}

export function sendPaymentLink(o, url) {
  const html = layout(solo(o) ? 'Your rookie pack is ready to order' : 'Your team packs are ready to order',
    p(solo(o) ? `Ordering is open! Your rookie pack is saved exactly as you built it.` : `Ordering is open! Your <b>${esc(teamName(o))}</b> cards are saved exactly as you built them.`) +
    summary(o) + btn(url, `Pay ${money(o.amount)} and send to print`) +
    p(`The link works for 23 hours. If it expires, reply and we'll send a new one.`));
  return send({ to: o.contact.email, subject: `Ready to order: ${teamName(o)}${solo(o) ? '' : ' packs'} (${o.id})`, html, text: `Pay for order ${o.id}: ${url}` });
}

export function sendPaid(o) {
  const html = layout('Payment received. Your packs are going to print!',
    p(`Thank you! We received your payment for ${what(o)}.`) +
    summary(o) +
    p(`<b>What happens next</b>`) +
    p(`1. We check every photo and card by hand (1 business day). If a photo won't print well, we'll email you.<br>2. Your cards are printed, sealed into foil packs and boxed (about 7 to 10 business days).<br>3. ${solo(o) ? 'Your pack ships free in a padded mailer' : 'The team box ships free'} to ${esc(o.shipping && o.shipping.city ? o.shipping.city + ', ' + o.shipping.state : 'your address')} and you get a tracking number by email.`) +
    (solo(o) ? p(`Plan the reveal: a birthday, the last game, a big win. Every card in the pack is a different design, and the Gold Foil 1/1 is waiting at the back.`) : p(`Plan the reveal: hand out the sealed packs at the last game or the team party and let everyone rip at the same time. Every pack has a Gold 1/1 of a different teammate. Find your own Gold 1/1 and trade for it!`)));
  return send({ to: o.contact.email, subject: `Order confirmed: ${teamName(o)}${solo(o) ? '' : ' packs'} (${o.id})`, html, text: `Payment received for ${teamName(o)}, order ${o.id}. Printing takes 7 to 10 business days, then free shipping with tracking.` });
}

export function sendShipped(o) {
  const t = o.tracking || {};
  const link = t.url || (t.number ? `https://www.google.com/search?q=${encodeURIComponent((t.carrier || '') + ' ' + t.number)}` : '');
  const html = layout(solo(o) ? 'Your rookie pack is on the way!' : 'Your team box is on the way!',
    p(`${solo(o) ? 'Your rookie pack' : `The <b>${esc(teamName(o))}</b> packs`} just shipped${t.carrier ? ' with ' + esc(t.carrier) : ''}.`) +
    (t.number ? p(`Tracking number: <b>${esc(t.number)}</b>`) : '') + (link ? btn(link, 'Track the box') : '') +
    p(solo(o) ? `<b>Tip for the big day:</b> keep the pack sealed until the moment, and film the rip. The Gold Foil 1/1 is the last card.` : `<b>Tip for the big day:</b> keep the box closed until the party, hand one pack to each player, and film the rip. Kids love finding the Gold 1/1.`) +
    p(`We'd love to see it! Tag <b>@rookierip</b> or reply with your rip video. After the big day, an honest review (good or bad) helps other families decide, and it takes a minute.`) +
    btn(`${siteUrl()}/reviews.html?order=${encodeURIComponent(o.id)}#write`, 'Leave a review'));
  return send({ to: o.contact.email, subject: `Shipped: ${teamName(o)}${solo(o) ? '' : ' packs'} (${o.id})`, html, text: `Your packs shipped. ${t.carrier || ''} ${t.number || ''} ${link}` });
}

// Players were added after the order was paid: ask only for the difference.
export function sendExtraLink(o, url, cents) {
  const html = layout('Your added players are ready',
    p(`We added the new players to the <b>${esc(teamName(o))}</b> set. Their cards are in the same packs as the rest of the team, and the team now has ${o.players.length} sealed packs.`) +
    p(`The difference is <b>${money(cents)}</b>. Shipping stays free and your address stays the same.`) +
    btn(url, `Pay ${money(cents)}`) +
    p(`The link works for 23 hours. Your packs go to print once it's paid. Questions? Just reply.`));
  return send({ to: o.contact.email, subject: `Added players: ${teamName(o)} (${o.id})`, html, text: `Pay ${money(cents)} for the added players on order ${o.id}: ${url}` });
}

export function sendOwner(o, what) {
  const to = env('OWNER_EMAIL');
  const html = layout(`${what}: ${esc(teamName(o))}`,
    summary(o) +
    p(`Customer: ${esc(o.contact.name)} · ${esc(o.contact.email)}${o.contact.phone ? ' · ' + esc(o.contact.phone) : ''}`) +
    (o.contact.partyDate ? p(`Party or last game: <b>${esc(o.contact.partyDate)}</b>`) : '') +
    (o.contact.notes ? p(`Notes: ${esc(o.contact.notes)}`) : '') +
    btn(`${siteUrl()}/studio.html#${o.id}`, 'Open in the print studio'));
  return send({ to, subject: `[Rookie Rip] ${what}: ${teamName(o)} (${o.id})`, html, text: `${what}: ${teamName(o)} ${o.id}` });
}

// A parent left a review: the owner publishes or holds it in the studio.
export function sendReviewNotice(r) {
  const to = env('OWNER_EMAIL');
  const html = layout(`New ${r.rating}-star review to check`,
    p(`<b>${esc(r.name)}</b>${r.role ? ' · ' + esc(r.role) : ''}${r.verified ? ' · <b>verified order ' + esc(r.orderId) + '</b>' : r.orderId ? ' · order ' + esc(r.orderId) + ' (did not match)' : ''}`) +
    p('★'.repeat(r.rating) + '☆'.repeat(5 - r.rating)) + p(esc(r.text)) +
    p('Publish every genuine review, good or bad. Hold back only spam, abuse, or personal details about a child.') +
    btn(`${siteUrl()}/studio.html#reviews`, 'Open reviews in the studio'));
  return send({ to, subject: `[Rookie Rip] New ${r.rating}-star review from ${r.name}`, html, text: `${r.rating} stars from ${r.name}: ${r.text}` });
}

// Something needs the owner's attention (a dispute, a payment with no order).
export function sendAlert(subject, lines) {
  const to = env('OWNER_EMAIL');
  const html = layout(esc(subject), lines.map(l => p(esc(l))).join('') + p('Open your Stripe dashboard to see the details.'));
  return send({ to, subject: `[Rookie Rip] ACTION NEEDED: ${subject}`, html, text: subject + '\n' + lines.join('\n') });
}
