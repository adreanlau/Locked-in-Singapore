// Kitty Gacha reveal: a full-screen show instead of a capsule.
// A mystery card flies in and pulls in streaks of energy. Its glow hints at the rarity while it charges
// (pink -> purple for Rare -> gold with lightning and screen shake for Legendary), then a white flash,
// the card flips to show the item, light rays spin, shockwaves ring out and stars + confetti burst.
// Tap anywhere to skip straight to the flip.
const TAU = Math.PI * 2;
const TIER = {
  c: { name: 'COMMON', stars: 1, col: '#6cc4ff', pal: ['#6cc4ff', '#bfe6ff', '#ffffff', '#ff9cc4', '#9be3ff'] },
  r: { name: 'RARE', stars: 2, col: '#c17cff', pal: ['#c17cff', '#e2c4ff', '#ff8fd0', '#ffffff', '#9f6bff'] },
  l: { name: 'LEGENDARY', stars: 3, col: '#ffbf2e', pal: ['#ffd84a', '#ffb020', '#fff4c0', '#ffffff', '#ff8fb8', '#ffe9a0'] },
  m: { name: 'MYTHIC', stars: 5, col: '#ff4fd8', pal: ['#ff5a5a', '#ffb020', '#ffe14a', '#5cf08a', '#5cc8ff', '#b07aff', '#ff4fd8', '#ffffff'] },
};
const RANK = { c: 0, r: 1, l: 2, m: 3 };
const hslHex = (h, s, l) => { const k = n => (n + h * 12) % 12, a = s * Math.min(l, 1 - l), f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0'); return '#' + f(0) + f(8) + f(4); };
const PINK = '#ff7fbf';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const eOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const eBack = k => { k = clamp(k, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgba = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const SPR = new Map(); // soft glow sprites, one per colour
function glow(col) {
  let c = SPR.get(col); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, rgba(col, .95)); g.addColorStop(.5, rgba(col, .35)); g.addColorStop(1, rgba(col, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); SPR.set(col, c); return c;
}
function starPath(x, cx, cy, r, rot, inner = .45) {
  x.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * inner : r; x.lineTo(cx + Math.sin(a) * rr, cy - Math.cos(a) * rr); } x.closePath();
}
function bolt(x0, y0, x1, y1) {
  let pts = [[x0, y0], [x1, y1]];
  for (let d = 0; d < 6; d++) {
    const n = []; for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay), off = (Math.random() - .5) * l * .35;
      n.push(pts[i], [(ax + bx) / 2 + (ay - by) / l * off, (ay + by) / 2 + (bx - ax) / l * off]);
    }
    n.push(pts[pts.length - 1]); pts = n;
  }
  return pts;
}

