// Checks and cleans an order sent from the website. Never trust the browser.
// Two kinds: a team set (8 to 35 players) and a My Rookie Pack (kind 'solo': one player, 10 cards).
import { SPORTS, validSeason, currentSeason, MIN_PLAYERS, MAX_PLAYERS, PER_PLAYER_CENTS, SOLO_CENTS, SOLO_CARDS, SOLO_MAX_PHOTOS } from './config.mjs';
import { photos } from './store.mjs';

export const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const color = v => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
const num = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };

export async function photoRef(ph, draft, required, label) {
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

// One player row from the team builder or the studio. A family can opt out of the photo:
// the card then prints a silhouette with the jersey number.
export async function readPlayer(p, draft, label) {
  p = p || {};
  const f = clean(p.f, 12), l = clean(p.l, 14);
  if (!f || !l) throw new Error(`${label} needs a first and last name`);
  const out = { f, l, n: clean(p.n, 2).replace(/\D/g, ''), pos: clean(p.pos, 5) };
  if (p.nophoto === true && !(p.photo && p.photo.key)) { out.photo = null; out.nophoto = true; }
  else out.photo = await photoRef(p.photo, draft, true, `${f} ${l}`);
  return out;
}

export async function readOrder(body) {
  const draft = clean(body.draft, 48);
  if (!/^[a-z0-9-]{8,48}$/i.test(draft)) throw new Error('Missing draft id');
  const solo = body.kind === 'solo';
  const t = body.team || {};
  if (!SPORTS.includes(t.sport)) throw new Error('Pick a sport');
  const team = {
    sport: t.sport,
    team: clean(t.team, 18) || (solo ? 'Rookie' : 'Team'),
    town: clean(t.town, 22),
    age: clean(t.age, 8),
    season: validSeason(t.season) ? t.season : currentSeason(),
    c1: color(t.c1) || '#f26a1b',
    c2: color(t.c2) || '#16120f'
  };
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
  if (body.consent !== true) throw new Error(solo ? 'Please confirm you are the parent or guardian and agree to the Terms' : 'Please confirm you have permission to use the photos and names');
  if (body.proofed !== true) throw new Error('Please confirm you checked the names, numbers and photos');

  if (solo) {
    const p = (Array.isArray(body.players) && body.players[0]) || {};
    const f = clean(p.f, 12), l = clean(p.l, 14);
    if (!f || !l) throw new Error("Add your player's first and last name");
    const player = { f, l, n: clean(p.n, 2).replace(/\D/g, ''), pos: clean(p.pos, 5) };
    const list = Array.isArray(body.photos) ? body.photos : [];
    if (!list.length) throw new Error('Add at least one photo');
    if (list.length > SOLO_MAX_PHOTOS) throw new Error(`Use up to ${SOLO_MAX_PHOTOS} photos`);
    const pics = [];
    for (let i = 0; i < list.length; i++) { const r = await photoRef(list[i], draft, true, `Photo ${i + 1}`); pics.push({ key: r.key, w: r.w, h: r.h }); }
    const cl = Array.isArray(body.cards) ? body.cards : [];
    const cards = [];
    for (let i = 0; i < SOLO_CARDS; i++) {
      const c = cl[i] || {};
      cards.push({
        photo: Math.round(num(c.photo, 0, pics.length - 1, 0)),
        x: c.x == null ? null : num(c.x, 0, 100, 50), y: c.y == null ? null : num(c.y, 0, 100, 35), z: c.z == null ? null : num(c.z, 1, 3, 1)
      });
    }
    return {
      kind: 'solo', draft, team, players: [player], photos: pics, cards, coach: null, teamPhoto: null, contact,
      consent: { at: new Date().toISOString(), text: "Parent or guardian of this player; agrees to have the player's name and photos printed on cards; agrees to the Terms and Refund Policy. Checked all 10 cards in the preview; cards print as shown." },
      amount: SOLO_CENTS
    };
  }

  const list = Array.isArray(body.players) ? body.players : [];
  if (list.length < MIN_PLAYERS || list.length > MAX_PLAYERS) throw new Error(`Teams need ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  const players = [];
  for (let i = 0; i < list.length; i++) players.push(await readPlayer(list[i], draft, `Player ${i + 1}`));
  const c = body.coach || {};
  const coach = { f: clean(c.f, 14), l: clean(c.l, 14), photo: await photoRef(c.photo, draft, false, 'Coach') };
  if (!coach.l) throw new Error("Add the coach's last name");
  const teamPhoto = await photoRef(body.teamPhoto, draft, false, 'Team photo');
  return {
    kind: 'team', draft, team, players, coach, teamPhoto, contact,
    consent: { at: new Date().toISOString(), text: 'Has permission from each family to use these names and photos on printed cards; agrees to the Terms and Refund Policy. Checked every name, number and photo in the preview; cards print as shown.' },
    amount: players.length * PER_PLAYER_CENTS
  };
}
