/* Rookie Rip · My Rookie Pack
   One player, one sealed pack, 10 cards that each look different:
   different layouts, frames, graphics and photos. Drawn at 300 dpi with 1/8" bleed,
   the same files the website preview shows and the printer gets.
   Needs js/print-render.js first (it shares the drawing helpers). */
(function () {
  'use strict';
  const R = window.RRPrint, h = R._h;
  const { F, LABEL, ICON, mix, rgb, lin, rr, font, spacing, fit, svgImg, motifSvg, cover, silver, scriptText, pill, ctxOf, canvas, band, foot, wrapText, slug, pad2, csv, toBlob } = h;

  const STYLES = [
    { id: 'classic', title: 'Base Card', blurb: 'The base card. Every collection starts here.' },
    { id: 'debut', title: 'Rookie Debut', blurb: 'Rookie debut. Remember where it all started.' },
    { id: 'action', title: 'Action Shot', blurb: 'Caught in the moment. Full speed, all heart.', land: true },
    { id: 'retro', title: 'Retro', blurb: 'Old-school style for a new-school star.' },
    { id: 'profile', title: 'Scouting Report', blurb: 'Scouting report: hustle, heart and a whole lot of game.' },
    { id: 'number', title: 'Jersey Number', blurb: 'The number on the jersey. The name on the back.' },
    { id: 'electric', title: 'Electric', blurb: 'Pure energy. Watch out when this one gets going.' },
    { id: 'rainbow', title: 'Rainbow Foil', blurb: 'Rainbow Foil. One of one for {f}.', foil: 'rainbow holographic' },
    { id: 'green', title: 'Green Foil', blurb: 'Green Foil. One of one for {f}.', foil: 'green foil' },
    { id: 'gold', title: 'Gold Foil 1/1', blurb: 'Gold Foil 1/1. The only one in the whole world.', foil: 'gold foil' }
  ];
  // A good starting crop for each style (the parent can move and zoom every card).
  const DEFAULT_CROP = { classic: [50, 35, 1], debut: [50, 30, 1], action: [50, 40, 1], retro: [50, 32, 1.1], profile: [50, 30, 1.35], number: [50, 30, 1.1], electric: [50, 35, 1.05], rainbow: [50, 35, 1.15], green: [50, 35, 1.25], gold: [50, 33, 1.35] };

  const rgba = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
  const POSNAME = { P: 'Pitcher', C: 'Catcher', '1B': 'First base', '2B': 'Second base', '3B': 'Third base', SS: 'Shortstop', LF: 'Left field', CF: 'Center field', RF: 'Right field', OF: 'Outfield', GK: 'Goalkeeper', ST: 'Striker', QB: 'Quarterback', PG: 'Point guard', G: 'Goalie' };
  function ctx(o) { const c = ctxOf(o); c.total = STYLES.length; return c; }
  const upper = s => String(s || '').toUpperCase();

  function portrait() { const W = 825, H = 1125, u = 7.5, B = 37.5, cv = canvas(W, H); return { W, H, u, B, cv, g: cv.getContext('2d'), X: t => B + t * u }; }
  function landscape() { const W = 1125, H = 825, u = 10.5, B = 37.5, cv = canvas(W, H); return { W, H, u, B, cv, g: cv.getContext('2d'), X: t => B + t * u }; }

  // Photo into any clip path; a soft silhouette if the photo is missing.
  function photoIn(g, img, crop, x, y, w, hh, c) {
    if (img) cover(g, img, x, y, w, hh, crop.x, crop.y, crop.z);
    else {
      g.fillStyle = lin(g, x, y, w, hh, 160, [[0, mix(c.c2, c.c1, .7)], [1, c.c2]]); g.fillRect(x, y, w, hh);
      g.fillStyle = 'rgba(255,255,255,.2)'; const cx = x + w / 2, cy = y + hh * .38, r = Math.min(w, hh) * .16;
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, y + hh * .95, r * 2.3, r * 1.9, 0, Math.PI, 0); g.fill();
    }
  }
  function star(g, cx, cy, r, inner = .45) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * inner : r; g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); }
    g.closePath();
  }
  function bolt(g, x, y, s, rot, fill, stroke, lw) {
    g.save(); g.translate(x, y); g.rotate(rot * Math.PI / 180); g.scale(s, s);
    g.beginPath(); [[0, 0], [6, 0], [3.6, 5.2], [7.4, 5.2], [-.6, 15], [1.8, 7.6], [-1.8, 7.6]].forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = lw / s; g.strokeStyle = stroke; g.stroke(); g.fillStyle = fill; g.fill(); g.restore();
  }
  function label(g, text, x, y, size, color, ls = .2, align = 'left', weight = 700) {
    font(g, weight, size, F.label); spacing(g, ls * size); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(text, x, y); spacing(g, 0);
  }

  /* ---------- 2. Rookie Debut: full-bleed photo with an RC shield ---------- */
  async function debut(o, p, img, crop) {
    const { W, H, u, g, cv, X } = portrait(), c = ctx(o);
    g.fillStyle = c.c2; g.fillRect(0, 0, W, H);
    photoIn(g, img, crop, 0, 0, W, H, c);
    g.fillStyle = lin(g, 0, 0, W, H, 180, [[0, 'rgba(0,0,0,.38)'], [.2, 'rgba(0,0,0,0)'], [.52, 'rgba(0,0,0,0)'], [.76, rgba(c.c2, .86)], [1, c.c2]]); g.fillRect(0, 0, W, H);
    g.strokeStyle = c.c1; g.lineWidth = 1.1 * u; rr(g, X(3.6), X(3.6), 92.8 * u, 132.8 * u, 3 * u); g.stroke();
    // RC shield
    const sx = X(7.5), sy = X(7.5), sw = 17 * u, sh = 21 * u;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + sw, sy); g.lineTo(sx + sw, sy + sh * .58); g.quadraticCurveTo(sx + sw, sy + sh * .86, sx + sw / 2, sy + sh); g.quadraticCurveTo(sx, sy + sh * .86, sx, sy + sh * .58); g.closePath();
    g.fillStyle = c.c1; g.fill(); g.lineWidth = .8 * u; g.strokeStyle = '#ffffff'; g.stroke();
    font(g, 900, 10 * u, F.display); spacing(g, 0); g.fillStyle = c.c2; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('RC', sx + sw / 2, sy + 10.6 * u);
    label(g, 'ROOKIE', sx + sw / 2, sy + 15.4 * u, 2.7 * u, c.c2, .18, 'center');
    await pill(g, X(92.5), X(7.5), u, c.S.sport, c.short, 4.2, [.8, 2.4, .8, 1.2], 1.4, 4.8);
    // name block
    label(g, 'ROOKIE DEBUT', X(8), X(103), 3.6 * u, c.c1, .3);
    if (p.n || p.pos) {
      const t = [p.n ? '#' + p.n : '', p.pos].filter(Boolean).join(' · '); font(g, 900, 4.4 * u, F.display); spacing(g, .04 * 4.4 * u);
      const tw = g.measureText(t).width, bw = tw + 4 * u, bx = X(92) - bw; g.fillStyle = c.c1; rr(g, bx, X(98.4), bw, 6.4 * u, 1.2 * u); g.fill();
      g.fillStyle = c.c2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, bx + bw / 2, X(101.8)); spacing(g, 0);
    }
    scriptText(g, p.f, X(7.5), X(105), 15 * u, 62 * u, '#ffffff', c.c2, 1.4 * u, -7, u);
    const fb = fit(g, upper(p.l), 84 * u, 900, 17 * u, F.display, .02); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(upper(p.l), X(8), X(131.5)); spacing(g, 0); void fb;
    return cv;
  }

  /* ---------- 3. Action Shot: landscape, slanted photo and speed stripes ---------- */
  async function action(o, p, img, crop) {
    const { W, H, u, g, cv, X } = landscape(), c = ctx(o);
    g.fillStyle = lin(g, 0, 0, W, H, 160, [[0, c.c2], [1, mix(c.c2, c.c1, .78)]]); g.fillRect(0, 0, W, H);
    // speed stripes
    g.save(); for (let i = 0; i < 9; i++) { const x0 = X(-12 + i * 4.6); g.fillStyle = rgba(c.c1, i % 2 ? .18 : .42); g.beginPath(); g.moveTo(x0 + 18 * u, 0); g.lineTo(x0 + 20.2 * u, 0); g.lineTo(x0 + 6.2 * u, H); g.lineTo(x0 + 4 * u, H); g.closePath(); g.fill(); } g.restore();
    // giant number outline
    if (p.n) { font(g, 900, 44 * u, F.display); spacing(g, 0); g.textAlign = 'left'; g.textBaseline = 'top'; g.lineWidth = .8 * u; g.strokeStyle = rgba(c.c1, .9); g.strokeText(p.n, X(4), X(1)); }
    // photo with a slanted left edge
    const px0 = X(32), px1 = X(19);
    g.save(); g.beginPath(); g.moveTo(px0, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(px1, H); g.closePath(); g.clip();
    photoIn(g, img, crop, px1, 0, W - px1, H, c);
    g.fillStyle = lin(g, 0, 0, W, H, 180, [[0, 'rgba(0,0,0,.25)'], [.25, 'rgba(0,0,0,0)'], [.62, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]); g.fillRect(0, 0, W, H);
    g.restore();
    g.fillStyle = c.c1; g.beginPath(); g.moveTo(px0 - 1.6 * u, 0); g.lineTo(px0 + .6 * u, 0); g.lineTo(px1 + .6 * u, H); g.lineTo(px1 - 1.6 * u, H); g.closePath(); g.fill();
    // vertical ACTION
    g.save(); g.translate(X(6.5), X(66)); g.rotate(-Math.PI / 2); font(g, 900, 8.4 * u, F.display); spacing(g, .14 * 8.4 * u); g.fillStyle = c.c1; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('ACTION', 0, 0); g.restore(); spacing(g, 0);
    await pill(g, X(96), X(4.5), u, c.S.sport, c.short, 3, [.6, 1.8, .6, .9], 1, 3.4);
    // name panel
    const ny = X(51.5), nh = 14.5 * u, nx = X(12), nw = 60 * u;
    g.fillStyle = rgba(c.c2, .9); g.beginPath(); g.moveTo(nx + 3 * u, ny); g.lineTo(nx + nw + 3 * u, ny); g.lineTo(nx + nw, ny + nh); g.lineTo(nx, ny + nh); g.closePath(); g.fill();
    g.fillStyle = c.c1; g.fillRect(nx, ny + nh - .9 * u, nw, .9 * u);
    label(g, upper(p.f), nx + 3.6 * u, ny + 4.6 * u, 3.4 * u, c.c1, .2);
    fit(g, upper(p.l), nw - 7 * u, 900, 8.6 * u, F.display, .02); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(upper(p.l), nx + 3.2 * u, ny + 12.4 * u); spacing(g, 0);
    const meta = [p.pos, p.n ? '#' + p.n : '', c.S.team].filter(Boolean).join(' · ').toUpperCase();
    font(g, 800, 3.6 * u, F.display); spacing(g, .1 * 3.6 * u); const mw = g.measureText(meta).width + 3.6 * u;
    g.fillStyle = c.c1; rr(g, X(96) - mw, X(61.5), mw, 5.6 * u, 1 * u); g.fill(); g.fillStyle = c.c2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(meta, X(96) - mw / 2, X(64.4)); spacing(g, 0);
    return cv;
  }

  /* ---------- 4. Retro: cream card stock, thick frame, ribbon banner ---------- */
  async function retro(o, p, img, crop) {
    const { W, H, u, g, cv, X } = portrait(), c = ctx(o), cream = '#f3e9d2', ink = mix(c.c2, '#2a2118', .7);
    g.fillStyle = cream; g.fillRect(0, 0, W, H);
    g.fillStyle = c.c1; rr(g, X(2.6), X(2.6), 94.8 * u, 134.8 * u, 4.2 * u); g.fill();
    g.fillStyle = cream; rr(g, X(6), X(6), 88 * u, 128 * u, 3 * u); g.fill();
    g.save(); g.globalAlpha = .06; g.fillStyle = '#7a5a2a'; for (let i = 0; i < 1400; i++) { const x = X(6) + ((i * 97) % 880) / 10 * u, y = X(6) + ((i * 61) % 1280) / 10 * u; g.fillRect(x, y, .35 * u, .35 * u); } g.restore();
    // stars over the photo
    g.fillStyle = c.c1; [[X(40), X(8.4)], [X(50), X(8.1)], [X(60), X(8.4)]].forEach(([x, y]) => { star(g, x, y, 1.3 * u); g.fill(); });
    // photo
    const px = X(10.5), py = X(11), pw = 79 * u, ph = 89 * u;
    g.fillStyle = ink; rr(g, px - 1.2 * u, py - 1.2 * u, pw + 2.4 * u, ph + 2.4 * u, 6.6 * u); g.fill();
    g.save(); rr(g, px, py, pw, ph, 5.6 * u); g.clip(); photoIn(g, img, crop, px, py, pw, ph, c);
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,196,120,.38)'; g.fillRect(px, py, pw, ph); g.globalCompositeOperation = 'source-over';
    g.fillStyle = lin(g, px, py, pw, ph, 180, [[0, 'rgba(0,0,0,0)'], [.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]); g.fillRect(px, py, pw, ph);
    g.restore();
    scriptText(g, c.S.team, X(12), X(87), 13 * u, 54 * u, c.c1, '#ffffff', 1.6 * u, -8, u);
    // ribbon
    const ry = X(105), rh = 14 * u, rx0 = X(7.5), rx1 = X(92.5), nd = 3.2 * u;
    g.fillStyle = mix(c.c2, '#000000', .6); g.beginPath(); g.moveTo(rx0 - 2 * u, ry + 2.4 * u); g.lineTo(rx0 + 6 * u, ry + 2.4 * u); g.lineTo(rx0 + 6 * u, ry + rh + 2.4 * u); g.lineTo(rx0 - 2 * u, ry + rh + 2.4 * u); g.lineTo(rx0 + nd - 2 * u, ry + rh / 2 + 2.4 * u); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(rx1 + 2 * u, ry + 2.4 * u); g.lineTo(rx1 - 6 * u, ry + 2.4 * u); g.lineTo(rx1 - 6 * u, ry + rh + 2.4 * u); g.lineTo(rx1 + 2 * u, ry + rh + 2.4 * u); g.lineTo(rx1 - nd + 2 * u, ry + rh / 2 + 2.4 * u); g.closePath(); g.fill();
    g.fillStyle = c.c2; g.beginPath(); g.moveTo(rx0 + 3 * u, ry); g.lineTo(rx1 - 3 * u, ry); g.lineTo(rx1 - 3 * u, ry + rh); g.lineTo(rx0 + 3 * u, ry + rh); g.closePath(); g.fill();
    g.strokeStyle = c.c1; g.lineWidth = .45 * u; g.strokeRect(rx0 + 4.4 * u, ry + 1.3 * u, rx1 - rx0 - 8.8 * u, rh - 2.6 * u);
    const nm = upper(`${p.f} ${p.l}`); fit(g, nm, 64 * u, 900, 8.4 * u, F.display, .06); g.fillStyle = cream; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, W / 2, ry + rh / 2 + .4 * u); spacing(g, 0);
    // position medallion
    const mx = X(83), my = X(98), mr = 9 * u;
    g.fillStyle = cream; g.beginPath(); g.arc(mx, my, mr + 1.1 * u, 0, 7); g.fill(); g.fillStyle = c.c1; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
    g.strokeStyle = c.c2; g.lineWidth = .5 * u; g.beginPath(); g.arc(mx, my, mr - 1.2 * u, 0, 7); g.stroke();
    font(g, 900, (p.pos && p.pos.length > 2 ? 4.4 : 6) * u, F.display); g.fillStyle = c.c2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(upper(p.pos || 'RC'), mx, my - (p.n ? 1.6 * u : 0));
    if (p.n) label(g, '#' + p.n, mx, my + 5.2 * u, 3.4 * u, c.c2, .06, 'center', 700);
    label(g, upper(`${c.S.town} · ${c.S.age} · ${c.S.season}`), W / 2, X(127.5), 3.3 * u, ink, .16, 'center');
    g.drawImage(await svgImg(ICON[c.S.sport]), W / 2 - 2.3 * u, X(129.6), 4.6 * u, 4.6 * u);
    return cv;
  }

  /* ---------- 5. Scouting Report: blueprint grid, round photo, star ratings ---------- */
  async function profile(o, p, img, crop) {
    const { W, H, u, g, cv, X } = portrait(), c = ctx(o);
    g.fillStyle = lin(g, 0, 0, W, H, 160, [[0, mix(c.c2, '#1c2a3a', .8)], [1, mix(c.c2, c.c1, .72)]]); g.fillRect(0, 0, W, H);
    g.strokeStyle = rgba(c.c1, .16); g.lineWidth = .22 * u; for (let x = 0; x < W; x += 6 * u) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 6 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    label(g, 'SCOUTING REPORT', X(7), X(10.5), 4 * u, c.c1, .28);
    await pill(g, X(93), X(5.8), u, c.S.sport, c.short, 3.8, [.7, 2.2, .7, 1.1], 1.2, 4.2);
    const cx = W / 2, cy = X(43), r = 26 * u;
    g.strokeStyle = rgba(c.c1, .55); g.lineWidth = .35 * u; [r + 5 * u, r + 9 * u].forEach(rad => { g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.stroke(); });
    g.beginPath(); g.moveTo(cx - r - 12 * u, cy); g.lineTo(cx - r - 3 * u, cy); g.moveTo(cx + r + 3 * u, cy); g.lineTo(cx + r + 12 * u, cy); g.stroke();
    g.fillStyle = c.c1; g.beginPath(); g.arc(cx, cy, r + 1.7 * u, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, r + .5 * u, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); photoIn(g, img, crop, cx - r, cy - r, 2 * r, 2 * r, c); g.restore();
    if (p.n) { const bx = cx + r * .74, by = cy + r * .74; g.fillStyle = c.c2; g.beginPath(); g.arc(bx, by, 7.6 * u, 0, 7); g.fill(); g.fillStyle = c.c1; g.beginPath(); g.arc(bx, by, 6.8 * u, 0, 7); g.fill(); font(g, 900, 6.4 * u, F.display); spacing(g, 0); g.fillStyle = c.c2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('#' + p.n, bx, by + .3 * u); }
    label(g, upper(p.f), cx, X(78), 4.4 * u, mix(c.c1, '#ffffff', .25), .22, 'center', 600);
    fit(g, upper(p.l), 86 * u, 900, 11 * u, F.display, .03); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(upper(p.l), cx, X(89)); spacing(g, 0);
    label(g, upper([POSNAME[p.pos] || p.pos, `${c.S.team} ${c.S.age}`].filter(Boolean).join(' · ')), cx, X(94.5), 3.4 * u, c.c1, .16, 'center');
    const rows = ['HUSTLE', 'TEAMWORK', 'HEART', 'GAME FACE'];
    rows.forEach((t, i) => {
      const y = X(101 + i * 7.4);
      g.fillStyle = 'rgba(0,0,0,.22)'; rr(g, X(8), y, 84 * u, 6 * u, 1.2 * u); g.fill();
      label(g, t, X(11), y + 4.3 * u, 3.6 * u, '#f4efe6', .14);
      for (let s = 0; s < 5; s++) { star(g, X(62 + s * 6.2), y + 3 * u, 2.3 * u); g.fillStyle = '#ffd24a'; g.fill(); }
    });
    label(g, 'ROOKIE RIP SCOUTING DEPT.', cx, X(133), 2.8 * u, rgba('#ffffff', .55), .24, 'center');
    return cv;
  }

  /* ---------- 6. Jersey Number: giant number behind an arched photo window ---------- */
  async function number(o, p, img, crop) {
    const { W, H, u, g, cv, X } = portrait(), c = ctx(o), light = mix(c.c1, '#ffffff', .12);
    g.fillStyle = lin(g, 0, 0, W, H, 165, [[0, c.c1], [1, mix(c.c1, '#000000', .45)]]); g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = .1; g.fillStyle = '#ffffff'; for (let y = 0; y < H; y += 2.2 * u) for (let x = (y / (2.2 * u)) % 2 ? 1.1 * u : 0; x < W; x += 2.2 * u) { g.beginPath(); g.arc(x, y, .42 * u, 0, 7); g.fill(); } g.restore();
    const big = p.n || (p.f || 'R')[0];
    font(g, 900, 92 * u, F.display); spacing(g, -1.5 * u); g.textAlign = 'right'; g.textBaseline = 'alphabetic';
    let s = 92 * u; const tw = g.measureText(big).width; if (tw > 84 * u) { s *= 84 * u / tw; font(g, 900, s, F.display); }
    g.fillStyle = rgba(c.c2, .62); g.fillText(big, X(98), X(104)); g.lineWidth = .9 * u; g.strokeStyle = rgba('#ffffff', .45); g.strokeText(big, X(98), X(104)); spacing(g, 0);
    scriptText(g, c.S.team, X(6), X(4.6), 10 * u, 48 * u, light, c.c2, 1.2 * u, -8, u);
    await pill(g, X(93.5), X(6.5), u, c.S.sport, c.short, 3.8, [.7, 2.2, .7, 1.1], 1.2, 4.2);
    const ax = X(6), aw = 56 * u, at = X(21), ab = X(106), ar = aw / 2;
    const arch = (d) => { g.beginPath(); g.moveTo(ax - d, ab + d); g.lineTo(ax - d, at + ar); g.arc(ax + ar, at + ar, ar + d, Math.PI, 0); g.lineTo(ax + aw + d, ab + d); g.closePath(); };
    arch(1.8 * u); g.fillStyle = c.c2; g.fill(); arch(.7 * u); g.fillStyle = light; g.fill();
    g.save(); arch(0); g.clip(); photoIn(g, img, crop, ax, at, aw, ab - at, c);
    g.fillStyle = lin(g, ax, at, aw, ab - at, 180, [[0, 'rgba(0,0,0,0)'], [.72, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.4)']]); g.fillRect(ax, at, aw, ab - at); g.restore();
    label(g, upper(p.f), W / 2, X(115.5), 4.2 * u, light, .3, 'center', 600);
    font(g, 900, 13 * u, F.display); spacing(g, .1 * 13 * u); let nm = upper(p.l); let ns = 13 * u; let nw = g.measureText(nm).width; if (nw > 86 * u) { ns *= 86 * u / nw; font(g, 900, ns, F.display); spacing(g, .1 * ns); }
    g.lineJoin = 'round'; g.lineWidth = 1.4 * u; g.strokeStyle = c.c2; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.strokeText(nm, W / 2, X(128)); g.fillStyle = light; g.fillText(nm, W / 2, X(128)); spacing(g, 0);
    label(g, upper([p.pos, p.n ? 'NO. ' + p.n : '', c.S.age].filter(Boolean).join(' · ')), W / 2, X(134), 3.2 * u, rgba('#ffffff', .8), .22, 'center');
    return cv;
  }

  /* ---------- 7. Electric: comic burst, halftone, slanted photo, lightning ---------- */
  async function electric(o, p, img, crop) {
    const { W, H, u, g, cv, X } = portrait(), c = ctx(o), yellow = '#ffd23f';
    const cx = W / 2, cy = X(58), n = 28;
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; g.fillStyle = i % 2 ? c.c1 : mix(c.c1, '#000000', .72); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * 2000, cy + Math.sin(a0) * 2000); g.lineTo(cx + Math.cos(a1) * 2000, cy + Math.sin(a1) * 2000); g.closePath(); g.fill(); }
    g.fillStyle = rgba(c.c2, .5); for (let y = 0; y < H; y += 3.4 * u) for (let x = 0; x < W; x += 3.4 * u) { const t = Math.pow((x / W + y / H) / 2, 2.2); if (t < .08) continue; g.beginPath(); g.arc(x, y, 1.5 * u * t, 0, 7); g.fill(); }
    const quad = [[X(13), X(17)], [X(91), X(13)], [X(87), X(103)], [X(9), X(107)]];
    const path = (dx = 0, dy = 0) => { g.beginPath(); quad.forEach(([a, b], i) => i ? g.lineTo(a + dx, b + dy) : g.moveTo(a + dx, b + dy)); g.closePath(); };
    path(2.4 * u, 2.4 * u); g.fillStyle = c.c2; g.fill();
    path(); g.lineJoin = 'round'; g.lineWidth = 2.6 * u; g.strokeStyle = '#ffffff'; g.stroke();
    g.save(); path(); g.clip(); photoIn(g, img, crop, X(9), X(13), 82 * u, 94 * u, c); g.restore();
    bolt(g, X(85), X(4), 1.25 * u, 14, yellow, c.c2, .9 * u);
    bolt(g, X(5), X(90), 1.05 * u, -18, yellow, c.c2, .9 * u);
    g.save(); g.translate(X(8), X(11.5)); g.rotate(-8 * Math.PI / 180); font(g, 900, 11 * u, F.display); spacing(g, .04 * 11 * u); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.lineJoin = 'round'; g.lineWidth = 2 * u; g.strokeStyle = c.c2; g.strokeText('ELECTRIC!', 0, 0); g.fillStyle = yellow; g.fillText('ELECTRIC!', 0, 0); g.restore(); spacing(g, 0);
    // name banner
    const by0 = X(110), by1 = X(127);
    g.fillStyle = c.c2; g.beginPath(); g.moveTo(X(4.5), by0 + 2.4 * u); g.lineTo(X(95.5), by0); g.lineTo(X(95.5), by1); g.lineTo(X(4.5), by1 + 2.4 * u); g.closePath(); g.fill();
    g.fillStyle = yellow; g.fillRect(X(4.5), by1 + 1.2 * u, 91 * u, .8 * u);
    label(g, upper(p.f), X(9), by0 + 5.6 * u, 3.6 * u, yellow, .22);
    const noW = p.n ? (font(g, 900, 11 * u, F.display), g.measureText('#' + p.n).width + 3 * u) : 0;
    fit(g, upper(p.l), 80 * u - noW, 900, 10 * u, F.display, .02); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(upper(p.l), X(9), by1 - 2.2 * u); spacing(g, 0);
    if (p.n) { font(g, 900, 11 * u, F.display); g.fillStyle = yellow; g.textAlign = 'right'; g.fillText('#' + p.n, X(92), by1 - 2.2 * u); }
    label(g, upper([p.pos, c.S.team, c.S.age].filter(Boolean).join(' · ')), X(6), X(134), 3.2 * u, '#ffffff', .2);
    return cv;
  }

  /* ---------- 8. Rainbow Foil: tall photo, vertical name strip, prism streaks ---------- */
  async function prism(o, p, img, crop) {
    const { W, H, u, g, cv, X } = portrait(), c = ctx(o);
    h.frameBg(g, 'rainbow', c, W, H);
    g.save(); g.globalAlpha = .35; for (let i = 0; i < 7; i++) { const x0 = -200 + i * 170; g.fillStyle = i % 2 ? '#ffffff' : rgba(c.c1, .8); g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + 46, 0); g.lineTo(x0 + 46 + 420, H); g.lineTo(x0 + 420, H); g.closePath(); g.fill(); } g.restore();
    const px = X(4.5), py = X(4.5), pw = 70 * u, ph = 131 * u;
    g.fillStyle = '#121821'; rr(g, px - .9 * u, py - .9 * u, pw + 1.8 * u, ph + 1.8 * u, 4 * u); g.fill();
    g.save(); rr(g, px, py, pw, ph, 3.4 * u); g.clip(); photoIn(g, img, crop, px, py, pw, ph, c);
    g.fillStyle = lin(g, px, py, pw, ph, 180, [[0, 'rgba(0,0,0,0)'], [.75, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]); g.fillRect(px, py, pw, ph); g.restore();
    scriptText(g, p.f, px + 3 * u, py + ph - 17 * u, 14 * u, pw - 8 * u, '#ffffff', '#1b2230', 1.3 * u, -7, u);
    // vertical strip
    const sx = X(77), sw = 18.5 * u;
    g.fillStyle = '#121821'; rr(g, sx, py, sw, ph, 3.4 * u); g.fill();
    g.save(); g.translate(sx + sw / 2 + 1.2 * u, py + ph - 26 * u); g.rotate(-Math.PI / 2);
    fit(g, upper(p.l), 92 * u, 900, 13 * u, F.display, .06); g.fillStyle = '#f4efe6'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(upper(p.l), 0, 0); g.restore(); spacing(g, 0);
    g.drawImage(await svgImg(ICON[c.S.sport]), sx + sw / 2 - 4 * u, py + 4 * u, 8 * u, 8 * u);
    if (p.n) { font(g, 900, 9 * u, F.display); spacing(g, 0); g.fillStyle = c.c1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.n, sx + sw / 2, py + ph - 17 * u); }
    label(g, upper(p.pos || 'RC'), sx + sw / 2, py + ph - 7.5 * u, 3.6 * u, '#c9d2dc', .1, 'center');
    const t = 'RAINBOW FOIL'; font(g, 700, 3 * u, F.label); spacing(g, .1 * 3 * u); const tw = g.measureText(t).width + 4 * u;
    g.fillStyle = lin(g, px + 3 * u, py + 3 * u, tw, 6 * u, 90, ['#ff2d8f', '#ffd000', '#2dffb4', '#2da2ff', '#b42dff'].map((col, k) => [k / 4, col])); rr(g, px + 3 * u, py + 3 * u, tw, 6 * u, 3 * u); g.fill();
    g.fillStyle = '#121821'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, px + 5 * u, py + 6.2 * u); spacing(g, 0);
    h.foilTexture(g, 'rainbow', W, H, u);
    return cv;
  }

  /* ---------- 9. Green Foil: diagonal split, chevrons, big script name ---------- */
  async function split(o, p, img, crop) {
    const { W, H, u, g, cv, X } = portrait(), c = ctx(o), dk = '#062b16', lt = '#5df29a';
    h.frameBg(g, 'green', c, W, H);
    const yl = X(84), yr = X(64);
    g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, yr); g.lineTo(0, yl); g.closePath(); g.clip(); photoIn(g, img, crop, 0, 0, W, yl, c); g.restore();
    [[0, dk, 4], [4, lt, 2], [6, dk, 1.2]].forEach(([off, col, th]) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, yl + off * u); g.lineTo(W, yr + off * u); g.lineTo(W, yr + (off + th) * u); g.lineTo(0, yl + (off + th) * u); g.closePath(); g.fill(); });
    g.fillStyle = rgba(dk, .82); g.fillRect(0, yl + 10 * u, W, H - yl);
    g.save(); g.globalAlpha = .25; g.strokeStyle = lt; g.lineWidth = 1.2 * u; for (let i = 0; i < 6; i++) { const y = X(106 + i * 5); g.beginPath(); g.moveTo(X(70), y); g.lineTo(X(80), y - 4 * u); g.lineTo(X(90), y); g.stroke(); } g.restore();
    await pill(g, X(94), X(4.5), u, c.S.sport, c.short, 3.8, [.7, 2.2, .7, 1.1], 1.2, 4.2);
    scriptText(g, p.f, X(6), X(90), 24 * u, 66 * u, '#eafff1', dk, 2 * u, -8, u);
    fit(g, upper(p.l), 62 * u, 900, 11 * u, F.display, .04); g.fillStyle = lt; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(upper(p.l), X(7), X(123)); spacing(g, 0);
    label(g, upper([p.pos, c.S.team, c.S.age].filter(Boolean).join(' · ')), X(7), X(130), 3.4 * u, '#d4ffe1', .18);
    if (p.n) { const cx = X(84), cy = X(118), r = 9 * u; g.fillStyle = lt; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.fillStyle = dk; g.beginPath(); g.arc(cx, cy, r - 1 * u, 0, 7); g.fill(); font(g, 900, 9 * u, F.display); g.fillStyle = lt; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.n, cx, cy + .4 * u); }
    label(g, 'GREEN FOIL', X(84), X(131), 3 * u, lt, .2, 'center');
    h.foilTexture(g, 'green', W, H, u);
    return cv;
  }

  /* ---------- 10. Gold Foil 1/1: black and gold frame, cut corners, signature ---------- */
  async function signature(o, p, img, crop) {
    const { W, H, u, g, cv, X } = portrait(), c = ctx(o), gold = '#e6c35f';
    h.frameBg(g, 'gold', c, W, H);
    g.fillStyle = '#120d05'; rr(g, X(4), X(4), 92 * u, 132 * u, 3 * u); g.fill();
    g.strokeStyle = gold; g.lineWidth = .5 * u; rr(g, X(6), X(6), 88 * u, 128 * u, 2 * u); g.stroke();
    [[X(6), X(6)], [X(94), X(6)], [X(6), X(134)], [X(94), X(134)]].forEach(([x, y]) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = gold; g.fillRect(-1.6 * u, -1.6 * u, 3.2 * u, 3.2 * u); g.restore(); });
    const px = X(11), py = X(15), pw = 78 * u, ph = 84 * u, k = 7 * u;
    const oct = (d) => { g.beginPath(); g.moveTo(px + k - d, py - d); g.lineTo(px + pw - k + d, py - d); g.lineTo(px + pw + d, py + k - d); g.lineTo(px + pw + d, py + ph - k + d); g.lineTo(px + pw - k + d, py + ph + d); g.lineTo(px + k - d, py + ph + d); g.lineTo(px - d, py + ph - k + d); g.lineTo(px - d, py + k - d); g.closePath(); };
    oct(1.4 * u); g.fillStyle = goldGrad(g, py, py + ph); g.fill();
    g.save(); oct(0); g.clip(); photoIn(g, img, crop, px, py, pw, ph, c); g.restore();
    label(g, 'ONE OF ONE', X(11), X(11.5), 3.4 * u, gold, .3);
    // 1/1 stamp
    const sx = X(84), sy = X(14), sr = 9 * u;
    g.fillStyle = goldGrad(g, sy - sr, sy + sr); g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill(); g.strokeStyle = '#120d05'; g.lineWidth = .5 * u; g.beginPath(); g.arc(sx, sy, sr - 1.2 * u, 0, 7); g.stroke();
    font(g, 900, 8 * u, F.display); spacing(g, 0); g.fillStyle = '#2a1a03'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1/1', sx, sy + .4 * u);
    // signature
    scriptText(g, `${p.f} ${p.l}`, W / 2, X(101), 15 * u, 80 * u, '#fff0b3', '#3b2705', 1.4 * u, -5, u, true);
    g.strokeStyle = rgba(gold, .7); g.lineWidth = .3 * u; g.beginPath(); g.moveTo(X(16), X(117)); g.lineTo(X(84), X(117)); g.stroke();
    fit(g, upper(p.l), 70 * u, 900, 8 * u, F.display, .14); g.fillStyle = goldGrad(g, X(119), X(127)); g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(upper(p.l), W / 2, X(119)); spacing(g, 0);
    label(g, upper([p.n ? '#' + p.n : '', p.pos, c.S.team, c.S.season].filter(Boolean).join(' · ')), W / 2, X(131), 3 * u, gold, .2, 'center');
    h.foilTexture(g, 'gold', W, H, u);
    return cv;
  }
  const goldGrad = (g, y0, y1) => h.goldText(g, y0, y1);

  /* ---------- fronts and backs ---------- */
  function playerOf(o) { return o.players[0]; }
  function cropOf(o, i) { const cd = o.cards[i] || {}; const d = DEFAULT_CROP[STYLES[i].id]; return { x: cd.x ?? d[0], y: cd.y ?? d[1], z: cd.z ?? d[2] }; }
  async function front(o, i, img) {
    const st = STYLES[i].id, p = playerOf(o), crop = cropOf(o, i);
    if (st === 'classic') return R.playerFront(o, { ...p, photo: crop }, 'base', img);
    return ({ debut, action, retro, profile, number, electric, rainbow: prism, green: split, gold: signature })[st](o, p, img, crop);
  }
  function back(o, i) {
    const s = STYLES[i], land = !!s.land, p = playerOf(o), c = ctx(o);
    const { W, H, u, g, cv, X } = land ? landscape() : portrait(), TW = (W - 75) / u, TH = (H - 75) / u;
    g.fillStyle = '#efe8da'; g.fillRect(0, 0, W, H);
    const x = X(land ? 3 : 4.4), w = (TW - (land ? 6 : 8.8)) * u; let y = X(land ? 3 : 4.4);
    y += band(g, x, y, w, u, c, p.n || '–', `${p.f} ${p.l}`.trim(), `${p.pos || 'Rookie'} · ${c.label} · ${c.S.age}`, `${i + 1}/${STYLES.length}`, land ? { pad: 1.6, num: 7, card: 3.2, name: 4.6, meta: 2.4, inset: .8 } : { pad: 2.4, num: 10, card: 4.4, name: 6.4, meta: 3.3, inset: 1 }) + (land ? 2 : 3) * u;
    // card title and line
    const fs = land ? 2.6 : 3.4, title = `CARD ${i + 1} · ${upper(s.title)}`, blurb = s.blurb.replace('{f}', p.f);
    font(g, 400, fs * u, F.body); const lines = []; { const words = blurb.split(' '); let line = ''; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w - 5 * u && line) { lines.push(line); line = wd; } else line = t; } if (line) lines.push(line); }
    const bh = (fs * 1.3 + 1.2) * u + lines.length * fs * 1.35 * u + 1.6 * u;
    g.fillStyle = s.foil ? mix(s.id === 'gold' ? '#e6c35f' : s.id === 'green' ? '#38e07b' : '#b6bfca', '#efe8da', .35) : mix(c.c1, '#efe8da', .16); rr(g, x, y, w, bh, .8 * u); g.fill(); g.fillStyle = c.c1; g.fillRect(x, y, u, bh);
    label(g, title, x + 2.4 * u, y + (fs * 1.1 + .9) * u, fs * u, '#1a1410', .1); font(g, 400, fs * u, F.body); g.fillStyle = '#1a1410'; g.textBaseline = 'top'; g.textAlign = 'left';
    lines.forEach((l, k) => g.fillText(l, x + 2.4 * u, y + (fs * 1.3 + 1.6) * u + k * fs * 1.35 * u));
    y += bh + (land ? 2 : 3) * u;
    // player file
    label(g, 'PLAYER FILE', x, y + (land ? 2.4 : 3.2) * u, (land ? 2.3 : 3.2) * u, '#6b3a12', .16); y += (land ? 4.2 : 5.6) * u;
    const rows = [['Team', `${c.S.town} ${c.S.team}`.trim()], ['Position', POSNAME[p.pos] ? `${p.pos} · ${POSNAME[p.pos]}` : (p.pos || '—')], ['Number', p.n ? '#' + p.n : '—'], ['Age group', c.S.age || '—'], ['Season', c.S.season]];
    const rh = (land ? 4.4 : 6.2) * u, rf = (land ? 2.5 : 3.4) * u;
    rows.forEach(([k, v]) => {
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y + rh - .25 * u, w, .25 * u);
      label(g, upper(k), x, y + rh - 1.4 * u, rf * .9, '#6b5a48', .12);
      font(g, 600, rf, F.body); g.fillStyle = '#1a1410'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; let t = v; while (g.measureText(t).width > w * .62 && t.length > 3) t = t.slice(0, -2) + '…'; g.fillText(t, x + w, y + rh - 1.4 * u);
      y += rh;
    });
    if (!land) { // pack checklist, this card highlighted
      y += 4 * u; label(g, 'MY ROOKIE PACK CHECKLIST', x, y + 3.2 * u, 3.2 * u, '#6b3a12', .16); y += 5.4 * u;
      const colW = (w - 3 * u) / 2, lh = 5.2 * u;
      STYLES.forEach((st, k) => {
        const cx = x + (k < 5 ? 0 : colW + 3 * u), cy = y + (k % 5) * lh, me = k === i;
        if (me) { g.fillStyle = c.c2; rr(g, cx - .8 * u, cy, colW + 1.6 * u, lh - .6 * u, .8 * u); g.fill(); }
        g.strokeStyle = me ? c.c1 : '#6b5a48'; g.lineWidth = .35 * u; g.strokeRect(cx + .6 * u, cy + 1.2 * u, 2.4 * u, 2.4 * u);
        if (me) { g.strokeStyle = c.c1; g.lineWidth = .6 * u; g.beginPath(); g.moveTo(cx + 1 * u, cy + 2.4 * u); g.lineTo(cx + 1.8 * u, cy + 3.2 * u); g.lineTo(cx + 3.4 * u, cy + .9 * u); g.stroke(); }
        font(g, me ? 700 : 600, 3.1 * u, F.body); g.fillStyle = me ? '#ffffff' : '#1a1410'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`${k + 1}. ${st.title}`, cx + 4.6 * u, cy + 2.5 * u);
      });
    }
    g.textAlign = 'left'; foot(g, x, X(TH - (land ? 3 : 4.4)), w, u, c, land ? 2.2 : 3);
    label(g, 'MY ROOKIE PACK', x + w / 2, X(TH - (land ? 3 : 4.4)) - (land ? 3.6 : 5) * u, (land ? 2.2 : 3) * u, c.c1, .24, 'center');
    return cv;
  }

  /* ---------- pack wrapper ---------- */
  async function wrapper(o) {
    const W = 1050, H = 1575, B = 37.5, u = 9.75, cv = canvas(W, H), g = cv.getContext('2d'), c = ctx(o), p = playerOf(o), cx = W / 2;
    const rg = h.radial(g, W / 2, H * .3, W, H, [[0, mix(c.c2, '#333333', .8)], [.7, c.c2], [1, c.c2]]); rg.apply(() => g.fillRect(-2, -2, 4, 4));
    g.fillStyle = lin(g, 0, 0, W, H, 158, [[0, 'rgba(0,0,0,0)'], [.37, 'rgba(0,0,0,0)'], [.37, c.c1], [.58, c.c1], [.58, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,0)'], [.6, mix(c.c1, '#000000', .55)], [.63, mix(c.c1, '#000000', .55)], [.63, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'top'; let y = B + 11 * u;
    font(g, 900, 11 * u, F.display); spacing(g, .14 * 11 * u); g.fillStyle = silver(g, y, y + 11 * u); g.fillText('ROOKIE RIP', cx, y); y += 11 * u + 2.2 * u;
    font(g, 700, 5 * u, F.label); spacing(g, .3 * 5 * u); g.fillStyle = c.c1; g.fillText('MY ROOKIE PACK', cx, y); spacing(g, 0);
    const sy = H * .2; scriptText(g, p.f, cx, sy, 26 * u, 88 * u, c.c1, c.c2, 2.4 * u, -8, u, true);
    fit(g, upper(p.l), 84 * u, 900, 11 * u, F.display, .06); g.fillStyle = silver(g, sy + 28 * u, sy + 39 * u); g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(upper(p.l), cx, sy + 28 * u); spacing(g, 0);
    const countY = H - B - 11 * u - 9 * u - 2.2 * u - 2 * 5 * 1.25 * u, fy = countY - 6 * u, fw = 24 * u, fh = 33.6 * u;
    [[-22, c.c1], [-8, '#cfd6df'], [8, '#38e07b'], [22, '#e6c35f']].forEach(([deg, col]) => { g.save(); g.translate(cx, fy); g.rotate(deg * Math.PI / 180); g.fillStyle = c.c2; rr(g, -fw / 2 - .8 * u, -fh - .8 * u, fw + 1.6 * u, fh + 1.6 * u, 2.4 * u); g.fill(); g.fillStyle = lin(g, -fw / 2, -fh, fw, fh, 135, [[0, mix(col, '#000000', .55)], [.5, col], [1, mix(col, '#ffffff', .4)]]); rr(g, -fw / 2, -fh, fw, fh, 1.6 * u); g.fill(); g.restore(); });
    y = countY; g.textAlign = 'center'; g.textBaseline = 'top';
    font(g, 900, 9 * u, F.display); spacing(g, .08 * 9 * u); g.fillStyle = silver(g, y, y + 9 * u); g.fillText(`${STYLES.length} CARDS`, cx, y); y += 9 * u + 2.2 * u;
    font(g, 700, 5 * u, F.label); spacing(g, .12 * 5 * u); g.fillStyle = '#e2b444'; g.fillText('GOLD 1/1 INSIDE', cx, y); g.fillStyle = c.c1; g.fillText(upper(`${c.S.team} · ${c.S.season}`), cx, y + 5 * 1.25 * u); spacing(g, 0);
    return cv;
  }

  /* ---------- print package ---------- */
  function cardList(o) {
    const p = playerOf(o), s = slug(`${p.f} ${p.l}`);
    return STYLES.map((st, i) => ({ id: `S${pad2(i + 1)}`, index: i, type: st.id, name: `${p.f} ${p.l} · ${st.title}`, file: `S${pad2(i + 1)}-${st.id}-${s}`, foil: st.foil, land: !!st.land }));
  }
  function packingSlip(o) {
    const e = v => String(v ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])), s = o.shipping || {}, p = playerOf(o);
    return `<!doctype html><html><head><meta charset="utf-8"><title>Packing slip ${e(o.id)}</title><style>body{font:15px/1.5 Arial,sans-serif;max-width:640px;margin:30px auto;color:#111}h1{font-size:22px;margin:0}table{border-collapse:collapse;width:100%;margin:14px 0}td{border-bottom:1px solid #ddd;padding:7px 4px}.big{font-size:18px;font-weight:700}.box{border:2px solid #111;border-radius:8px;padding:12px 16px;margin:14px 0}</style></head><body>
<h1>ROOKIE RIP · Packing slip</h1><p>Order <b>${e(o.id)}</b> · ${new Date().toLocaleDateString('en-US')}</p>
<div class="box"><div>Ship to</div><div class="big">${e(s.name || (o.contact && o.contact.name) || '')}</div><div>${e(s.line1 || '')}${s.line2 ? '<br>' + e(s.line2) : ''}<br>${e(s.city || '')}${s.city ? ', ' : ''}${e(s.state || '')} ${e(s.zip || '')}</div>${s.phone ? `<div>${e(s.phone)}</div>` : ''}</div>
<table><tr><td>Product</td><td><b>My Rookie Pack</b> · ${e(p.f)} ${e(p.l)} · ${e(LABEL[o.team.sport])} · ${e(o.team.season)}</td></tr>
<tr><td>Sealed packs</td><td><b>1</b> (10 cards)</td></tr><tr><td>Packaging</td><td><b>Padded mailer</b>, no box</td></tr>
${o.contact && o.contact.partyDate ? `<tr><td>Needed by</td><td><b>${e(o.contact.partyDate)}</b></td></tr>` : ''}</table>
<p>Gift order. Please do not include prices or invoices in the mailer.</p></body></html>`;
  }
  async function buildPackage(o, opts) {
    const { getImage, onProgress = () => {} } = opts, layout = opts.layout || 'list';
    const format = layout === 'pdf' ? 'jpg' : (opts.format || 'png'), type = format === 'jpg' ? 'image/jpeg' : 'image/png', ext = format === 'jpg' ? 'jpg' : 'png', q = .95;
    await R.fontsReady();
    const cards = cardList(o), files = [], total = cards.length * 2 + 2; let done = 0; const step = w => onProgress(++done, total, w);
    const imgs = await Promise.all((o.photos || []).map(ph => ph ? getImage(ph) : null));
    const art = {};
    for (const cd of cards) {
      const pi = (o.cards[cd.index] || {}).photo || 0;
      const fb = await toBlob(await front(o, cd.index, imgs[pi] || imgs[0] || null), type, q); step(cd.id + ' front');
      const bb = await toBlob(back(o, cd.index), type, q); step(cd.id + ' back');
      art[cd.id] = { front: fb, back: bb, land: cd.land };
    }
    const where = {};
    if (layout === 'list') cards.forEach(cd => { cd.front = `cards/${cd.file}-front.${ext}`; cd.back = `cards/${cd.file}-back.${ext}`; files.push({ path: cd.front, blob: art[cd.id].front }, { path: cd.back, blob: art[cd.id].back }); where[cd.id] = [cd.front, cd.back]; });
    else if (layout === 'folders') cards.forEach((cd, s) => { const fr = `packs/pack-01/${pad2(s + 1)}-${cd.file}-front.${ext}`, bk = `packs/pack-01/${pad2(s + 1)}-${cd.file}-back.${ext}`; files.push({ path: fr, blob: art[cd.id].front }, { path: bk, blob: art[cd.id].back }); where[cd.id] = [fr, bk]; });
    else {
      const JsPDF = window.jspdf && window.jspdf.jsPDF; if (!JsPDF) throw new Error('PDF library did not load. Check the internet connection and reload the page.');
      let doc = null, page = 0;
      for (const cd of cards) {
        const a = art[cd.id], w = a.land ? 3.75 : 2.75, hh = a.land ? 2.75 : 3.75, orient = a.land ? 'landscape' : 'portrait';
        for (const side of ['front', 'back']) { const bytes = new Uint8Array(await a[side].arrayBuffer()); if (!doc) doc = new JsPDF({ unit: 'in', format: [w, hh], orientation: orient, compress: true }); else doc.addPage([w, hh], orient); doc.addImage(bytes, 'JPEG', 0, 0, w, hh, undefined, 'FAST'); page++; }
        where[cd.id] = [`packs/pack-01.pdf page ${page - 1}`, `packs/pack-01.pdf page ${page}`];
      }
      doc.setProperties({ title: `Rookie Rip ${o.id} My Rookie Pack` }); files.push({ path: 'packs/pack-01.pdf', blob: doc.output('blob') });
    }
    files.push({ path: `packaging/pack-wrapper-front.${ext}`, blob: await toBlob(await wrapper(o), type, q) }); step('wrapper');
    const rows = [['pack', 'slot', 'card_id', 'card_type', 'card_name', 'stock', 'front_file', 'back_file']];
    cards.forEach((cd, s) => rows.push([1, s + 1, cd.id, cd.type, cd.name, cd.foil || 'standard', where[cd.id][0], where[cd.id][1]]));
    files.push({ path: 'pack-list.csv', blob: new Blob([csv(rows)], { type: 'text/csv' }) });
    const qrows = [['card_id', 'card_type', 'card_name', 'stock', 'quantity', 'orientation']];
    cards.forEach(cd => qrows.push([cd.id, cd.type, cd.name, cd.foil || 'standard', 1, cd.land ? 'landscape' : 'portrait']));
    qrows.push(['WRAPPER', 'pack wrapper', 'Sealed foil pack wrapper', 'foil wrapper', 1, 'portrait']);
    files.push({ path: 'print-quantities.csv', blob: new Blob([csv(qrows)], { type: 'text/csv' }) });
    const p = playerOf(o);
    const readme = [
      `ROOKIE RIP PRINT ORDER ${o.id} · MY ROOKIE PACK`,
      `${p.f} ${p.l} · ${LABEL[o.team.sport]} · ${o.team.season}`, '',
      'One sealed foil pack, 10 cards, all of the same player. Every card has its own design.', '',
      layout === 'list' ? 'CARD FILES (cards/): every card once, front and back.' : layout === 'folders' ? 'PACK FOLDER (packs/pack-01): the 10 cards in packing order (01 = top card). Make it as one fixed set.' : 'PACK PDF (packs/pack-01.pdf): pages in packing order, card 1 front, card 1 back, card 2 front... Make it as one fixed set.', '',
      'CARD SPECS',
      '- Poker size 2.5" x 3.5" trim, 1/8" (0.125") bleed on every side, 300 dpi.',
      '- Portrait cards are 825 x 1125 px. Card 3 (S03, Action Shot) is landscape, 1125 x 825 px, back also landscape.',
      '- Keep text and faces inside 1/8" from the trim line (safe zone). Rounded corners, 300-330 gsm card stock, gloss.',
      '- S08: rainbow holographic board. S09: green foil or green holo. S10: gold foil. All other cards: standard stock.', '',
      'PACKING (pack-list.csv)',
      '- Pack the 10 cards in the listed order, S01 on top, the Gold 1/1 (S10) last. Seal in the foil wrapper (packaging/pack-wrapper-front).', '',
      'SHIPPING',
      '- One pack in a padded mailer to the address in packing-slip.html. No invoice or prices inside. This is a gift.', ''
    ].join('\r\n');
    files.push({ path: 'README-PRINTER.txt', blob: new Blob([readme], { type: 'text/plain' }) });
    files.push({ path: 'packing-slip.html', blob: new Blob([packingSlip(o)], { type: 'text/html' }) });
    const clean = JSON.parse(JSON.stringify(o)); ['contact', 'consent', 'history', 'adminNote', 'stripeSession', 'paymentIntent'].forEach(k => delete clean[k]);
    files.push({ path: 'order.json', blob: new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' }) });
    onProgress(total, total, 'done');
    return { files, cards, packs: [{ pack: 1, slots: cards.map(c2 => c2.id) }] };
  }

  window.RRSolo = { STYLES, DEFAULT_CROP, front, back, wrapper, cardList, buildPackage, packingSlip, PRICE: 29 };
})();
