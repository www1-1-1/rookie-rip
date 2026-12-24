// Checks and cleans an order sent from the website. Never trust the browser.
import { SPORTS, SEASONS, MIN_PLAYERS, MAX_PLAYERS, PER_PLAYER_CENTS } from './config.mjs';
import { photos } from './store.mjs';

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const color = v => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
const num = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };

async function photoRef(ph, draft, required, label) {
  if (!ph || !ph.key) { if (required) throw new Error(`${label} needs a photo`); return null; }
  const key = String(ph.key);
  if (!key.startsWith(draft + '/') || key.includes('..')) throw new Error(`${label}: bad photo reference`);
  const meta = await photos().getMetadata(key);
  if (!meta) throw new Error(`${label}: photo upload missing, please upload it again`);
  return {
    key,
    x: num(ph.x, 0, 100, 50), y: num(ph.y, 0, 100, 35), z: num(ph.z, 1, 3, 1),
    w: Math.round(num(ph.w, 1, 20000, 0)), h: Math.round(num(ph.h, 1, 20000, 0))
  };
}

export async function readOrder(body) {
  const draft = clean(body.draft, 48);
  if (!/^[a-z0-9-]{8,48}$/i.test(draft)) throw new Error('Missing draft id');
  const t = body.team || {};
  if (!SPORTS.includes(t.sport)) throw new Error('Pick a sport');
  const team = {
    sport: t.sport,
    team: clean(t.team, 18) || 'Team',
    town: clean(t.town, 22),
    age: clean(t.age, 8),
    season: SEASONS.includes(t.season) ? t.season : SEASONS[0],
    c1: color(t.c1) || '#f26a1b',
    c2: color(t.c2) || '#16120f'
  };
  const list = Array.isArray(body.players) ? body.players : [];
  if (list.length < MIN_PLAYERS || list.length > MAX_PLAYERS) throw new Error(`Teams need ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  const players = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i] || {};
    const f = clean(p.f, 12), l = clean(p.l, 14);
    if (!f || !l) throw new Error(`Player ${i + 1} needs a first and last name`);
    players.push({ f, l, n: clean(p.n, 2).replace(/\D/g, ''), pos: clean(p.pos, 5), photo: await photoRef(p.photo, draft, true, `${f} ${l}`) });
  }
  const c = body.coach || {};
  const coach = { f: clean(c.f, 14), l: clean(c.l, 14), photo: await photoRef(c.photo, draft, false, 'Coach') };
  if (!coach.l) throw new Error("Add the coach's last name");
  const teamPhoto = await photoRef(body.teamPhoto, draft, false, 'Team photo');
  const k = body.contact || {};
  const contact = {
    name: clean(k.name, 60),
    email: clean(k.email, 120).toLowerCase(),
    phone: clean(k.phone, 24),
    state: clean(k.state, 2).toUpperCase(),
    partyDate: /^\d{4}-\d{2}-\d{2}$/.test(k.partyDate || '') ? k.partyDate : '',
    notes: clean(k.notes, 500)
  };
  if (!contact.name) throw new Error('Add your name');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.email)) throw new Error('Add a valid email');
  if (body.consent !== true) throw new Error('Please confirm you have permission to use the photos and names');
  if (body.proofed !== true) throw new Error('Please confirm you checked the names, numbers and photos');
  return {
    draft, team, players, coach, teamPhoto, contact,
    consent: { at: new Date().toISOString(), text: 'Has permission from each family to use these names and photos on printed cards; agrees to the Terms and Refund Policy. Checked every name, number and photo in the preview; cards print as shown.' },
    amount: players.length * PER_PLAYER_CENTS
  };
}
