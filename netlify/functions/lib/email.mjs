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

function teamName(o) { return `${o.team.town} ${o.team.team} ${o.team.age}`.trim(); }

function summary(o) {
  const n = o.players.length;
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
    p(`Thanks for building the <b>${esc(teamName(o))}</b> packs. We saved your cards and photos and we're holding the launch price of <b>${money(o.amount)}</b> for your team.`) +
    summary(o) +
    p(`Ordering opens soon. We'll email you a secure payment link, and your packs go to print as soon as it's paid. Nothing is charged until then.`) +
    p(`Need to change a name, number or photo? Just reply to this email.`));
  return send({ to: o.contact.email, subject: `Reserved: ${teamName(o)} trading card packs (${o.id})`, html, text: `Your launch price is reserved for ${teamName(o)}. Order ${o.id}. We'll email you a payment link when ordering opens.` });
}

export function sendPaymentLink(o, url) {
  const html = layout('Your team packs are ready to order',
    p(`Ordering is open! Your <b>${esc(teamName(o))}</b> cards are saved exactly as you built them.`) +
    summary(o) + btn(url, `Pay ${money(o.amount)} and send to print`) +
    p(`The link works for 23 hours. If it expires, reply and we'll send a new one.`));
  return send({ to: o.contact.email, subject: `Ready to order: ${teamName(o)} packs (${o.id})`, html, text: `Pay for order ${o.id}: ${url}` });
}

export function sendPaid(o) {
  const html = layout('Payment received. Your packs are going to print!',
    p(`Thank you! We received your payment for the <b>${esc(teamName(o))}</b>.`) +
    summary(o) +
    p(`<b>What happens next</b>`) +
    p(`1. We check every photo and card by hand (1 business day). If a photo won't print well, we'll email you.<br>2. Your cards are printed, sealed into foil packs and boxed (about 7 to 10 business days).<br>3. The team box ships free to ${esc(o.shipping && o.shipping.city ? o.shipping.city + ', ' + o.shipping.state : 'your address')} and you get a tracking number by email.`) +
    p(`Plan the reveal: hand out the sealed packs at the last game or the team party and let everyone rip at the same time. Every pack has a Gold 1/1 of a different teammate. Find your own Gold 1/1 and trade for it!`));
  return send({ to: o.contact.email, subject: `Order confirmed: ${teamName(o)} packs (${o.id})`, html, text: `Payment received for ${teamName(o)}, order ${o.id}. Printing takes 7 to 10 business days, then free shipping with tracking.` });
}

export function sendShipped(o) {
  const t = o.tracking || {};
  const link = t.url || (t.number ? `https://www.google.com/search?q=${encodeURIComponent((t.carrier || '') + ' ' + t.number)}` : '');
  const html = layout('Your team box is on the way!',
    p(`The <b>${esc(teamName(o))}</b> packs just shipped${t.carrier ? ' with ' + esc(t.carrier) : ''}.`) +
    (t.number ? p(`Tracking number: <b>${esc(t.number)}</b>`) : '') + (link ? btn(link, 'Track the box') : '') +
    p(`<b>Tip for the big day:</b> keep the box closed until the party, hand one pack to each player, and film the rip. Kids love finding the Gold 1/1.`) +
    p(`We'd love to see it! Tag <b>@rookierip</b> or reply with your rip video. If your team had fun, a quick review helps other teams find us.`));
  return send({ to: o.contact.email, subject: `Shipped: ${teamName(o)} packs (${o.id})`, html, text: `Your packs shipped. ${t.carrier || ''} ${t.number || ''} ${link}` });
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

// Something needs the owner's attention (a dispute, a payment with no order).
export function sendAlert(subject, lines) {
  const to = env('OWNER_EMAIL');
  const html = layout(esc(subject), lines.map(l => p(esc(l))).join('') + p('Open your Stripe dashboard to see the details.'));
  return send({ to, subject: `[Rookie Rip] ACTION NEEDED: ${subject}`, html, text: subject + '\n' + lines.join('\n') });
}
