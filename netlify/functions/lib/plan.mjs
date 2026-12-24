// Builds the pack plan for a team: which cards go into which pack.
// Rules:
//  - one pack per player
//  - up to 12 players: every pack has every player's base card
//  - more than 12: each pack has 12 teammates; every player appears in exactly 12 packs
//  - every player has exactly one Rainbow, one Green and one Gold 1/1 in the team set
//  - every pack gets one Rainbow, one Green and one Gold, always three different players
import { FULL_ROSTER_MAX } from './config.mjs';

function randInt(n) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % n;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildPlan(n) {
  const idx = [...Array(n).keys()];
  const per = Math.min(n, FULL_ROSTER_MAX);
  const rotation = shuffle(idx);
  for (let attempt = 0; attempt < 100000; attempt++) {
    const gold = shuffle(idx), green = shuffle(idx), rainbow = shuffle(idx);
    let ok = true;
    for (let k = 0; k < n; k++) {
      if (new Set([gold[k], green[k], rainbow[k]]).size < 3) { ok = false; break; }
    }
    if (!ok) continue;
    return idx.map(k => ({
      pack: k + 1,
      base: shuffle(n <= FULL_ROSTER_MAX ? idx : [...Array(per).keys()].map(j => rotation[(k + j) % n])),
      rainbow: rainbow[k],
      green: green[k],
      gold: gold[k]
    }));
  }
  throw new Error('Could not build a pack plan');
}

export function cardsPerPack(n) {
  return Math.min(n, FULL_ROSTER_MAX) + 6; // base + coach + team + thank-you + rainbow + green + gold
}
