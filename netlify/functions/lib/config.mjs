// Shared settings for all Rookie Rip functions.
// Prices are set here on the server so nobody can change them in the browser.
// Keep PER_PLAYER_CENTS in step with site/js/config.js (perPlayer).

export const PER_PLAYER_CENTS = 2100; // launch price, $21 per player
export const REGULAR_CENTS = 2500;    // regular price shown crossed out
export const MIN_PLAYERS = 8;         // minimum team order: 8 packs (smaller teams add a coach or sibling card)
export const MAX_PLAYERS = 35;
export const FULL_ROSTER_MAX = 12;    // up to 12 players every pack has every teammate
export const BOX_CAPACITY = 20;       // packs per team box
export const SOLO_CENTS = 2900;       // My Rookie Pack: one player, one pack of 10 cards. Keep SOLO_PRICE in the site in step.
export const SOLO_CARDS = 10;
export const SOLO_MAX_PHOTOS = 6;
export const SPORTS = ['baseball', 'softball', 'soccer', 'basketball', 'hockey', 'football'];

// Seasons roll forward by themselves: "Spring 2027", "Winter 2027" (Dec 2027 to Feb 2028).
// The site offers last season, this season and the next three; the server accepts last year to two years ahead.
const SEASON_NAMES = ['Spring', 'Summer', 'Fall', 'Winter'];
export function currentSeason(d = new Date()) {
  const m = d.getMonth(); let y = d.getFullYear(), i;
  if (m >= 2 && m <= 4) i = 0; else if (m >= 5 && m <= 7) i = 1; else if (m >= 8 && m <= 10) i = 2; else { i = 3; if (m < 2) y--; }
  return `${SEASON_NAMES[i]} ${y}`;
}
export function validSeason(s, d = new Date()) {
  const m = /^(Spring|Summer|Fall|Winter) (\d{4})$/.exec(String(s || ''));
  if (!m) return false;
  const y = Number(m[2]), now = d.getFullYear();
  return y >= now - 1 && y <= now + 2;
}

// Read an environment variable set in Netlify (Site configuration > Environment variables).
export function env(name, fallback = '') {
  try {
    if (globalThis.Netlify && Netlify.env && Netlify.env.get(name) != null) return Netlify.env.get(name);
  } catch (e) { /* not running on Netlify */ }
  return process.env[name] ?? fallback;
}

export function siteUrl() {
  return (env('SITE_URL') || env('URL') || '').replace(/\/$/, '');
}

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

export function orderId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'RR-' + Array.from(bytes, b => abc[b % abc.length]).join('');
}

export const money = cents => '$' + (cents / 100).toFixed(cents % 100 ? 2 : 0);

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
