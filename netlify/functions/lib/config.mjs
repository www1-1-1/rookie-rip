// Shared settings for all Rookie Rip functions.
// Prices are set here on the server so nobody can change them in the browser.
// Keep PER_PLAYER_CENTS in step with site/js/config.js (perPlayer).

export const PER_PLAYER_CENTS = 2100; // launch price, $21 per player
export const REGULAR_CENTS = 2500;    // regular price shown crossed out
export const MIN_PLAYERS = 6;
export const MAX_PLAYERS = 35;
export const FULL_ROSTER_MAX = 12;    // up to 12 players every pack has every teammate
export const BOX_CAPACITY = 20;       // packs per team box
export const SPORTS = ['baseball', 'softball', 'soccer', 'basketball', 'hockey', 'football'];
export const SEASONS = ['Spring 2027', 'Summer 2027', 'Fall 2027', 'Winter 2027'];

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
