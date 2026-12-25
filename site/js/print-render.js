/* Rookie Rip print renderer.
   Draws every card, the pack wrapper and the team box at 300 dpi with 1/8" bleed,
   matching the cards parents see on the website.
   Card: 2.5" x 3.5" trim, 2.75" x 3.75" with bleed = 825 x 1125 px. Team card is the same, landscape. */
(function () {
  'use strict';
  const F = {
    display: '"Big Shoulders Display", Impact, sans-serif',
    label: '"Barlow Condensed", "Arial Narrow", sans-serif',
    body: 'Barlow, "Segoe UI", sans-serif',
    script: 'Yellowtail, "Brush Script MT", cursive'
  };
  const LABEL = { baseball: 'Baseball', softball: 'Softball', soccer: 'Soccer', basketball: 'Basketball', hockey: 'Hockey', football: 'Football' };
  const ICON = {
    baseball: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#fff"/><path d="M5 3.5c2.5 3 2.5 10 0 13M15 3.5c-2.5 3-2.5 10 0 13" stroke="#d62828" stroke-width="1.4" fill="none" stroke-dasharray="1.6 1.2"/></svg>',
    softball: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#f5e663"/><path d="M5 3.5c2.5 3 2.5 10 0 13M15 3.5c-2.5 3-2.5 10 0 13" stroke="#c81e1e" stroke-width="1.4" fill="none" stroke-dasharray="1.6 1.2"/></svg>',
    soccer: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#fff"/><path d="M10 6.2l3.4 2.5-1.3 4h-4.2l-1.3-4z" fill="#111"/><path d="M10 6.2V2M13.4 8.7l3.9-1.3M12.1 12.7l2.4 3.4M7.9 12.7l-2.4 3.4M6.6 8.7L2.7 7.4" stroke="#111" stroke-width="1"/></svg>',
    basketball: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#ef7d22"/><path d="M1 10h18M10 1v18M4 3.6c3 3.4 3 9.4 0 12.8M16 3.6c-3 3.4-3 9.4 0 12.8" stroke="#1a1a1a" stroke-width="1.1" fill="none"/></svg>',
    hockey: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><ellipse cx="10" cy="12" rx="8.5" ry="4" fill="#111"/><rect x="1.5" y="8" width="17" height="4" fill="#111"/><ellipse cx="10" cy="8" rx="8.5" ry="4" fill="#3a3a3a"/></svg>',
    football: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><ellipse cx="10" cy="10" rx="9.2" ry="5.6" transform="rotate(-35 10 10)" fill="#8a4a1c"/><path d="M6.2 13.8 13.8 6.2" stroke="#fff" stroke-width="1.1"/><path d="M8.1 10.5l1.4 1.4M9.5 9.1l1.4 1.4M10.9 7.7l1.4 1.4" stroke="#fff" stroke-width="1"/></svg>'
  };
  const MOTIF = {
    baseball: '<path d="M50 140 L14 104 L50 68 L86 104 Z" fill="none" stroke="#fff" stroke-width=".9"/><circle cx="50" cy="104" r="4" fill="none" stroke="#fff" stroke-width=".8"/>',
    softball: '<path d="M50 136 L20 106 L50 76 L80 106 Z" fill="none" stroke="#fff" stroke-width=".9"/><circle cx="50" cy="106" r="8" fill="none" stroke="#fff" stroke-width=".8"/>',
    soccer: '<circle cx="50" cy="125" r="22" fill="none" stroke="#fff" stroke-width=".9"/><path d="M0 125H100" stroke="#fff" stroke-width=".9"/>',
    basketball: '<path d="M6 126V108A44 44 0 0 1 94 108V126" fill="none" stroke="#fff" stroke-width=".9"/><path d="M34 126V96H66V126" fill="none" stroke="#fff" stroke-width=".9"/>',
    hockey: '<circle cx="50" cy="116" r="17" fill="none" stroke="#e33" stroke-width="1"/><circle cx="50" cy="116" r="1.8" fill="#e33"/><path d="M0 100H100" stroke="#3a7bff" stroke-width="1.4"/>',
    football: '<path d="M0 94H100M0 106H100M0 118H100" stroke="#fff" stroke-width=".8"/><path d="M33 90v4M33 102v4M33 114v4M67 90v4M67 102v4M67 114v4" stroke="#fff" stroke-width=".8"/>'
  };

  /* ---------- helpers ---------- */
  const rgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v * t + B[i] * (1 - t)).toString(16).padStart(2, '0')).join(''); };
  function lin(g, x, y, w, h, deg, stops) {
    const r = deg * Math.PI / 180, sx = Math.sin(r), sy = -Math.cos(r), L = Math.abs(w * sx) + Math.abs(h * sy), cx = x + w / 2, cy = y + h / 2;
    const gr = g.createLinearGradient(cx - sx * L / 2, cy - sy * L / 2, cx + sx * L / 2, cy + sy * L / 2);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    return gr;
  }
  function radial(g, cx, cy, rx, ry, stops) { // elliptical radial gradient via transform
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    return { gr, apply(fn) { g.save(); g.translate(cx, cy); g.scale(rx, ry); g.fillStyle = gr; fn(); g.restore(); } };
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const font = (g, w, s, fam) => { g.font = `${w} ${s}px ${fam}`; };
  const spacing = (g, px) => { if ('letterSpacing' in g) g.letterSpacing = px + 'px'; };
  function fit(g, text, maxW, w, size, fam, ls = 0) { font(g, w, size, fam); spacing(g, ls * size); let tw = g.measureText(text).width; if (tw > maxW) { size *= maxW / tw; font(g, w, size, fam); spacing(g, ls * size); tw = g.measureText(text).width; } return { size, w: tw }; }
  const imgCache = new Map();
  function svgImg(svg) {
    if (imgCache.has(svg)) return imgCache.get(svg);
    const p = new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    imgCache.set(svg, p); return p;
  }
  const motifSvg = sp => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 125" preserveAspectRatio="none">${MOTIF[sp]}</svg>`;
  function cover(g, img, x, y, w, h, px = 50, py = 50, z = 1) {
    const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
    const s = Math.max(w / iw, h / ih); let dw = iw * s, dh = ih * s, dx = x + (w - dw) * px / 100, dy = y + (h - dh) * py / 100;
    const ox = x + w * px / 100, oy = y + h * py / 100;
    dx = ox + (dx - ox) * z; dy = oy + (dy - oy) * z; dw *= z; dh *= z;
    g.drawImage(img, dx, dy, dw, dh);
  }
  const silver = (g, y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#f4f6f8'); gr.addColorStop(.55, '#9aa3ad'); gr.addColorStop(1, '#e3e7ec'); return gr; };
  const goldText = (g, y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(.6, '#d9a93a'); gr.addColorStop(1, '#fff0b3'); return gr; };
  function scriptText(g, text, x, y, size, maxW, fill, stroke, strokeW, rot, u, center) {
    g.save(); font(g, 400, size, F.script); spacing(g, 0);
    let w = g.measureText(text).width; if (w > maxW) { const k = maxW / w; size *= k; strokeW *= k; font(g, 400, size, F.script); w = maxW; }
    const cx = center ? x : x + w / 2, cy = y + size / 2;
    g.translate(cx, cy); g.rotate(rot * Math.PI / 180); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = strokeW; g.strokeStyle = stroke;
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowOffsetY = u; g.shadowBlur = 2 * u; g.strokeText(text, 0, 0);
    g.shadowColor = 'transparent'; g.fillStyle = fill; g.fillText(text, 0, 0); g.restore();
  }
  async function pill(g, right, top, u, sport, text, fs, pad, gap, icon) { // [top,right,bottom,left]
    font(g, 700, fs * u, F.label); spacing(g, .08 * fs * u);
    const tw = g.measureText(text).width, h = icon * u + (pad[0] + pad[2]) * u, w = pad[3] * u + icon * u + gap * u + tw + pad[1] * u, x = right - w;
    g.fillStyle = 'rgba(10,10,12,.72)'; rr(g, x, top, w, h, h / 2); g.fill();
    g.drawImage(await svgImg(ICON[sport]), x + pad[3] * u, top + pad[0] * u, icon * u, icon * u);
    g.fillStyle = '#f4efe6'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, x + pad[3] * u + icon * u + gap * u, top + h / 2 + .2 * u);
  }
  const shortOf = season => { const [s, y] = season.split(' '); return s.toUpperCase() + " '" + y.slice(2); };
  const yearOf = season => season.split(' ')[1] || '';
  function ctxOf(o) {
    const S = o.team, c1 = S.c1, c2 = S.c2;
    return { S, c1, c2, c3: mix(c1, '#ffffff', .1), label: LABEL[S.sport], short: shortOf(S.season), league: `${S.town} Youth ${LABEL[S.sport]}`.trim(), total: o.players.length + 2 };
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ---------- variants ---------- */
  const V = {
    base: { ring: c => c.c3, plate: c => c.c2, pos: c => [c.c1, c.c2], name: c => c.c3, small: c => c.c3, no: c => c.c1, script: c => [c.c1, c.c2] },
    rainbow: { ring: () => '#eef2f6', plate: () => '#121821', inset: '#c9d2dc', pos: c => [c.c1, c.c2], name: () => '#f4efe6', small: () => '#f4efe6', no: c => c.c1, script: () => ['#ffffff', '#1b2230'], chip: 'Rainbow Foil' },
    green: { ring: () => '#c9ffd9', plate: () => '#062b16', inset: '#5df29a', pos: () => ['#5df29a', '#062b16'], name: () => '#eafff1', small: () => '#eafff1', no: () => '#5df29a', script: () => ['#d4ffe1', '#063a1a'], chip: 'Green Foil' },
    gold: { ring: () => '#fff0b3', plate: () => '#1a1206', inset: '#e6c35f', pos: () => ['gold', '#2a1a03'], name: () => 'gold', small: () => '#f4efe6', no: () => 'gold', script: () => ['#ffe38a', '#3b2705'], chip: 'Gold Foil' },
    coach: { ring: c => c.c1, plate: c => c.c1, pos: c => [c.c2, c.c1], name: c => c.c2, small: c => c.c2, no: c => c.c2, script: c => [c.c1, c.c2] }
  };
  function frameBg(g, kind, c, W, H) {
    let bg;
    if (kind === 'base') bg = lin(g, 0, 0, W, H, 160, [[0, c.c1], [1, mix(c.c1, '#000000', .58)]]);
    else if (kind === 'rainbow') { bg = g.createConicGradient((210 - 90) * Math.PI / 180, W / 2, H / 2); [[0, '#cfd6df'], [.2, '#f7f9fb'], [.4, '#97a2b0'], [.6, '#e9eef3'], [.8, '#b6bfca'], [1, '#cfd6df']].forEach(s => bg.addColorStop(...s)); }
    else if (kind === 'green') bg = lin(g, 0, 0, W, H, 150, [[0, '#0b5d2a'], [.28, '#38e07b'], [.45, '#d4ffe1'], [.62, '#22b45c'], [.82, '#0a4d22'], [1, '#5df29a']]);
    else if (kind === 'gold') bg = lin(g, 0, 0, W, H, 135, [[0, '#6e4b0e'], [.24, '#d9b04a'], [.44, '#fff0b3'], [.6, '#c8952c'], [.8, '#7a5410'], [1, '#e6c35f']]);
    else if (kind === 'coach') bg = lin(g, 0, 0, W, H, 160, [[0, '#25252b'], [1, '#0f0f12']]);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
  }
  function foilTexture(g, kind, W, H, u) { // light static sparkle; the holo or foil board does the rest
    g.save(); g.globalCompositeOperation = 'color-dodge';
    if (kind === 'rainbow') {
      g.globalAlpha = .16; const cols = ['#ff2d8f', '#ffd000', '#2dffb4', '#2da2ff', '#b42dff', '#ff2d8f'];
      const gr = lin(g, 0, 0, W, H, 115, cols.map((c, i) => [i / (cols.length - 1), c])); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    } else if (kind === 'green' || kind === 'gold') {
      g.globalAlpha = .45; g.fillStyle = kind === 'gold' ? 'rgba(255,250,220,.95)' : 'rgba(220,255,230,.9)';
      const step = (kind === 'gold' ? 7 : 8) * u, r = (kind === 'gold' ? .35 : .3) * u;
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    }
    g.restore();
  }

  /* ---------- player and coach fronts ---------- */
  async function playerFront(o, p, kind, img) {
    const u = 7.5, B = 37.5, W = 825, H = 1125, cv = canvas(W, H), g = cv.getContext('2d'), c = ctxOf(o), v = V[kind];
    const X = t => B + t * u;
    frameBg(g, kind, c, W, H);
    // photo
    const px = X(4.4), py = X(4.4), pw = 91.2 * u, ph = 112.6 * u;
    g.fillStyle = v.ring(c); rr(g, px - .9 * u, py - .9 * u, pw + 1.8 * u, ph + 1.8 * u, 2.1 * u); g.fill();
    g.save(); rr(g, px, py, pw, ph, 1.2 * u); g.clip(); g.fillStyle = '#1c2230'; g.fillRect(px, py, pw, ph);
    if (img) cover(g, img, px, py, pw, ph, p.photo.x, p.photo.y, p.photo.z);
    else if (kind !== 'coach') { // family chose no photo: silhouette with the jersey number
      g.fillStyle = lin(g, px, py, pw, ph, 160, [[0, mix(c.c2, c.c1, .78)], [1, c.c2]]); g.fillRect(px, py, pw, ph);
      if (p.n) { font(g, 900, 62 * u, F.display); spacing(g, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.10)'; g.fillText(p.n, px + pw / 2, py + ph * .4); }
      g.fillStyle = 'rgba(255,255,255,.22)'; const sx = px + pw / 2, sy = py + ph * .36;
      g.beginPath(); g.arc(sx, sy, 15 * u, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(sx - 34 * u, py + ph); g.bezierCurveTo(sx - 34 * u, sy + 22 * u, sx - 18 * u, sy + 18 * u, sx, sy + 18 * u); g.bezierCurveTo(sx + 18 * u, sy + 18 * u, sx + 34 * u, sy + 22 * u, sx + 34 * u, py + ph); g.closePath(); g.fill();
    }
    else { // coach without a photo
      g.fillStyle = lin(g, px, py, pw, ph, 160, [[0, c.c2], [1, mix(c.c2, c.c1, .7)]]); g.fillRect(px, py, pw, ph);
      g.drawImage(await svgImg(ICON[c.S.sport]), px + pw / 2 - 18 * u, py + ph / 2 - 24 * u, 36 * u, 36 * u);
      font(g, 900, 10 * u, F.display); spacing(g, 1.2 * u); g.textAlign = 'center'; g.fillStyle = c.c1; g.fillText('HEAD COACH', px + pw / 2, py + ph / 2 + 26 * u);
    }
    const tint = { gold: ['rgba(255,206,100,.55)', 'rgba(140,80,0,.35)'], green: ['rgba(120,255,170,.5)', 'rgba(0,90,40,.35)'], rainbow: ['rgba(255,255,255,.18)', 'rgba(80,90,120,.2)'] }[kind];
    if (tint) { g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = lin(g, px, py, pw, ph, 160, [[0, tint[0]], [1, tint[1]]]); g.fillRect(px, py, pw, ph); g.restore(); }
    if (kind !== 'coach') { g.globalAlpha = .55; g.drawImage(await svgImg(motifSvg(c.S.sport)), px, py, pw, ph); g.globalAlpha = 1; }
    g.fillStyle = lin(g, px, py, pw, ph, 180, [[0, 'rgba(0,0,0,.32)'], [.24, 'rgba(0,0,0,0)'], [.64, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]); g.fillRect(px, py, pw, ph);
    g.restore();
    // team script, season tag
    const [sf, ss] = v.script(c);
    scriptText(g, c.S.team, X(7), X(5.5), 14.5 * u, 62 * u, sf, ss, 1.6 * u, -9, u);
    await pill(g, X(100 - 7), X(7), u, c.S.sport, c.short, 4.2, [.8, 2.4, .8, 1.2], 1.4, 4.8);
    // gold serial
    if (kind === 'gold') {
      font(g, 900, 8.6 * u, F.display); spacing(g, 0); const w1 = g.measureText('1').width; font(g, 900, 4.8 * u, F.display); const w2 = g.measureText('/1').width;
      const w = 2.6 * u + w1 + .3 * u + w2 + 2.6 * u, h = 1.3 * u + 8.6 * .9 * u + 1.5 * u, x = X(100 - 6) - w, y = X(16);
      g.save(); g.shadowColor = 'rgba(255,214,102,.7)'; g.shadowBlur = 5 * u; g.fillStyle = '#2a1a03'; rr(g, x - .6 * u, y - .6 * u, w + 1.2 * u, h + 1.2 * u, 2.4 * u); g.fill(); g.restore();
      g.fillStyle = lin(g, x, y, w, h, 135, [[0, '#fff5cf'], [.45, '#e6b84a'], [1, '#a06e16']]); rr(g, x, y, w, h, 1.8 * u); g.fill();
      g.fillStyle = '#2a1a03'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const base = y + 1.3 * u + 8.6 * .78 * u;
      font(g, 900, 8.6 * u, F.display); g.fillText('1', x + 2.6 * u, base); font(g, 900, 4.8 * u, F.display); g.globalAlpha = .8; g.fillText('/1', x + 2.6 * u + w1 + .3 * u, base); g.globalAlpha = 1;
    }
    // foil chip
    if (v.chip) {
      font(g, 700, 3.8 * u, F.label); spacing(g, .12 * 3.8 * u); const t = v.chip.toUpperCase(), tw = g.measureText(t).width;
      const w = tw + 4.4 * u, h = 3.8 * 1.2 * u + 1.6 * u, x = X(100 - 6.4) - w, y = X(140 - 25) - h;
      if (kind === 'rainbow') g.fillStyle = lin(g, x, y, w, h, 90, [[0, '#ff5fa2'], [.25, '#ffd25f'], [.5, '#5fffc6'], [.75, '#5fb8ff'], [1, '#c25fff']]);
      else { g.fillStyle = kind === 'green' ? '#38e07b' : '#e6c35f'; rr(g, x - .4 * u, y - .4 * u, w + .8 * u, h + .8 * u, 1.4 * u); g.fill(); g.fillStyle = kind === 'green' ? '#062b16' : '#1a1206'; }
      rr(g, x, y, w, h, u); g.fill();
      g.fillStyle = kind === 'rainbow' ? '#101318' : kind === 'green' ? '#7dffb0' : '#ffe38a'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(t, x + 2.2 * u, y + h / 2 + .2 * u);
    }
    // name plate
    const plX = X(4.4), plY = X(140 - 4.4 - 16), plW = 91.2 * u, plH = 16 * u, cy = plY + plH / 2;
    g.fillStyle = v.plate(c); rr(g, plX, plY, plW, plH, 1.2 * u); g.fill();
    if (v.inset) { g.strokeStyle = v.inset; g.lineWidth = .5 * u; rr(g, plX + .25 * u, plY + .25 * u, plW - .5 * u, plH - .5 * u, u); g.stroke(); }
    const posT = kind === 'coach' ? 'COACH' : p.pos || '';
    font(g, 700, 4.2 * u, F.label); spacing(g, 0); const posW = Math.max(10.5 * u, g.measureText(posT).width + 2.8 * u);
    const [pb, pt] = v.pos(c); g.fillStyle = pb === 'gold' ? lin(g, plX + 3 * u, cy - 5.25 * u, posW, 10.5 * u, 135, [[0, '#fff0b3'], [1, '#c8952c']]) : pb;
    rr(g, plX + 3 * u, cy - 5.25 * u, posW, 10.5 * u, 5.25 * u); g.fill();
    g.fillStyle = pt; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(posT, plX + 3 * u + posW / 2, cy + .2 * u);
    const noT = kind === 'coach' || p.n === '' || p.n == null ? '' : '#' + p.n;
    font(g, 900, 9 * u, F.display); const noW = noT ? g.measureText(noT).width : 0;
    const nameX = plX + 3 * u + posW + 2.6 * u, nameMax = plX + plW - 3 * u - noW - (noT ? 2.6 * u : 0) - nameX;
    if (noT) { g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = v.no(c) === 'gold' ? goldText(g, cy - 4 * u, cy + 4 * u) : v.no(c); g.fillText(noT, plX + plW - 3 * u, cy + 3.3 * u); }
    const small = (kind === 'coach' ? 'Coach' : p.f).toUpperCase(), big = (kind === 'coach' ? p.l : p.l).toUpperCase();
    const top = cy - 12.73 * u / 2;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    fit(g, small, nameMax, 600, 4.2 * u, F.label, .14); g.globalAlpha = .85; g.fillStyle = v.small(c); g.fillText(small, nameX, top + 3.1 * u); g.globalAlpha = 1;
    const fb = fit(g, big, nameMax, 900, 9.2 * u, F.display); g.fillStyle = v.name(c) === 'gold' ? goldText(g, top + 4 * u, top + 12.7 * u) : v.name(c);
    g.fillText(big, nameX, top + 4.3 * u + fb.size * .74);
    if (kind === 'rainbow' || kind === 'green' || kind === 'gold') foilTexture(g, kind, W, H, u);
    return cv;
  }

  /* ---------- backs ---------- */
  function rosterLines(o) { return o.players.map(q => `${q.n} ${q.f} ${q.l}`.trim()); }
  function band(g, x, y, w, u, c, num, name, meta, cardno, s) { // s = size set
    const h = s.pad * 2 * u + s.num * u;
    g.fillStyle = c.c2; rr(g, x, y, w, h, 1.4 * u); g.fill();
    g.save(); rr(g, x, y, w, h, 1.4 * u); g.clip(); g.fillStyle = c.c1; g.fillRect(x, y + h - s.inset * u, w, s.inset * u); g.restore();
    font(g, 900, s.num * u, F.display); spacing(g, 0); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = c.c1;
    const nw = g.measureText(num).width; g.fillText(num, x + 3 * u, y + h / 2);
    font(g, 900, s.card * u, F.display); const cw = g.measureText(cardno).width + 3.6 * u, ch = s.card * u + 1.2 * u, cxp = x + w - 3 * u - cw;
    g.fillStyle = c.c1; rr(g, cxp, y + h / 2 - ch / 2, cw, ch, u); g.fill(); g.fillStyle = c.c2; g.textAlign = 'center'; g.fillText(cardno, cxp + cw / 2, y + h / 2 + .2 * u);
    const tx = x + 3 * u + nw + 2.6 * u, maxW = cxp - 2.6 * u - tx; g.textAlign = 'left'; g.fillStyle = c.c3;
    fit(g, name.toUpperCase(), maxW, 900, s.name * u, F.display); g.textBaseline = 'alphabetic'; g.fillText(name.toUpperCase(), tx, y + h / 2 - .3 * u);
    fit(g, meta.toUpperCase(), maxW, 400, s.meta * u, F.label, .08); g.globalAlpha = .8; g.textBaseline = 'top'; g.fillText(meta.toUpperCase(), tx, y + h / 2 + .6 * u); g.globalAlpha = 1;
    return h;
  }
  function roster(g, lines, x, y, w, u, cols, fs, gapX, gapY) {
    font(g, 600, fs * u, F.body); spacing(g, 0); g.fillStyle = '#1a1410'; g.textBaseline = 'top'; g.textAlign = 'left';
    const cw = (w - gapX * u * (cols - 1)) / cols, lh = fs * 1.2 * u + gapY * u, rows = Math.ceil(lines.length / cols);
    lines.forEach((t, i) => { const col = Math.floor(i / rows), row = i % rows; let s = t; while (g.measureText(s).width > cw && s.length > 3) s = s.slice(0, -2) + '…'; g.fillText(s, x + col * (cw + gapX * u), y + row * lh); });
    return rows * lh;
  }
  function foot(g, x, yBottom, w, u, c, fs) {
    g.globalAlpha = .7; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, yBottom - fs * 1.2 * u - 1.6 * u, w, .3 * u);
    font(g, 400, fs * u, F.label); spacing(g, .12 * fs * u); g.fillStyle = '#1a1410'; g.textBaseline = 'bottom';
    g.textAlign = 'left'; g.fillText(`ROOKIE RIP · ${c.S.team} ${c.S.age}`.toUpperCase(), x, yBottom); g.textAlign = 'right'; g.fillText(c.S.season.toUpperCase(), x + w, yBottom); g.globalAlpha = 1;
  }
  function playerBack(o, p, kind, idx) {
    const u = 7.5, B = 37.5, W = 825, H = 1125, cv = canvas(W, H), g = cv.getContext('2d'), c = ctxOf(o);
    g.fillStyle = '#efe8da'; g.fillRect(0, 0, W, H);
    const x = B + 4.4 * u, w = 91.2 * u; let y = B + 4.4 * u;
    const coach = kind === 'coach';
    y += band(g, x, y, w, u, c, coach ? 'HC' : (p.n || '–'), `${p.f} ${p.l}`.trim(), `${coach ? 'Head coach' : p.pos} · ${c.label} · ${c.S.age}`, `${idx}/${c.total}`, { pad: 2.4, num: 10, card: 4.4, name: 6.4, meta: 3.3, inset: 1 }) + 3 * u;
    if (kind === 'gold' || kind === 'green' || kind === 'rainbow') {
      const setName = `${c.S.town} ${c.S.team} ${c.S.age} ${yearOf(c.S.season)}`;
      const t = kind === 'gold' ? `Gold Foil 1/1 · ${p.f} ${p.l}'s only Gold in the ${setName} set` : `${kind === 'green' ? 'Green' : 'Rainbow'} Foil · 1 of 1 ${kind === 'green' ? 'Green' : 'Rainbow'} for ${p.f} ${p.l}`;
      font(g, 700, 3.3 * u, F.label); spacing(g, .06 * 3.3 * u);
      const words = t.toUpperCase().split(' '), lines = []; let line = '';
      for (const wd of words) { const tt = line ? line + ' ' + wd : wd; if (g.measureText(tt).width > w - 4 * u && line) { lines.push(line); line = wd; } else line = tt; }
      if (line) lines.push(line);
      const lh = 3.3 * 1.25 * u, h = lines.length * lh + 2.4 * u; g.fillStyle = mix(c.c1, '#efe8da', .18); rr(g, x, y, w, h, .8 * u); g.fill(); g.fillStyle = c.c1; g.fillRect(x, y, u, h);
      g.fillStyle = '#1a1410'; g.textBaseline = 'top'; g.textAlign = 'left'; lines.forEach((l, i) => g.fillText(l, x + 2 * u, y + 1.2 * u + i * lh + .3 * u));
      y += h + 3 * u;
    }
    scriptText(g, c.S.team, x, y + u, 13 * u, 80 * u, c.c1, c.c2, 1.2 * u, -5, .6 * u);
    y += 15 * u + 3 * u;
    font(g, 700, 3.2 * u, F.label); spacing(g, .14 * 3.2 * u); g.fillStyle = '#6b3a12'; g.textBaseline = 'top'; g.textAlign = 'left';
    g.fillText(`${c.S.town} · ${c.S.season} roster`.toUpperCase(), x, y); y += 3.2 * 1.2 * u + 3 * u;
    const big = o.players.length > 16;
    roster(g, rosterLines(o), x, y, w, u, big ? 3 : 2, big ? 2.5 : 3.4, big ? 2 : 3, big ? .3 : .6);
    foot(g, x, B + 140 * u - 4.4 * u, w, u, c, 3);
    return cv;
  }

  /* ---------- team card (landscape) ---------- */
  async function teamFront(o, teamImg, playerImgs) {
    const W = 1125, H = 825, B = 37.5, u = 10.5, cv = canvas(W, H), g = cv.getContext('2d'), c = ctxOf(o), X = t => B + t * u, TH = 750 / u;
    g.fillStyle = lin(g, 0, 0, W, H, 160, [[0, c.c2], [1, mix(c.c2, '#555555', .7)]]); g.fillRect(0, 0, W, H);
    const px = X(3), py = X(3), pw = 94 * u, ph = (TH - 3 - 15.5) * u;
    g.fillStyle = c.c1; rr(g, px - .7 * u, py - .7 * u, pw + 1.4 * u, ph + 1.4 * u, 1.7 * u); g.fill();
    g.save(); rr(g, px, py, pw, ph, u); g.clip(); g.fillStyle = '#1c2230'; g.fillRect(px, py, pw, ph);
    if (teamImg) cover(g, teamImg, px, py, pw, ph, o.teamPhoto.x ?? 50, o.teamPhoto.y ?? 58, 1);
    else {
      const list = playerImgs.slice(0, 8), cols = Math.min(4, list.length), rows = Math.ceil(list.length / cols), gp = .5 * u;
      g.fillStyle = c.c1; g.fillRect(px, py, pw, ph);
      const cw = (pw - gp * (cols - 1)) / cols, chh = (ph - gp * (rows - 1)) / rows;
      list.forEach(([img, ph2], i) => { const cx = px + (i % cols) * (cw + gp), cyy = py + Math.floor(i / cols) * (chh + gp); g.save(); g.beginPath(); g.rect(cx, cyy, cw, chh); g.clip(); cover(g, img, cx, cyy, cw, chh, ph2.x, ph2.y, 1); g.restore(); });
    }
    g.fillStyle = lin(g, px, py, pw, ph, 180, [[0, 'rgba(0,0,0,.35)'], [.3, 'rgba(0,0,0,0)'], [.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]); g.fillRect(px, py, pw, ph);
    g.restore();
    scriptText(g, c.S.team, X(5.5), X(4.5), 10 * u, 60 * u, c.c1, c.c2, 1.1 * u, -9, u);
    await pill(g, X(100 - 5.5), X(5.5), u, c.S.sport, c.short, 2.8, [.6, 1.8, .6, .9], 1, 3.3);
    const bx = X(3), bw = 94 * u, bh = 11 * u, by = X(TH - 3) - bh;
    g.fillStyle = c.c2; rr(g, bx, by, bw, bh, u); g.fill(); g.save(); rr(g, bx, by, bw, bh, u); g.clip(); g.fillStyle = c.c1; g.fillRect(bx, by + bh - .8 * u, bw, .8 * u); g.restore();
    const cy = by + bh / 2 - .3 * u; g.textBaseline = 'middle'; g.textAlign = 'left';
    font(g, 900, 7.6 * u, F.display); spacing(g, 0); g.fillStyle = c.c1; const yr = yearOf(c.S.season); g.fillText(yr, bx + 3 * u, cy); const yw = g.measureText(yr).width;
    font(g, 700, 2.6 * u, F.label); spacing(g, .14 * 2.6 * u); const m1 = `${c.S.town} · ${c.S.age}`.toUpperCase(), m2 = `${c.label} · ${c.S.season}`.toUpperCase();
    const mw = Math.max(g.measureText(m1).width, g.measureText(m2).width);
    g.fillStyle = c.c3; g.globalAlpha = .8; g.textAlign = 'right'; g.fillText(m1, bx + bw - 3 * u, cy - 1.7 * u); g.fillText(m2, bx + bw - 3 * u, cy + 1.7 * u); g.globalAlpha = 1;
    g.textAlign = 'left'; const nx = bx + 3 * u + yw + 2.2 * u; fit(g, c.S.team.toUpperCase(), bx + bw - 3 * u - mw - 2.2 * u - nx, 900, 7.6 * u, F.display, .05); g.fillStyle = c.c3; g.fillText(c.S.team.toUpperCase(), nx, cy);
    return cv;
  }
  function teamBack(o) {
    const W = 1125, H = 825, B = 37.5, u = 10.5, cv = canvas(W, H), g = cv.getContext('2d'), c = ctxOf(o), TH = 750 / u;
    g.fillStyle = '#efe8da'; g.fillRect(0, 0, W, H);
    const x = B + 3 * u, w = 94 * u; let y = B + 3 * u;
    y += band(g, x, y, w, u, c, "'" + yearOf(c.S.season).slice(2), `${c.S.team} ${c.S.age}`, c.league, `${c.total}/${c.total}`, { pad: 1.6, num: 7, card: 3.2, name: 4.6, meta: 2.4, inset: .8 }) + 2 * u;
    font(g, 700, 2.3 * u, F.label); spacing(g, .14 * 2.3 * u); g.fillStyle = '#6b3a12'; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillText('ROSTER', x, y); y += 2.3 * 1.2 * u + 2 * u;
    const big = o.players.length > 16;
    roster(g, rosterLines(o).concat([`Coach ${o.coach.f} ${o.coach.l}`.trim()]), x, y, w, u, big ? 4 : 3, big ? 2 : 2.5, 2, .5);
    foot(g, x, B + TH * u - 3 * u, w, u, c, 2.2);
    return cv;
  }

  /* ---------- thank-you card ---------- */
  function qrCanvas(text) {
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(box);
    try { new QRCode(box, { text, width: 600, height: 600, colorDark: '#16120f', colorLight: '#efe8da', correctLevel: QRCode.CorrectLevel.M }); return box.querySelector('canvas'); }
    finally { setTimeout(() => box.remove(), 0); }
  }
  function wrapText(g, text, x, y, maxW, lh) {
    const words = text.split(' '); let line = '', yy = y;
    for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = wd; yy += lh; } else line = t; }
    if (line) g.fillText(line, x, yy); return yy + lh;
  }
  function thanksFront(o, qrUrl, social) {
    const u = 7.5, B = 37.5, W = 825, H = 1125, cv = canvas(W, H), g = cv.getContext('2d'), c = ctxOf(o);
    const rg = radial(g, W / 2, H * .2, W * .9, H * .9, [[0, mix(c.c2, '#3a3a3a', .8)], [.7, c.c2], [1, c.c2]]); rg.apply(() => g.fillRect(-2, -2, 4, 4));
    g.fillStyle = lin(g, 0, 0, W, H, 158, [[0, 'rgba(0,0,0,0)'], [.46, 'rgba(0,0,0,0)'], [.46, c.c1], [.64, c.c1], [.64, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H);
    const x = B + 7 * u, w = 86 * u; let y = B + 7 * u;
    font(g, 900, 7 * u, F.display); spacing(g, .16 * 7 * u); g.fillStyle = silver(g, y, y + 7 * u); g.textBaseline = 'top'; g.textAlign = 'left'; g.fillText('ROOKIE RIP', x, y); y += 7 * u + 3.4 * u;
    font(g, 900, 13 * u, F.display); spacing(g, 0); g.fillStyle = '#ece8df'; g.fillText('THANKS FOR', x, y); y += 13 * .88 * u;
    g.fillStyle = c.c1; g.fillText('RIPPING', x, y); const rw = g.measureText('RIPPING ').width; g.fillStyle = '#ece8df'; g.fillText('WITH', x + rw, y); y += 13 * .88 * u; g.fillText('US!', x, y); y += 13 * u + 3.4 * u;
    font(g, 400, 4.2 * u, F.body); g.fillStyle = '#e4ded3';
    y = wrapText(g, 'Gold 1/1 in every pack. Now find your own Gold 1/1 and trade for it! We\'d love to see the moment. Parents, if you have a minute, scan to share your rip video or leave a quick review.', x, y, w, 4.2 * 1.35 * u);
    const rowH = 32 * u + 5.2 * u, ry = B + 140 * u - 6 * u - rowH;
    g.fillStyle = '#efe8da'; rr(g, x, ry, w, rowH, 2.4 * u); g.fill();
    const qr = qrCanvas(qrUrl); if (qr) g.drawImage(qr, x + 2.6 * u, ry + 2.6 * u, 32 * u, 32 * u);
    const sx = x + 2.6 * u + 32 * u + 4 * u; let sy = ry + rowH / 2 - 8 * u; g.fillStyle = '#1a1410'; g.textBaseline = 'top';
    font(g, 900, 6.4 * u, F.display); spacing(g, 0); g.fillText(social.handle, sx, sy); sy += 6.4 * u + .6 * u;
    font(g, 700, 4 * u, F.label); [social.site, social.tag].forEach(t => { g.fillText(t, sx, sy); sy += 4 * 1.2 * u + .6 * u; });
    return cv;
  }
  function brandBack(o) {
    const u = 7.5, W = 825, H = 1125, cv = canvas(W, H), g = cv.getContext('2d'), c = ctxOf(o), B = 37.5;
    const rg = radial(g, W / 2, H / 2, W * .75, H * .75, [[0, mix(c.c1, c.c2, .35)], [.7, c.c2], [1, c.c2]]); rg.apply(() => g.fillRect(-2, -2, 4, 4));
    g.globalAlpha = .7; g.strokeStyle = c.c1; g.lineWidth = .6 * u; rr(g, B + 4.3 * u, B + 4.3 * u, W - 2 * B - 8.6 * u, H - 2 * B - 8.6 * u, 2 * u); g.stroke(); g.globalAlpha = 1;
    font(g, 900, 17 * u, F.display); spacing(g, .06 * 17 * u); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = silver(g, H / 2 - 16 * u, H / 2 + 16 * u); g.fillText('ROOKIE', W / 2 + .5 * u, H / 2 - 7.5 * u); g.fillText('RIP', W / 2 + .5 * u, H / 2 + 7.5 * u);
    return cv;
  }

  /* ---------- pack wrapper front (3.25" x 5" + bleed = 1050 x 1575) ---------- */
  async function wrapperFront(o) {
    const W = 1050, H = 1575, B = 37.5, u = 9.75, cv = canvas(W, H), g = cv.getContext('2d'), c = ctxOf(o), cards = Math.min(o.players.length, 12) + 6;
    const rg = radial(g, W / 2, H * .3, W, H, [[0, mix(c.c2, '#333333', .8)], [.7, c.c2], [1, c.c2]]); rg.apply(() => g.fillRect(-2, -2, 4, 4));
    g.fillStyle = lin(g, 0, 0, W, H, 158, [[0, 'rgba(0,0,0,0)'], [.37, 'rgba(0,0,0,0)'], [.37, c.c1], [.58, c.c1], [.58, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,0)'], [.6, mix(c.c1, '#000000', .55)], [.63, mix(c.c1, '#000000', .55)], [.63, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H);
    const cx = W / 2; g.textAlign = 'center'; g.textBaseline = 'top';
    let y = B + 11 * u;
    font(g, 900, 11 * u, F.display); spacing(g, .14 * 11 * u); g.fillStyle = silver(g, y, y + 11 * u); g.fillText('ROOKIE RIP', cx, y); y += 11 * u + 2.2 * u;
    fit(g, c.league.toUpperCase(), 84 * u, 700, 4.6 * u, F.label, .14); g.fillStyle = c.c1; g.fillText(c.league.toUpperCase(), cx, y);
    const sy = H * .2;
    scriptText(g, c.S.team, cx, sy, 26 * u, 90 * u, c.c1, c.c2, 2.4 * u, -8, u, true);
    font(g, 800, 8.6 * u, F.display); spacing(g, .06 * 8.6 * u); const st = `${c.S.age} · ${c.S.season.toUpperCase()}`; g.fillStyle = silver(g, sy + 28 * u, sy + 37 * u); g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(st, cx, sy + 28 * u);
    // fan of three cards, just above the card count
    const countY = H - B - 11 * u - 9 * u - 2.2 * u - 2 * 5 * 1.25 * u;
    const fy = countY - 6 * u, fw = 24 * u, fh = 33.6 * u;
    [[-18, lin(g, -fw / 2, -fh, fw, fh, 160, [[0, c.c1], [1, mix(c.c1, '#000000', .5)]])], [0, lin(g, -fw / 2, -fh, fw, fh, 135, [[0, '#9aa3ad'], [.45, '#e3e7ec'], [1, '#7d8792']])], [18, lin(g, -fw / 2, -fh, fw, fh, 135, [[0, '#6e4b0e'], [.3, '#d9b04a'], [.5, '#fff0b3'], [.7, '#c8952c'], [1, '#c8952c']])]].forEach(([deg, fill]) => {
      g.save(); g.translate(cx, fy); g.rotate(deg * Math.PI / 180); g.fillStyle = c.c2; rr(g, -fw / 2 - .8 * u, -fh - .8 * u, fw + 1.6 * u, fh + 1.6 * u, 2.4 * u); g.fill(); g.fillStyle = fill; rr(g, -fw / 2, -fh, fw, fh, 1.6 * u); g.fill(); g.restore();
    });
    y = H - B - 11 * u - 9 * u - 2.2 * u - 2 * 5 * 1.25 * u;
    font(g, 900, 9 * u, F.display); spacing(g, .08 * 9 * u); g.fillStyle = silver(g, y, y + 9 * u); g.fillText(`${cards} CARDS`, cx, y); y += 9 * u + 2.2 * u;
    font(g, 700, 5 * u, F.label); spacing(g, .12 * 5 * u);
    const line = (parts, yy) => { const tw = parts.reduce((s, [t]) => s + g.measureText(t).width, 0); let x = cx - tw / 2; g.textAlign = 'left'; parts.forEach(([t, col]) => { g.fillStyle = col; g.fillText(t, x, yy); x += g.measureText(t).width; }); g.textAlign = 'center'; };
    line([['GOLD 1/1', '#e2b444'], [' IN EVERY PACK', c.c1]], y); line([['FIND YOUR OWN ', c.c1], ['GOLD 1/1', '#e2b444']], y + 5 * 1.25 * u);
    return cv;
  }

  /* ---------- team box panels (5.21" x 5.78" x 2.37" at 300 dpi, each with bleed) ---------- */
  function boxBg(g, w, h, a, b) {
    return (c) => {
      const r = radial(g, w / 2, h * .3, w, h, [[0, mix(c.c2, '#3a3a3a', .78)], [.7, c.c2], [1, c.c2]]); r.apply(() => g.fillRect(-2, -2, 4, 4));
      const band = (t0, t1, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h * (a + t0) / 100); g.lineTo(w, h * (b + t0) / 100); g.lineTo(w, h * (b + t1) / 100); g.lineTo(0, h * (a + t1) / 100); g.closePath(); g.fill(); };
      band(-11, 11, c.c1); band(13, 16, mix(c.c1, '#000000', .55));
    };
  }
  async function boxPanels(o) {
    const c = ctxOf(o), D = 300, B = 37.5, BW = Math.round(5.21 * D), BH = Math.round(5.78 * D), BD = Math.round(2.37 * D), packs = Math.min(o.players.length, 20);
    const out = {};
    // front
    { const W = BW + 2 * B, H = BH + 2 * B, cv = canvas(W, H), g = cv.getContext('2d'), u = BW / 100; boxBg(g, W, H, 34, 66)(c);
      g.textAlign = 'center'; g.textBaseline = 'top'; const cx = W / 2; let y = B + 8 * u;
      font(g, 900, 9 * u, F.display); spacing(g, .14 * 9 * u); g.fillStyle = silver(g, y, y + 9 * u); g.fillText('ROOKIE RIP', cx, y); y += 9 * u + 1.5 * u;
      font(g, 700, 4.2 * u, F.label); spacing(g, .3 * 4.2 * u); g.fillStyle = c.c1; g.fillText(`TEAM BOX · ${c.label.toUpperCase()}`, cx, y); y += 4.2 * u + 6 * u;
      scriptText(g, c.S.team, cx, y, 25 * u, 88 * u, c.c1, c.c2, 2 * u, -8, u, true); y += 25 * u + 3 * u;
      font(g, 800, 6.6 * u, F.display); spacing(g, .06 * 6.6 * u); g.fillStyle = '#ece8df'; g.fillText(`${c.S.age} · ${c.S.season.toUpperCase()}`, cx, y);
      const iy = H - B - 7 * u - 4.6 * u - 2 * u - 3 * u - 12 * u; g.drawImage(await svgImg(ICON[c.S.sport]), cx - 6 * u, iy, 12 * u, 12 * u);
      font(g, 900, 4.6 * u, F.display); spacing(g, .06 * 4.6 * u); const t1 = `${packs} PACKS`, t2 = 'GOLD 1/1 IN EVERY PACK', w1 = g.measureText(t1).width + 4.8 * u, w2 = g.measureText(t2).width + 4.8 * u, bh = 4.6 * u + 2 * u, by = H - B - 7 * u - bh;
      let bx = cx - (w1 + w2 + 2 * u) / 2; g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, bx, by, w1, bh, 1.4 * u); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .4 * u; rr(g, bx + .2 * u, by + .2 * u, w1 - .4 * u, bh - .4 * u, 1.2 * u); g.stroke();
      g.fillStyle = '#ece8df'; g.textBaseline = 'middle'; g.fillText(t1, bx + w1 / 2, by + bh / 2 + .2 * u); bx += w1 + 2 * u;
      g.fillStyle = lin(g, bx, by, w2, bh, 135, [[0, '#fff5cf'], [.45, '#e6b84a'], [1, '#a06e16']]); rr(g, bx, by, w2, bh, 1.4 * u); g.fill(); g.fillStyle = '#2a1a03'; g.fillText(t2, bx + w2 / 2, by + bh / 2 + .2 * u);
      out.front = cv; }
    // side (twice: left and right)
    { const W = BD + 2 * B, H = BH + 2 * B, cv = canvas(W, H), g = cv.getContext('2d'), u = BD / 100; boxBg(g, W, H, 66, 34)(c);
      g.save(); g.translate(W / 2, H / 2); g.rotate(Math.PI / 2); font(g, 900, 15 * u, F.display); spacing(g, .12 * 15 * u); g.fillStyle = '#ece8df'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const t = `${c.S.team} ${c.S.age}`.toUpperCase(); fit(g, t, BH * .7, 900, 15 * u, F.display, .12); g.fillText(t, 0, 0); g.restore();
      g.drawImage(await svgImg(ICON[c.S.sport]), W / 2 - 13 * u, H - B - 8 * u - 26 * u, 26 * u, 26 * u); out.side = cv; }
    // top
    { const W = BW + 2 * B, H = BD + 2 * B, cv = canvas(W, H), g = cv.getContext('2d'), u = BW / 100; const r = radial(g, W / 2, H * .3, W, H * 2, [[0, mix(c.c2, '#3a3a3a', .78)], [.7, c.c2], [1, c.c2]]); r.apply(() => g.fillRect(-2, -2, 4, 4));
      g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 900, 8 * u, F.display); spacing(g, .16 * 8 * u); g.fillStyle = silver(g, H / 2 - 9 * u, H / 2); g.fillText('ROOKIE RIP', W / 2, H / 2 - 4 * u);
      font(g, 700, 3.6 * u, F.label); spacing(g, .24 * 3.6 * u); g.fillStyle = c.c1; g.fillText('FIND YOUR OWN GOLD 1/1', W / 2, H / 2 + 4.5 * u); out.top = cv; }
    // back
    { const W = BW + 2 * B, H = BH + 2 * B, cv = canvas(W, H), g = cv.getContext('2d'), u = BW / 100; boxBg(g, W, H, 34, 66)(c);
      const x = B + 8 * u, w = 84 * u; let y = B + 9 * u; g.textAlign = 'left'; g.textBaseline = 'top';
      font(g, 900, 7 * u, F.display); spacing(g, .14 * 7 * u); g.fillStyle = silver(g, y, y + 7 * u); g.fillText('ROOKIE RIP', x, y); y += 7 * u + 4 * u;
      font(g, 900, 7.5 * u, F.display); spacing(g, 0); g.fillStyle = '#ece8df'; g.fillText(`${c.S.team.toUpperCase()} ${c.S.age}`, x, y); y += 7.5 * u + 3 * u;
      font(g, 500, 3.8 * u, F.body); g.fillStyle = '#e4ded3';
      const lines = [`${packs} sealed packs, one for every player.`, `Every pack: ${Math.min(o.players.length, 12)} teammates, the coach card, the team card and a thank-you card.`, 'Plus one Rainbow Foil, one Green Foil and one Gold 1/1, always three different teammates.', 'Every player has exactly one Gold 1/1 in the whole team set. Find your own Gold 1/1 and trade for it!'];
      for (const t of lines) { y = wrapText(g, t, x, y, w, 3.8 * 1.4 * u) + 2 * u; }
      font(g, 700, 3 * u, F.label); spacing(g, .12 * 3 * u); g.fillStyle = '#ece8df'; g.globalAlpha = .75; g.textBaseline = 'bottom';
      g.fillText('ROOKIERIP.COM · @ROOKIERIP · MADE FOR YOUR TEAM', x, H - B - 7 * u); g.globalAlpha = 1; out.back = cv; }
    // flat layout preview: top above front, sides either side, back to the right
    { const W = 2 * BW + 2 * BD + 2 * B, H = BH + 2 * BD + 2 * B, cv = canvas(W, H), g = cv.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      const put = (src, x, y, w, h) => g.drawImage(src, B, B, src.width - 2 * B, src.height - 2 * B, x, y, w, h);
      const y0 = B + BD; put(out.side, B, y0, BD, BH); put(out.front, B + BD, y0, BW, BH); put(out.side, B + BD + BW, y0, BD, BH); put(out.back, B + 2 * BD + BW, y0, BW, BH);
      put(out.top, B + BD, B, BW, BD); g.save(); g.translate(B + BD + BW, B + BD + BH + BD); g.rotate(Math.PI); put(out.top, 0, 0, BW, BD); g.restore();
      g.strokeStyle = '#ff00ff'; g.lineWidth = 3; g.setLineDash([18, 10]);
      [[B + BD, y0, B + BD, y0 + BH], [B + BD + BW, y0, B + BD + BW, y0 + BH], [B + 2 * BD + BW, y0, B + 2 * BD + BW, y0 + BH], [B + BD, y0, B + BD + BW, y0], [B + BD, y0 + BH, B + BD + BW, y0 + BH]].forEach(([a, b2, cc, d]) => { g.beginPath(); g.moveTo(a, b2); g.lineTo(cc, d); g.stroke(); });
      g.setLineDash([]); g.strokeStyle = '#000'; g.strokeRect(B, B, W - 2 * B, H - 2 * B);
      out.flat = cv; }
    return out;
  }

  /* ---------- whole print package ---------- */
  async function fontsReady() {
    if (!document.fonts) return;
    await Promise.all(['900 40px "Big Shoulders Display"', '800 40px "Big Shoulders Display"', '700 40px "Barlow Condensed"', '600 40px "Barlow Condensed"', '400 40px "Barlow Condensed"', '600 40px Barlow', '500 40px Barlow', '400 40px Barlow', '400 40px Yellowtail'].map(f => document.fonts.load(f, 'AaGg19#/').catch(() => {})));
  }
  const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  const pad2 = i => String(i).padStart(2, '0');
  const csv = rows => rows.map(r => r.map(v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v)).join(',')).join('\r\n') + '\r\n';
  const toBlob = (cv, type, q) => new Promise(res => cv.toBlob(res, type, q));

  // Seeded shuffle so the same order always gives the same slot order.
  function seeded(seedStr) { let h = 2166136261; for (const ch of seedStr) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e6) / 1e6; }; }

  function cardList(o) {
    const n = o.players.length, cards = [];
    o.players.forEach((p, i) => {
      const nm = `${p.f} ${p.l}`, s = slug(nm), k = pad2(i + 1);
      cards.push({ id: `B${k}`, type: 'base', player: i, name: nm, file: `B${k}-${s}` });
      cards.push({ id: `R${k}`, type: 'rainbow', player: i, name: nm, file: `R${k}-${s}`, foil: 'rainbow holographic' });
      cards.push({ id: `G${k}`, type: 'green', player: i, name: nm, file: `G${k}-${s}`, foil: 'green foil' });
      cards.push({ id: `A${k}`, type: 'gold', player: i, name: nm, file: `A${k}-${s}`, foil: 'gold foil' });
    });
    cards.push({ id: 'COACH', type: 'coach', name: `Coach ${o.coach.f} ${o.coach.l}`.trim(), file: 'COACH' });
    cards.push({ id: 'TEAM', type: 'team', name: 'Team card (landscape)', file: 'TEAM' });
    cards.push({ id: 'THANKS', type: 'thanks', name: 'Thank-you card', file: 'THANKS' });
    void n; return cards;
  }
  function packSlots(o) {
    const rnd = seeded(o.id || 'demo');
    return o.plan.map(pk => {
      const mid = pk.base.map(i => `B${pad2(i + 1)}`).concat(['COACH', 'TEAM']);
      for (let i = mid.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [mid[i], mid[j]] = [mid[j], mid[i]]; }
      return { pack: pk.pack, slots: ['THANKS', ...mid, `R${pad2(pk.rainbow + 1)}`, `G${pad2(pk.green + 1)}`, `A${pad2(pk.gold + 1)}`] };
    });
  }

  async function buildPackage(o, opts) {
    if (o.kind === 'solo') { if (!window.RRSolo) throw new Error('js/solo-cards.js is not loaded'); return window.RRSolo.buildPackage(o, opts); }
    const { getImage, onProgress = () => {}, qrUrl = 'https://rookierip.com/rip', social = { handle: '@rookierip', site: 'rookierip.com', tag: '#RookieRip' } } = opts;
    // layout: 'list'    = each card design once + pack-list.csv (printer collates)
    //         'folders' = one folder per pack with that pack's cards numbered in order (fixed-set packs, e.g. QPMN)
    //         'pdf'     = one PDF per pack, pages in order: card 1 front, card 1 back, card 2 front...
    const layout = opts.layout || 'list';
    const format = layout === 'pdf' ? 'jpg' : (opts.format || 'png');
    await fontsReady();
    const type = format === 'jpg' ? 'image/jpeg' : 'image/png', ext = format === 'jpg' ? 'jpg' : 'png', q = .95;
    const files = [], cards = cardList(o), packs = packSlots(o), art = {};
    const total = cards.length * 2 + 6 + (layout === 'list' ? 0 : packs.length);
    let done = 0; const step = (what) => onProgress(++done, total, what);
    const add = async (path, cv) => { files.push({ path, blob: await toBlob(cv, type, q) }); step(path); };
    const imgs = await Promise.all(o.players.map(p => p.photo ? getImage(p.photo) : null));
    const coachImg = o.coach.photo ? await getImage(o.coach.photo) : null;
    const teamImg = o.teamPhoto ? await getImage(o.teamPhoto) : null;
    for (const cd of cards) {
      let f, b;
      if (cd.type === 'coach') { f = await playerFront(o, { f: o.coach.f, l: o.coach.l, photo: o.coach.photo || { x: 50, y: 40, z: 1 } }, 'coach', coachImg); b = playerBack(o, { f: o.coach.f, l: o.coach.l }, 'coach', o.players.length + 1); }
      else if (cd.type === 'team') { f = await teamFront(o, teamImg, o.players.map((p, i) => [imgs[i], p.photo]).filter(x => x[0])); b = teamBack(o); }
      else if (cd.type === 'thanks') { f = thanksFront(o, qrUrl, social); b = brandBack(o); }
      else { const p = o.players[cd.player]; f = await playerFront(o, p, cd.type, imgs[cd.player]); b = playerBack(o, p, cd.type, cd.player + 1); }
      const fb = await toBlob(f, type, q); step(cd.id + ' front');
      const bb = await toBlob(b, type, q); step(cd.id + ' back');
      art[cd.id] = { front: fb, back: bb, land: cd.type === 'team' };
      if (layout === 'list') { cd.front = `cards/${cd.file}-front.${ext}`; cd.back = `cards/${cd.file}-back.${ext}`; files.push({ path: cd.front, blob: fb }, { path: cd.back, blob: bb }); }
    }
    const byId = Object.fromEntries(cards.map(c => [c.id, c]));
    const where = {}; // pack/slot -> [front, back]
    if (layout === 'folders') {
      for (const pk of packs) {
        const dir = `packs/pack-${pad2(pk.pack)}`;
        pk.slots.forEach((id, s) => {
          const fr = `${dir}/${pad2(s + 1)}-${byId[id].file}-front.${ext}`, bk = `${dir}/${pad2(s + 1)}-${byId[id].file}-back.${ext}`;
          files.push({ path: fr, blob: art[id].front }, { path: bk, blob: art[id].back }); where[pk.pack + '/' + s] = [fr, bk];
        });
        step(dir);
      }
    } else if (layout === 'pdf') {
      const JsPDF = window.jspdf && window.jspdf.jsPDF;
      if (!JsPDF) throw new Error('PDF library did not load. Check the internet connection and reload the page.');
      for (const pk of packs) {
        const path = `packs/pack-${pad2(pk.pack)}.pdf`;
        let doc = null, page = 0;
        for (let s = 0; s < pk.slots.length; s++) {
          const a = art[pk.slots[s]], w = a.land ? 3.75 : 2.75, h = a.land ? 2.75 : 3.75, orient = a.land ? 'landscape' : 'portrait';
          for (const side of ['front', 'back']) {
            const bytes = new Uint8Array(await a[side].arrayBuffer());
            if (!doc) doc = new JsPDF({ unit: 'in', format: [w, h], orientation: orient, compress: true });
            else doc.addPage([w, h], orient);
            doc.addImage(bytes, 'JPEG', 0, 0, w, h, undefined, 'FAST'); page++;
          }
          where[pk.pack + '/' + s] = [`${path} page ${page - 1}`, `${path} page ${page}`];
        }
        doc.setProperties({ title: `Rookie Rip ${o.id} pack ${pk.pack}` });
        files.push({ path, blob: doc.output('blob') }); step(path);
      }
    }
    await add(`packaging/pack-wrapper-front.${ext}`, await wrapperFront(o));
    const bx = await boxPanels(o);
    await add(`packaging/box-front.${ext}`, bx.front); await add(`packaging/box-side.${ext}`, bx.side); await add(`packaging/box-top.${ext}`, bx.top); await add(`packaging/box-back.${ext}`, bx.back); await add(`packaging/box-flat-layout.${ext}`, bx.flat);
    // spreadsheets
    const qty = {}; packs.forEach(pk => pk.slots.forEach(id => qty[id] = (qty[id] || 0) + 1));
    const boxes = Math.ceil(packs.length / 20);
    const rows = [['pack', 'box', 'slot', 'card_id', 'card_type', 'card_name', 'stock', 'front_file', 'back_file']];
    packs.forEach(pk => pk.slots.forEach((id, s) => { const c = byId[id], w2 = where[pk.pack + '/' + s] || [c.front, c.back]; rows.push([pk.pack, Math.ceil(pk.pack / 20), s + 1, id, c.type, c.name, c.foil || 'standard', w2[0], w2[1]]); }));
    files.push({ path: 'pack-list.csv', blob: new Blob([csv(rows)], { type: 'text/csv' }) });
    const qrows = [['card_id', 'card_type', 'card_name', 'stock', 'quantity', 'front_file', 'back_file']];
    cards.forEach(c => qrows.push([c.id, c.type, c.name, c.foil || 'standard', qty[c.id] || 0, c.front || '', c.back || '']));
    qrows.push(['WRAPPER', 'pack wrapper', 'Sealed foil pack wrapper', 'foil wrapper', packs.length, `packaging/pack-wrapper-front.${ext}`, '']);
    qrows.push(['BOX', 'team box', `Team box, holds up to 20 packs`, 'printed box', boxes, `packaging/box-flat-layout.${ext}`, '']);
    files.push({ path: 'print-quantities.csv', blob: new Blob([csv(qrows)], { type: 'text/csv' }) });
    const totalCards = packs.reduce((s, pk) => s + pk.slots.length, 0);
    const cardsSection = layout === 'list' ? [
      'CARD FILES (cards/)',
      '- Every card design appears once. print-quantities.csv shows how many copies of each to print.'
    ] : layout === 'folders' ? [
      'PACK FOLDERS (packs/pack-01, packs/pack-02, ...)',
      '- One folder per pack. Each folder holds exactly the cards for that pack, numbered in packing order (01 = top card).',
      '- Make every pack as its own fixed set: print the cards in its folder and seal them together. Do not randomize or mix packs.'
    ] : [
      'PACK PDFS (packs/pack-01.pdf, packs/pack-02.pdf, ...)',
      '- One PDF per pack. Pages in packing order: page 1 = card 1 front, page 2 = card 1 back, page 3 = card 2 front, and so on.',
      '- Page size is the card with bleed (2.75" x 3.75"; the team card page is landscape).',
      '- Make every pack as its own fixed set: print one PDF, seal those cards together. Do not randomize or mix packs.'
    ];
    const readme = [
      `ROOKIE RIP PRINT ORDER ${o.id}`,
      `${o.team.town} ${o.team.team} ${o.team.age} · ${LABEL[o.team.sport]} · ${o.team.season}`,
      '',
      `Packs: ${packs.length} sealed foil packs, ${packs[0].slots.length} cards each (${totalCards} cards total).`,
      `Boxes: ${boxes} team box${boxes > 1 ? 'es' : ''}, up to 20 packs per box.`,
      `Unique card designs: ${cards.length} (front + back each).`,
      '',
      ...cardsSection,
      '',
      'CARD SPECS',
      '- Poker size 2.5" x 3.5" trim, 1/8" (0.125") bleed on every side, 300 dpi.',
      '- Portrait cards are 825 x 1125 px. The team card (TEAM) is landscape, 1125 x 825 px, back also landscape.',
      '- Keep text and faces inside 1/8" from the trim line (safe zone).',
      '- Rounded corners, standard 300-330 gsm card stock with gloss finish.',
      '- R## cards: rainbow holographic board. G## cards: green foil or green holo. A## cards: gold foil. One of each per player.',
      '- Every other card: standard stock.',
      '',
      'PACKING (pack-list.csv)',
      '- One row per card in every pack, in order: slot 1 is the top card (thank-you card), the last slot is the Gold 1/1.',
      '- Each pack must contain exactly the cards listed for it.',
      '- Seal every pack in the foil wrapper (packaging/pack-wrapper-front), then put the packs into the team box(es) by the "box" column.',
      '',
      'PACKAGING (packaging/)',
      '- pack-wrapper-front: front panel art for the foil pack, 3.25" x 5" plus bleed. Fit to your wrapper template.',
      '- box-front / box-side / box-top / box-back: panels for a 5.21" x 5.78" x 2.37" box, each with 1/8" bleed. box-flat-layout shows how they join (magenta dashed lines = folds). Fit to your box template.',
      '',
      'SHIPPING',
      '- Ship to the address in packing-slip.html. No invoice or prices in the box. This is a gift for a youth team.',
      ''
    ].join('\r\n');
    files.push({ path: 'README-PRINTER.txt', blob: new Blob([readme], { type: 'text/plain' }) });
    files.push({ path: 'packing-slip.html', blob: new Blob([packingSlip(o, packs.length, boxes)], { type: 'text/html' }) });
    const clean = JSON.parse(JSON.stringify(o)); delete clean.contact; delete clean.consent; delete clean.history; delete clean.adminNote; delete clean.stripeSession; delete clean.paymentIntent;
    files.push({ path: 'order.json', blob: new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' }) });
    onProgress(total, total, 'done');
    return { files, cards, packs };
  }

  function packingSlip(o, packs, boxes) {
    const e = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    const s = o.shipping || {};
    return `<!doctype html><html><head><meta charset="utf-8"><title>Packing slip ${e(o.id)}</title><style>body{font:15px/1.5 Arial,sans-serif;max-width:640px;margin:30px auto;color:#111}h1{font-size:22px;margin:0}table{border-collapse:collapse;width:100%;margin:14px 0}td{border-bottom:1px solid #ddd;padding:7px 4px}.big{font-size:18px;font-weight:700}.box{border:2px solid #111;border-radius:8px;padding:12px 16px;margin:14px 0}</style></head><body>
<h1>ROOKIE RIP · Packing slip</h1><p>Order <b>${e(o.id)}</b> · ${new Date().toLocaleDateString('en-US')}</p>
<div class="box"><div>Ship to</div><div class="big">${e(s.name || (o.contact && o.contact.name) || '')}</div><div>${e(s.line1 || '')}${s.line2 ? '<br>' + e(s.line2) : ''}<br>${e(s.city || '')}${s.city ? ', ' : ''}${e(s.state || '')} ${e(s.zip || '')}</div>${s.phone ? `<div>${e(s.phone)}</div>` : ''}</div>
<table><tr><td>Team</td><td><b>${e(o.team.town)} ${e(o.team.team)} ${e(o.team.age)}</b> · ${e(LABEL[o.team.sport])} · ${e(o.team.season)}</td></tr>
<tr><td>Sealed packs</td><td><b>${packs}</b></td></tr><tr><td>Team boxes</td><td><b>${boxes}</b></td></tr>
${o.contact && o.contact.partyDate ? `<tr><td>Needed by</td><td><b>${e(o.contact.partyDate)}</b></td></tr>` : ''}</table>
<p>Gift order. Please do not include prices or invoices in the box.</p></body></html>`;
  }

  window.RRPrint = { buildPackage, playerFront, playerBack, teamFront, teamBack, thanksFront, brandBack, wrapperFront, boxPanels, fontsReady, cardList, packSlots, packingSlip,
    // shared drawing helpers for js/solo-cards.js
    _h: { F, LABEL, ICON, MOTIF, rgb, mix, lin, radial, rr, font, spacing, fit, svgImg, motifSvg, cover, silver, goldText, scriptText, pill, shortOf, yearOf, ctxOf, canvas, frameBg, foilTexture, band, foot, wrapText, slug, pad2, csv, toBlob } };
})();