// o: { tier: best tier 'c'|'r'|'l'|'m', cards: [{ tier, img, icon, badge, name }] (1 card, or 10 for a 10x draw), sfx(name, ...args), onClose }
// A 10x draw charges one mystery card (its colour teases the best prize), then it bursts into 10 cards that flip one by one.
export function gachaShow(o) {
  const cards = o.cards && o.cards.length ? o.cards : [{ tier: o.tier, img: o.img, icon: o.icon, badge: o.badge }], multi = cards.length > 1;
  const T = TIER[o.tier] || TIER.c, M = o.tier === 'm', L = o.tier === 'l' || M, R = o.tier === 'r';
  const T1 = M ? 950 : o.tier === 'l' ? 1000 : R ? 1150 : Infinity, T2 = M ? 1650 : L ? 1750 : Infinity, T3 = M ? 2400 : Infinity, RV = M ? 3300 : L ? 2550 : 1850, ENTER = 480;
  const DEAL = RV + 120, FLIP0 = RV + 650, FLIPD = 170, PANEL = multi ? FLIP0 + cards.length * FLIPD + 500 : RV + 850;
  const sfx = (k, ...a) => { try { o.sfx && o.sfx(k, ...a); } catch (e) { } };
  const el = document.createElement('div'); el.id = 'gfx'; el.className = 'gfx g-t' + o.tier + (multi ? ' g-multi' : '');
  const nBest = cards.filter(c => c.tier === o.tier).length; // 10x: say how many of the best tier, so one Legendary never looks like ten
  el.innerHTML = `<div class="gfx-stage"><canvas></canvas><div class="gfx-card"><div class="gfx-in">
    <div class="gfx-face gfx-back"><span class="gfx-q">?</span><b>KITTY GACHA${multi ? ' ×10' : ''}</b></div>
    <div class="gfx-face gfx-front"><span class="gfx-tier">${T.name}</span><div class="gfx-img">${cards[0].img ? `<img src="${cards[0].img}" alt="">` : cards[0].icon || ''}</div>
      <span class="gfx-stars">${'<i>★</i>'.repeat(T.stars)}</span>${cards[0].badge ? `<span class="gfx-badge">${cards[0].badge}</span>` : ''}</div></div></div>
    ${multi ? `<div class="gfx-grid">${cards.map(c => { const ct = TIER[c.tier] || TIER.c; return `<div class="gfx-mc g-t${c.tier}" style="--tc:${ct.col}"><div class="gfx-in"><div class="gfx-face gfx-back"><span class="gfx-q">?</span></div><div class="gfx-face gfx-front">${c.tier !== 'c' ? `<span class="gfx-rib">${ct.name}</span>` : ''}<div class="gfx-img">${c.img ? `<img src="${c.img}" alt="">` : c.icon || ''}</div><span class="gfx-stars">${'<i>★</i>'.repeat(ct.stars)}</span>${c.badge ? `<span class="gfx-badge">${c.badge}</span>` : ''}</div></div><small class="gfx-mn">${c.name || ''}</small></div>`; }).join('')}</div>` : ''}</div>
    <div class="gfx-stamp">${(multi && (M || L || R) ? nBest + ' ' : '') + (M ? 'MYTHIC!' : L ? 'LEGENDARY!' : R ? 'RARE!' : '')}</div><div class="gfx-panel" role="dialog" aria-label="Your prize"></div><button class="gfx-x" aria-label="Close">×</button><p class="gfx-skip">Tap to skip</p>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), x = cv.getContext('2d'), stage = el.querySelector('.gfx-stage'), card = el.querySelector('.gfx-card'), inner = el.querySelector('.gfx-in'), panel = el.querySelector('.gfx-panel');
  const mcs = [...el.querySelectorAll('.gfx-mc')].map((e, i) => ({ e, c: cards[i], x: 0, y: 0, ft: FLIP0 + i * FLIPD, done: false }));
  let W = 0, H = 0, DPR = 1, CW = 0, CH = 0, land = false, maxR = 0, GX = 0, GY = 0, MW = 0, MH = 0;
  const size = () => {
    W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1); cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    land = W > H * 1.15; CH = land ? Math.min(H * .66, 330) : Math.min(H * .35, 330, W * .62 * 1.4); CW = CH / 1.4; maxR = Math.hypot(W, H) * .6;
    card.style.width = CW + 'px'; card.style.height = CH + 'px'; card.style.fontSize = (CW / 10) + 'px';
    if (multi) { // 5 x 2 grid of small cards (with a name under each)
      const gap = 8, cap = 18, aw = land ? W * .54 : W;
      MW = Math.min((aw - 28 - gap * 4) / 5, land ? ((H - 60) / 2 - cap - gap) / 1.4 : 96); MH = MW * 1.4;
      const gw = MW * 5 + gap * 4, gh = (MH + cap) * 2 + gap; GX = (aw - gw) / 2; GY = land ? Math.max(52, (H - gh) / 2 + 14) : Math.max(92, Math.min(H * .12, 96) + 24);
      el.querySelector('.gfx-stamp').style.top = Math.max(4, GY - 40) + 'px'; // small title just above the grid, never over the cards
      mcs.forEach((m, i) => { const c = i % 5, r = Math.floor(i / 5); m.x = GX + c * (MW + gap); m.y = GY + r * (MH + cap + gap); Object.assign(m.e.style, { left: m.x + 'px', top: m.y + 'px', width: MW + 'px', height: MH + 'px', fontSize: (MW / 10) + 'px' });
        m.e.style.setProperty('--dx', (W / 2 - m.x - MW / 2) + 'px'); m.e.style.setProperty('--dy', ((land ? H * .5 : H * .44) - m.y - MH / 2) + 'px'); });
      GX += gw / 2; GY += gh / 2; // grid centre (light rays come from here)
      if (land) Object.assign(panel.style, { left: W * .56 + 'px', width: W * .42 + 'px', top: '50%', transform: 'translateY(-50%)', bottom: 'auto', maxHeight: H * .92 + 'px' });
      else { const top = GY + gh / 2 + 10; Object.assign(panel.style, { left: '4%', width: '92%', top: top + 'px', transform: 'none', bottom: 'auto', maxHeight: (H - top - 4) + 'px' }); }
    } else if (land) Object.assign(panel.style, { left: W * .5 + 'px', width: W * .46 + 'px', top: '50%', transform: 'translateY(-50%)', bottom: 'auto', maxHeight: H * .92 + 'px' });
    else { const top = CH + 84 + 12; Object.assign(panel.style, { left: '4%', width: '92%', top: top + 'px', transform: 'none', bottom: 'auto', maxHeight: (H - top - 4) + 'px' }); }
  };
  size(); addEventListener('resize', size);

  // state
  let t0 = performance.now(), last = t0, raf = 0, cur = PINK, shake = 0, flash = 0, fired = {}, nextTick = ENTER, nextRing = ENTER, closed = false;
  const P = [], streaks = [], rings = [], bolts = [];
  const setGlow = c => { cur = c; card.style.setProperty('--gc', c); };
  setGlow(PINK); card.style.setProperty('--tc', T.col);
  const reduce = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let panelAt = PANEL;
  const skip = () => {
    const t = performance.now() - t0;
    if (t < RV - 5) { t0 = performance.now() - (RV - 5); fired.t1 = fired.t2 = fired.t3 = fired.sw = true; setGlow(L || R ? T.col : PINK); return; }
    if (multi && !fired.pn) { const tn = performance.now() - t0; let j = 0; for (const m of mcs) if (!m.done) m.ft = Math.max(DEAL + 450, tn) + 40 * j++; panelAt = Math.min(panelAt, Math.max(DEAL + 450, tn) + 40 * j + 450); }
  };
  if (reduce) skip();
  el.addEventListener('pointerdown', e => { if (!panel.contains(e.target) && !e.target.closest('.gfx-x')) skip(); });
  el.querySelector('.gfx-x').onclick = () => close();
  const onKey = e => { if (e.key === 'Escape' && el.classList.contains('g-pn')) { e.preventDefault(); close(); } else if ((e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') && !el.classList.contains('g-rv')) { e.preventDefault(); skip(); } };
  addEventListener('keydown', onKey, true);

  const burst = (n, cx, cy, spd, pal = T.pal) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = spd * (.25 + Math.random() * .9), r = Math.random(), col = pick(pal);
      P.push(r < .42 ? { k: 'g', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: .7 + Math.random() * 1.1, s: 12 + Math.random() * 26, col, drag: 2.4, g: 60 }
        : r < .78 ? { k: 's', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 1 + Math.random() * 1.3, s: 4 + Math.random() * 8, col, rot: Math.random() * TAU, vr: (Math.random() - .5) * 10, drag: 2, g: 140 }
          : { k: 'c', x: cx, y: cy, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v * .8 - 200, life: 0, max: 1.8 + Math.random() * 1.4, s: 5 + Math.random() * 5, col: pick([...pal, '#ff7fbf', '#7fe0b0']), rot: Math.random() * TAU, vr: (Math.random() - .5) * 14, drag: 1.6, g: 520, fl: Math.random() * TAU });
    }
  };
  const cardPos = t => {
    const pre = { x: W / 2, y: land ? H * .5 : H * .44 }, fin = land ? { x: W * .27, y: H * .5 } : { x: W / 2, y: CH * .5 + 84 };
    if (multi && t >= RV) return { x: GX, y: GY };
    const k = eOut((t - RV - 450) / 550); return { x: pre.x + (fin.x - pre.x) * k, y: pre.y + (fin.y - pre.y) * k };
  };

  function frame(now) {
    if (closed) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now - t0, k = clamp((t - ENTER) / (RV - ENTER), 0, 1);
    const { x: cx, y: cy } = cardPos(t);

    /* ---- events ---- */
    if (!fired.in) { fired.in = true; sfx('gWhoosh'); }
    if (!fired.sw && t > ENTER) { fired.sw = true; sfx('gSwell', (RV - ENTER) / 1000); }
    if (t < RV && t > nextTick) { sfx('gTick', k); nextTick = t + 300 - 210 * k; }
    if (!fired.t1 && t > T1) { fired.t1 = true; setGlow(TIER.r.col); flash = .55; shake = 8; sfx('gTease', 1); rings.push({ r: CW * .5, v: 900, a: .9, w: 8, col: TIER.r.col }); burst(30, cx, cy, 500); }
    if (!fired.t2 && t > T2) { fired.t2 = true; setGlow(TIER.l.col); flash = .7; shake = 16; sfx('gTease', 2); for (let i = 0; i < 3; i++) bolts.push({ pts: bolt(Math.random() * W, -10, cx + (Math.random() - .5) * CW, cy - CH * .3), life: .22 }); rings.push({ r: CW * .5, v: 1100, a: 1, w: 12, col: TIER.l.col }); burst(50, cx, cy, 700); }
    if (!fired.t3 && t > T3) { fired.t3 = true; flash = .85; shake = 20; sfx('gTease', 3); rings.push({ r: CW * .5, v: 1300, a: 1, w: 14, col: '#ffffff' }); burst(80, cx, cy, 900, TIER.m.pal); for (let i = 0; i < 5; i++) bolts.push({ pts: bolt(Math.random() * W, -10, cx, cy), life: .25, col: hslHex(Math.random(), 1, .6) }); }
    if (t > T3 && t < RV && now - (fired.pg || 0) > 70) { fired.pg = now; setGlow(hslHex((t / 900) % 1, 1, .62)); }
    if (L && t > T2 && t < RV && Math.random() < dt * 5) bolts.push({ pts: bolt(Math.random() < .5 ? -10 : W + 10, Math.random() * H * .7, cx, cy), life: .16 });
    if (!fired.rv && t >= RV) {
      fired.rv = true; setGlow(T.col); flash = 1; shake = L ? 22 : R ? 12 : 7; sfx('gBurst', o.tier); el.classList.add('g-rv');
      try { navigator.vibrate && navigator.vibrate(L ? [40, 60, 120] : R ? [30, 40, 60] : 35); } catch (e) { }
      for (let i = 0; i < (L ? 4 : 3); i++) rings.push({ r: CW * .45, v: 1300 + i * 380, a: 1, w: 14 - i * 3, col: i % 2 ? '#ffffff' : T.col, d: i * .09 });
      burst(L ? 340 : R ? 220 : 140, cx, cy, L ? 1500 : 1150);
      if (L) for (let i = 0; i < 4; i++) bolts.push({ pts: bolt(Math.random() * W, -10, cx, cy), life: .25, col: M ? hslHex(Math.random(), 1, .6) : null });
      if (multi) { card.style.display = 'none'; el.classList.add('g-deal'); mcs.forEach((m, i) => { m.e.style.transitionDelay = (i * 40) + 'ms'; }); }
    }
    if (multi) for (const m of mcs) if (!m.done && t >= m.ft) { // flip the next small card with its own little burst
      m.done = true; m.e.classList.add('f'); const rk = RANK[m.c.tier] || 0, mx = m.x + MW / 2, my = m.y + MH / 2, ct = TIER[m.c.tier] || TIER.c;
      burst([16, 30, 60, 110][rk], mx, my, [380, 520, 800, 1100][rk], ct.pal); sfx('gFlip', rk, mcs.indexOf(m));
      if (rk >= 2) { flash = rk === 3 ? .7 : .4; shake = rk === 3 ? 14 : 8; rings.push({ r: MW * .5, v: 700, a: 1, w: 8, col: ct.col }); }
    }
    if (!fired.st && t > (multi ? Math.min(FLIP0 + cards.length * FLIPD, panelAt - 300) : RV + 260)) { fired.st = true; el.classList.add('g-st'); }
    if (!fired.pn && t > panelAt) { fired.pn = true; el.classList.add('g-pn'); }

    /* ---- card ---- */
    let px = cx, py = cy, sc = land ? 1 : 1.12, rz = 0, ry = 0, fy = 0;
    if (t < ENTER) { const e = eOut(t / ENTER); py = H + CH + (cy - H - CH) * e; sc *= .25 + .75 * eBack(t / ENTER); rz = (1 - e) * -600; }
    else if (t < RV) {
      py += Math.sin(t * .004) * 7; ry = Math.sin(t * .0031) * 16; sc *= 1 + .035 * Math.sin(t * (.012 + .03 * k));
      const a = k * k * (L ? 10 : 6) + (t > T2 ? 5 : 0); px += (Math.random() - .5) * a; py += (Math.random() - .5) * a; rz = (Math.random() - .5) * a * .5;
    } else {
      const p = (t - RV) / 560; fy = 180 * eBack(p); sc *= 1 + .28 * (1 - eOut(p)); if (t > RV + 450) sc = sc * (1 - eOut((t - RV - 450) / 550)) + eOut((t - RV - 450) / 550);
      if (fy >= 180 || p > 1) fy = 180; ry = Math.sin(t * .0015) * 6 * eOut(p - 1); py += Math.sin(t * .0022) * 5 * eOut(p - 1);
    }
    card.style.transform = `translate3d(${px - CW / 2}px,${py - CH / 2}px,0) rotateZ(${rz}deg) rotateY(${ry}deg) scale(${sc})`;
    inner.style.transform = `rotateY(${fy}deg)`;
    shake *= Math.exp(-7 * dt); stage.style.transform = shake > .3 ? `translate3d(${(Math.random() - .5) * shake}px,${(Math.random() - .5) * shake}px,0)` : '';

    /* ---- spawn ---- */
    if (t > ENTER * .6 && t < RV) {
      const n = (40 + 300 * k) * dt; for (let i = 0; i < n + (Math.random() < n % 1 ? 1 : 0); i++) { const a = Math.random() * TAU, r = maxR * (.75 + Math.random() * .35); streaks.push({ a, r, r0: r, v: 450 + Math.random() * 800 + 1100 * k, col: Math.random() < .6 ? cur : '#ffffff' }); }
      if (Math.random() < dt * 18) { const a = Math.random() * TAU, r = CW * (1.2 + Math.random() * 1.5); P.push({ k: 'o', a, r, va: (Math.random() < .5 ? -1 : 1) * (2 + Math.random() * 2), vr: -(80 + Math.random() * 160), life: 0, max: 2, s: 10 + Math.random() * 16, col: cur }); }
      if (t > nextRing) { rings.push({ r: maxR * .55, v: -(maxR * .55 - CW * .55) / .55, a: 0, w: 3, col: cur, in: 1 }); nextRing = t + 560 - 330 * k; }
    } else if (t >= RV) {
      if (Math.random() < dt * (L ? 16 : 8)) { const a = Math.random() * TAU, r = CW * (.6 + Math.random() * .9); P.push({ k: 'tw', x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 1.2, life: 0, max: .9 + Math.random() * .8, s: 4 + Math.random() * 7, col: pick(T.pal), rot: Math.random() }); }
      if (L) { const n = 36 * dt; for (let i = 0; i < n + (Math.random() < n % 1 ? 1 : 0); i++) P.push({ k: 'rn', x: Math.random() * W, y: -12, vx: (Math.random() - .5) * 40, vy: 120 + Math.random() * 220, life: 0, max: 9, s: 2.5 + Math.random() * 4, col: pick(['#ffd84a', '#fff4c0', '#ffb020', '#ffffff']), rot: Math.random() * TAU, ph: Math.random() * TAU }); }
      if (t > RV + 1200 && Math.random() < dt * (L ? .9 : .45)) rings.push({ r: CW * .5, v: 380, a: .45, w: 3, col: T.col });
    }

    /* ---- draw ---- */
    x.setTransform(DPR, 0, 0, DPR, 0, 0); x.globalCompositeOperation = 'source-over';
    const bg = x.createRadialGradient(cx, cy, CW * .2, cx, cy, maxR * 1.1), gl = t >= RV ? .55 : .12 + .3 * k;
    bg.addColorStop(0, rgba(cur, gl)); bg.addColorStop(.35, rgba(cur, gl * .3)); bg.addColorStop(1, 'rgba(14,5,28,0)');
    x.fillStyle = '#130720'; x.fillRect(0, 0, W, H); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter';
    // light rays: faint while charging, full after the flip
    const ri = t >= RV ? Math.min(1, (t - RV) / 250) * (L ? 1 : .8) : (t > T2 ? .35 : t > T1 ? .22 : .1) * k;
    if (M && t >= RV && now - (fired.pg || 0) > 70) { fired.pg = now; cur = hslHex((t / 1400) % 1, 1, .6); }
    if (ri > .01) for (const [n, sp, col, al, wd] of [[14, .00025, cur, .5, .085], [9, -.00017, '#ffffff', .22, .05]]) {
      const g = x.createRadialGradient(cx, cy, CW * .15, cx, cy, maxR); g.addColorStop(0, rgba(col, al * ri)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.beginPath();
      for (let i = 0; i < n; i++) { const a = t * sp + i * TAU / n; x.moveTo(cx, cy); x.arc(cx, cy, maxR, a - wd, a + wd); x.closePath(); } x.fill();
    }
    // energy streaks pulled into the card
    x.lineCap = 'round';
    for (let i = streaks.length - 1; i >= 0; i--) {
      const s = streaks[i]; s.r -= s.v * dt; if (s.r < CW * .3 || t >= RV) { streaks.splice(i, 1); continue; }
      const c = Math.cos(s.a), sn = Math.sin(s.a), len = Math.min(s.v * .06, s.r0 - s.r + 4), al = Math.min(1, (s.r0 - s.r) / 120) * .8;
      x.strokeStyle = rgba(s.col, al); x.lineWidth = 1.6 + s.v / 900; x.beginPath(); x.moveTo(cx + c * s.r, cy + sn * s.r); x.lineTo(cx + c * (s.r + len), cy + sn * (s.r + len)); x.stroke();
    }
    // rings (in-gathering and outward shockwaves)
    for (let i = rings.length - 1; i >= 0; i--) {
      const g = rings[i]; if (g.d > 0) { g.d -= dt; continue; } g.r += g.v * dt;
      if (g.in) { g.a = Math.min(.8, g.a + dt * 2.2); if (g.r <= CW * .55) { rings.splice(i, 1); continue; } }
      else { g.a -= dt * 1.1; g.w = Math.max(1, g.w - dt * 8); if (g.a <= 0) { rings.splice(i, 1); continue; } }
      x.strokeStyle = rgba(g.col, Math.max(0, g.a)); x.lineWidth = g.w; x.beginPath(); x.ellipse(cx, cy, g.r, g.r * (g.in ? 1 : .92), 0, 0, TAU); x.stroke();
    }
    // particles
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.life += dt; if (p.life > p.max) { P.splice(i, 1); continue; } const f = 1 - p.life / p.max;
      if (p.k === 'o') { p.a += p.va * dt; p.r += p.vr * dt; if (p.r < CW * .35 || t >= RV) { P.splice(i, 1); continue; } const s = p.s * (.6 + .4 * f); x.globalAlpha = Math.min(1, p.life * 3); x.drawImage(glow(p.col), cx + Math.cos(p.a) * p.r - s, cy + Math.sin(p.a) * p.r * 1.1 - s, s * 2, s * 2); x.globalAlpha = 1; continue; }
      if (p.k === 'tw') { const a = Math.sin(f * Math.PI); x.fillStyle = rgba(p.col, a); starPath(x, p.x, p.y, p.s * a, p.rot, .32); x.fill(); continue; }
      if (p.k === 'rn') { p.x += (p.vx + Math.sin(p.life * 3 + p.ph) * 30) * dt; p.y += p.vy * dt; if (p.y > H + 20) { P.splice(i, 1); continue; } const a = .55 + .45 * Math.sin(p.life * 9 + p.ph); x.fillStyle = rgba(p.col, a); starPath(x, p.x, p.y, p.s, p.rot + p.life, .4); x.fill(); continue; }
      const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'g') { const s = p.s * (.4 + .6 * f); x.globalAlpha = f; x.drawImage(glow(p.col), p.x - s, p.y - s, s * 2, s * 2); x.globalAlpha = 1; }
      else if (p.k === 's') { p.rot += p.vr * dt; x.fillStyle = rgba(p.col, Math.min(1, f * 1.6)); starPath(x, p.x, p.y, p.s, p.rot); x.fill(); }
      else { p.rot += p.vr * dt; p.fl += dt * 9; x.globalCompositeOperation = 'source-over'; x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.scale(1, Math.cos(p.fl)); x.fillStyle = rgba(p.col, Math.min(1, f * 2)); x.fillRect(-p.s / 2, -p.s * .8, p.s, p.s * 1.6); x.restore(); x.globalCompositeOperation = 'lighter'; }
    }
    // lightning
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i]; b.life -= dt; if (b.life <= 0) { bolts.splice(i, 1); continue; } const fl = Math.random() < .25 ? .3 : 1;
      for (const [w, c] of [[10, rgba(b.col || TIER.l.col, .35 * fl)], [3.5, rgba('#fff7d6', .95 * fl)]]) { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); b.pts.forEach(([a, bb], j) => j ? x.lineTo(a, bb) : x.moveTo(a, bb)); x.stroke(); }
    }
    x.globalCompositeOperation = 'source-over';
    if (flash > .01) { x.fillStyle = `rgba(255,255,255,${flash})`; x.fillRect(0, 0, W, H); flash *= Math.exp(-(t > RV && t < RV + 120 ? 1.5 : 5.5) * dt); }
  }
  raf = requestAnimationFrame(frame);

  function close() {
    if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', onKey, true);
    el.classList.add('out'); setTimeout(() => el.remove(), 260); o.onClose && o.onClose();
  }
  // swap in a 3D picture once it has been rendered (they are made during the charge, so the spin starts at once)
  function setImg(i, url) {
    if (!url) return; const box = multi ? mcs[i] && mcs[i].e.querySelector('.gfx-img') : card.querySelector('.gfx-front .gfx-img');
    if (box) box.innerHTML = `<img src="${url}" alt="">`;
  }
  return { el, panel, close, skip, setImg };
}
