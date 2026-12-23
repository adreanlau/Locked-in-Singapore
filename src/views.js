// The view out of an escape room's windows: a painted panorama of the place the room is in (the Supertrees
// outside the gardeners' hut, the misty Cloud Forest through the archive's glass, the runway below the control
// tower...), drawn for the time and weather of the run. Canvas 2048 x 1200, horizon at y 520.
import { THREE } from './core.js';

const CW = 2048, CH = 1200, HY = 520;
let RNG = Math.random;
const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const r = (a, b) => a + RNG() * (b - a);

function rr(g, x, y, w, h, rad) { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + h, rad); g.arcTo(x + w, y + h, x, y + h, rad); g.arcTo(x, y + h, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath(); }
function grad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }

const SKY = { day: ['#7cc4f4', '#bfe3fb', '#eef8ff'], night: ['#18214d', '#33407a', '#5c5c92'], rain: ['#7d8899', '#a3adbb', '#c9d0da'], snow: ['#b9c6d8', '#dbe3ee', '#f3f6fa'] };
function sky(g, cond, h = HY + 40) {
  g.fillStyle = grad(g, 0, h, SKY[cond] || SKY.day); g.fillRect(0, 0, CW, h);
  if (cond === 'night') { g.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { g.globalAlpha = r(.3, 1); g.fillRect(r(0, CW), r(0, h * .8), r(1.5, 3.5), r(1.5, 3.5)); } g.globalAlpha = 1; g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(1640, 130, 46, 0, 7); g.fill(); g.fillStyle = SKY.night[0]; g.beginPath(); g.arc(1662, 116, 42, 0, 7); g.fill(); }
  else if (cond === 'day') { g.fillStyle = 'rgba(255,250,220,.9)'; g.beginPath(); g.arc(1620, 140, 54, 0, 7); g.fill(); g.fillStyle = 'rgba(255,250,220,.25)'; g.beginPath(); g.arc(1620, 140, 100, 0, 7); g.fill(); }
  // pastel clouds
  const cc = cond === 'night' ? 'rgba(120,120,170,.35)' : cond === 'rain' ? 'rgba(110,118,132,.8)' : 'rgba(255,255,255,.85)';
  g.fillStyle = cc; for (let i = 0; i < (cond === 'rain' ? 9 : 5); i++) { const x = r(0, CW), y = r(40, h * .55), s = r(50, 110); for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (k - 2) * s * .55, y + (k % 2 ? -s * .25 : 0), s * .6, s * .38, 0, 0, 7); g.fill(); } }
}
function tree(g, x, y, s, col = '#5fbf7a') { g.fillStyle = '#8a6440'; g.fillRect(x - s * .07, y - s * .6, s * .14, s * .6); g.fillStyle = col; for (const [dx, dy, rs] of [[0, -.95, .45], [-.3, -.7, .35], [.3, -.7, .35], [0, -.6, .38]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, rs * s, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x - s * .12, y - s * 1.08, s * .18, 0, 7); g.fill(); }
function palm(g, x, y, s) { g.strokeStyle = '#a4794c'; g.lineWidth = s * .08; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * .15, y - s * .5, x + s * .05, y - s); g.stroke(); g.fillStyle = '#4fae6a'; for (let i = 0; i < 7; i++) { const a = -PI0 + i * (PI0 * 2 / 6) - .2; g.save(); g.translate(x + s * .05, y - s); g.rotate(a); g.beginPath(); g.ellipse(s * .32, 0, s * .34, s * .07, .25, 0, 7); g.fill(); g.restore(); } }
const PI0 = Math.PI * .5;
function hdb(g, x, y, w, h, col, night) {
  g.fillStyle = col; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y - h, w, 10);
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + w - 14, y - h, 14, h);
  const fl = Math.floor(h / 30), cols = Math.floor(w / 26);
  for (let f = 1; f < fl; f++) for (let c = 0; c < cols; c++) { g.fillStyle = night ? (RNG() < .55 ? '#ffe39a' : '#2e3a5a') : 'rgba(70,110,140,.55)'; g.fillRect(x + 8 + c * 26, y - h + f * 30, 14, 14); }
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y - 34, w, 34); // void deck
}
function jet(g, x, y, s, dir = 1, col = '#ff9ec7') {
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  g.fillStyle = '#ffffff'; rr(g, -150, -22, 300, 44, 22); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(-150, -8); g.lineTo(-175, -70); g.lineTo(-135, -70); g.lineTo(-100, -18); g.closePath(); g.fill(); // tail
  g.fillStyle = '#e6eaf2'; g.beginPath(); g.moveTo(-20, 8); g.lineTo(-70, 48); g.lineTo(-40, 48); g.lineTo(40, 8); g.closePath(); g.fill(); // wing
  g.fillStyle = '#8fb8e6'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-80 + i * 22, -6, 5, 0, 7); g.fill(); }
  g.fillStyle = '#3a4a6a'; rr(g, 118, -14, 22, 10, 4); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(130, -20); g.lineTo(140, -38); g.lineTo(148, -18); g.fill(); g.beginPath(); g.moveTo(108, -21); g.lineTo(116, -38); g.lineTo(126, -20); g.fill(); // kitty ears
  g.fillStyle = col; g.fillRect(-150, 6, 300, 5);
  g.restore();
}

const SCENES = {
  // the Supertree Grove outside the gardeners' hut
  supertrees(g, c, night) {
    sky(g, c);
    g.fillStyle = night ? '#2f4a5a' : '#bcd8e4'; for (const [x, w, h] of [[120, 160, 200], [330, 120, 150], [1500, 180, 230], [1760, 140, 170]]) g.fillRect(x, HY - h, w, h); // distant towers
    for (const [x, rad] of [[540, 230], [1180, 190]]) { g.fillStyle = night ? 'rgba(120,180,200,.45)' : 'rgba(210,240,250,.85)'; g.beginPath(); g.ellipse(x, HY, rad, rad * .55, 0, PI0 * 2, PI0 * 4); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; for (let k = 1; k < 6; k++) { g.beginPath(); g.ellipse(x, HY, rad * k / 6, rad * .55, 0, PI0 * 2, PI0 * 4); g.stroke(); } } // the two glass domes
    g.fillStyle = night ? '#24433a' : '#7cc98e'; g.fillRect(0, HY, CW, CH - HY);
    const st = (x, y, h, s) => { const w0 = 46 * s, w1 = 20 * s; g.fillStyle = night ? '#6a4c9a' : '#b48ad8'; g.beginPath(); g.moveTo(x - w0, y); g.lineTo(x - w1, y - h); g.lineTo(x + w1, y - h); g.lineTo(x + w0, y); g.fill();
      g.strokeStyle = night ? 'rgba(255,170,230,.7)' : 'rgba(255,255,255,.35)'; g.lineWidth = 3 * s; const hw = t => w0 + (w1 - w0) * t;
      for (let k = 0; k < 10; k++) { const t0 = k / 10, t1 = (k + 1) / 10; g.beginPath(); g.moveTo(x - hw(t0), y - h * t0); g.lineTo(x + hw(t1), y - h * t1); g.moveTo(x + hw(t0), y - h * t0); g.lineTo(x - hw(t1), y - h * t1); g.stroke(); } // the steel lattice
      g.fillStyle = night ? '#ff7fd0' : '#e58fc8'; g.beginPath(); g.moveTo(x - w1, y - h); g.lineTo(x - 120 * s, y - h - 70 * s); g.lineTo(x + 120 * s, y - h - 70 * s); g.lineTo(x + w1, y - h); g.fill();
      g.fillStyle = night ? '#ffa3e0' : '#f6b5dd'; g.beginPath(); g.ellipse(x, y - h - 70 * s, 120 * s, 18 * s, 0, 0, 7); g.fill();
      g.fillStyle = night ? '#3d8a5a' : '#5fbf7a'; for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(x + r(-w0, w0) * (1 - k / 20), y - r(0, h * .9), r(5, 11) * s, 0, 7); g.fill(); }
      if (night) { g.fillStyle = '#fff3a8'; for (let k = 0; k < 26; k++) { g.beginPath(); g.arc(x + r(-115, 115) * s, y - h - 70 * s + r(-10, 10) * s, 3 * s, 0, 7); g.fill(); } } };
    for (const [x, dy, h, sc] of [[120, 60, 300, .8], [560, 40, 260, .7], [1500, 50, 280, .75], [1930, 60, 300, .8]]) st(x, HY + dy, h, sc); // the far ones
    for (const [x, dy, h, sc] of [[330, 140, 430, 1.1], [800, 110, 360, .9], [1060, 170, 520, 1.25], [1320, 120, 380, .95], [1760, 150, 450, 1.05]]) st(x, HY + dy, h, sc);
    g.fillStyle = night ? '#2c5a44' : '#68b97c'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(r(0, CW), r(HY + 160, CH), r(40, 90), 0, 7); g.fill(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = ['#ffb3cf', '#fff07a', '#c9b3ff', '#ffffff'][i % 4]; g.globalAlpha = night ? .5 : 1; g.beginPath(); g.arc(r(0, CW), r(HY + 200, CH), r(4, 8), 0, 7); g.fill(); } g.globalAlpha = 1;
  },
  // inside the Cloud Dome: the misty mountain and its waterfall, under the glass
  cloudforest(g, c, night) {
    g.fillStyle = grad(g, 0, HY + 60, night ? ['#1a2440', '#2c3c5a', '#4a5e74'] : c === 'rain' ? ['#a9b6c2', '#c9d3db', '#e3e9ee'] : ['#cfe9f2', '#e4f4f6', '#f4fbfa']); g.fillRect(0, 0, CW, HY + 60);
    g.strokeStyle = night ? 'rgba(180,200,255,.25)' : 'rgba(255,255,255,.9)'; g.lineWidth = 5; for (let k = -8; k < 16; k++) { g.beginPath(); g.moveTo(k * 180, 0); g.quadraticCurveTo(k * 180 + 300, HY * .5, k * 180 + 520, HY + 60); g.stroke(); g.beginPath(); g.moveTo(k * 180 + 520, 0); g.quadraticCurveTo(k * 180 + 220, HY * .5, k * 180, HY + 60); g.stroke(); } // dome glass ribs
    // jungle across the whole dome behind the mountain: tree ferns and leafy banks
    for (let i = 0; i < 26; i++) { const x = r(0, CW), y = r(HY - 60, HY + 200), hgt = r(160, 320); g.strokeStyle = night ? '#3a3024' : '#8a6a48'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, y + 200); g.lineTo(x + r(-20, 20), y - hgt + 200); g.stroke();
      g.fillStyle = night ? '#24563c' : ['#5fb877', '#4c9a64', '#79c48a'][i % 3]; for (let f = 0; f < 8; f++) { g.save(); g.translate(x, y - hgt + 200); g.rotate(f * .8); g.beginPath(); g.ellipse(60, 0, 70, 14, 0, 0, 7); g.fill(); g.restore(); } }
    for (let i = 0; i < 260; i++) { const x = r(0, CW), y = r(HY + 40, CH); g.fillStyle = night ? ['#1d4a34', '#2f6a4a', '#183c2c'][i % 3] : ['#3f8f5a', '#6cc07e', '#2f7a4c', '#8fd49a'][i % 4]; g.beginPath(); g.arc(x, y, r(16, 40), 0, 7); g.fill(); }
    const mx = 1000; g.fillStyle = night ? '#1f4a38' : '#4f9f6a'; g.beginPath(); g.moveTo(mx - 560, CH); g.bezierCurveTo(mx - 420, 300, mx - 240, 60, mx, 50); g.bezierCurveTo(mx + 240, 60, mx + 420, 300, mx + 560, CH); g.fill();
    for (let i = 0; i < 420; i++) { const t = r(0, 1), y = 70 + t * (CH - 70), half = 60 + t * 520, x = mx + r(-half, half); g.fillStyle = ['#3f8f5a', '#6cc07e', '#2f7a4c', '#8fd49a'][i % 4]; if (night) g.fillStyle = ['#1d4a34', '#2f6a4a', '#183c2c', '#3c7a58'][i % 4]; g.beginPath(); g.arc(x, y, r(12, 32), 0, 7); g.fill(); }
    for (let i = 0; i < 70; i++) { const t = r(.1, 1), half = 60 + t * 500; g.fillStyle = ['#ff9ec7', '#ffffff', '#c9a3ff', '#ffd27a'][i % 4]; g.globalAlpha = night ? .5 : 1; g.beginPath(); g.arc(mx + r(-half, half), 70 + t * (CH - 70), r(5, 9), 0, 7); g.fill(); } g.globalAlpha = 1; // orchids
    g.fillStyle = grad(g, 140, CH, ['rgba(255,255,255,.9)', 'rgba(220,245,255,.85)']); g.fillRect(mx - 46, 140, 92, CH - 140); g.strokeStyle = 'rgba(190,230,250,.9)'; g.lineWidth = 4; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(mx - 40 + k * 10, 150); g.lineTo(mx - 40 + k * 10, CH); g.stroke(); } // waterfall
    g.strokeStyle = night ? '#6a6f86' : '#9aa3ad'; g.lineWidth = 10; g.beginPath(); g.moveTo(mx - 600, 600); g.bezierCurveTo(mx - 300, 520, mx + 300, 700, mx + 640, 560); g.stroke(); // the skywalk
    g.strokeStyle = night ? '#a0a8c0' : '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(mx - 600, 584); g.bezierCurveTo(mx - 300, 504, mx + 300, 684, mx + 640, 544); g.stroke();
    g.fillStyle = grad(g, HY, CH, ['rgba(255,255,255,0)', night ? 'rgba(150,170,210,.5)' : 'rgba(255,255,255,.75)']); g.fillRect(0, HY, CW, CH - HY); // mist
    g.fillStyle = night ? '#1c3c2c' : '#4c9a64'; for (let i = 0; i < 26; i++) { const x = r(0, CW); if (Math.abs(x - mx) < 600) continue; g.beginPath(); g.ellipse(x, CH - r(0, 300), r(60, 130), r(90, 200), r(-.3, .3), 0, 7); g.fill(); } // ferns at the sides
  },
  // Punggol Waterway from the boathouse
  waterway(g, c, night) {
    sky(g, c);
    const cols = ['#f7c6d9', '#c9e4f7', '#fde7b0', '#d5c9f2', '#c4ecd8'];
    for (let i = 0; i < 9; i++) hdb(g, i * 236 - 40, HY + 10, 200, r(230, 360), cols[i % 5], night);
    g.fillStyle = night ? '#2c5040' : '#79c48a'; g.fillRect(0, HY + 10, CW, 50); for (let i = 0; i < 24; i++) tree(g, r(0, CW), HY + 60, r(60, 90), night ? '#2f6648' : '#5fb877');
    g.fillStyle = grad(g, HY + 60, CH, night ? ['#1d2d55', '#2c3f6a'] : c === 'rain' ? ['#8fa3b4', '#a8b8c6'] : ['#6cc3e6', '#9ed9ef']); g.fillRect(0, HY + 60, CW, CH - HY - 60);
    g.strokeStyle = night ? 'rgba(255,226,140,.5)' : 'rgba(255,255,255,.6)'; g.lineWidth = 4; for (let i = 0; i < 60; i++) { const y = r(HY + 80, CH - 200), x = r(0, CW); g.beginPath(); g.moveTo(x, y); g.lineTo(x + r(30, 90), y); g.stroke(); }
    g.strokeStyle = night ? '#c9c0e0' : '#ffffff'; g.lineWidth = 16; g.beginPath(); g.moveTo(1100, HY + 80); g.quadraticCurveTo(1450, HY - 40, 1800, HY + 80); g.stroke(); // a bridge
    g.fillStyle = night ? '#6b5a48' : '#c09868'; g.fillRect(0, CH - 190, CW, 190); g.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < CW; x += 60) g.fillRect(x, CH - 190, 4, 190); // the boardwalk
    g.fillStyle = night ? '#e9e0ff' : '#ffffff'; g.fillRect(0, CH - 260, CW, 10); for (let x = 20; x < CW; x += 120) g.fillRect(x, CH - 260, 10, 70);
    if (night) { g.fillStyle = '#fff1b0'; for (let x = 80; x < CW; x += 360) { g.beginPath(); g.arc(x, CH - 330, 14, 0, 7); g.fill(); g.fillStyle = '#9a9aaa'; g.fillRect(x - 4, CH - 320, 8, 60); g.fillStyle = '#fff1b0'; } }
    g.fillStyle = '#ff9ec7'; rr(g, 520, HY + 230, 180, 30, 14); g.fill(); g.fillStyle = '#ffd27a'; rr(g, 1300, HY + 300, 160, 28, 14); g.fill(); // kayaks
  },
  // a void deck and blocks across the carpark
  hdb(g, c, night) {
    sky(g, c);
    const cols = ['#f7c6d9', '#c9e4f7', '#fde7b0', '#d5c9f2', '#c4ecd8', '#ffd6c2'];
    for (let i = 0; i < 6; i++) hdb(g, i * 360 - 60, HY + 140, 300, r(420, 560), cols[i % 6], night);
    g.fillStyle = night ? '#3a3e4c' : '#9aa0aa'; g.fillRect(0, HY + 140, CW, CH - HY - 140);
    g.fillStyle = night ? '#d8d0a0' : '#ffffff'; for (let x = 0; x < CW; x += 180) g.fillRect(x, HY + 320, 100, 10);
    g.fillStyle = night ? '#2c5a44' : '#78c48a'; g.fillRect(0, CH - 260, CW, 260); for (let i = 0; i < 9; i++) tree(g, 100 + i * 230 + r(-40, 40), CH - 160, r(150, 210), night ? '#2f6648' : '#5fb877');
    for (let i = 0; i < 5; i++) { const x = 140 + i * 400; g.fillStyle = ['#ff9ec7', '#8fd0ff', '#ffd27a', '#b9a3ff', '#9be3b6'][i]; rr(g, x, HY + 200, 160, 70, 26); g.fill(); g.fillStyle = 'rgba(40,50,70,.6)'; rr(g, x + 26, HY + 210, 100, 28, 10); g.fill(); g.fillStyle = '#333'; g.beginPath(); g.arc(x + 36, HY + 272, 16, 0, 7); g.arc(x + 124, HY + 272, 16, 0, 7); g.fill(); } // parked kitty cars
    if (night) { g.fillStyle = '#fff1b0'; for (let x = 200; x < CW; x += 420) { g.fillStyle = '#9a9aaa'; g.fillRect(x - 5, HY + 40, 10, 100); g.fillStyle = '#fff1b0'; g.beginPath(); g.arc(x, HY + 36, 16, 0, 7); g.fill(); } }
  },
  // the hawker centre through the stall's serving hatch
  hawker(g, c, night) {
    g.fillStyle = night ? '#4a4038' : '#efe2cc'; g.fillRect(0, 0, CW, CH);
    g.fillStyle = night ? '#3a322c' : '#d9c8ac'; g.fillRect(0, 0, CW, 120); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 6; for (let x = 0; x < CW; x += 160) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 120); g.stroke(); }
    for (const x of [380, 1000, 1640]) { g.fillStyle = '#7a7a80'; g.fillRect(x - 3, 120, 6, 60); g.save(); g.translate(x, 184); for (let k = 0; k < 3; k++) { g.rotate(PI0 * 4 / 3); g.fillStyle = '#9a9aa0'; rr(g, 0, -10, 120, 20, 10); g.fill(); } g.restore(); g.fillStyle = '#555'; g.beginPath(); g.arc(x, 184, 14, 0, 7); g.fill(); } // ceiling fans
    const dishes = ['CHICKEN RICE', 'LAKSA', 'SATAY', 'KOPI · TEH', 'CHAR KWAY TEOW', 'ROJAK'], sc = ['#ff8fb8', '#ffb347', '#8fd0ff', '#9be3b6', '#c9a3ff', '#ffd27a'];
    for (let i = 0; i < 6; i++) { const x = 40 + i * 336; g.fillStyle = night ? '#5a5048' : '#fff8ec'; g.fillRect(x, 220, 300, 300); g.fillStyle = sc[i]; rr(g, x + 10, 230, 280, 70, 16); g.fill(); g.fillStyle = '#fff'; g.font = '800 34px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(dishes[i], x + 150, 266);
      g.fillStyle = night ? '#3a342e' : '#d4c4a8'; g.fillRect(x + 10, 320, 280, 150); g.fillStyle = '#c9d1d3'; g.fillRect(x, 470, 300, 50); g.fillStyle = night ? '#ffe9a8' : '#fff3c8'; g.beginPath(); g.arc(x + 150, 330, 18, 0, 7); g.fill(); }
    g.fillStyle = night ? '#6a6058' : '#e7d6bc'; g.fillRect(0, 520, CW, CH - 520); g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 3; for (let y = 560; y < CH; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(CW, y); g.stroke(); }
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) { const x = 160 + i * 340 + row * 170, y = 680 + row * 260, s = 1 + row * .35; g.fillStyle = 'rgba(0,0,0,.1)'; g.beginPath(); g.ellipse(x, y + 70 * s, 110 * s, 26 * s, 0, 0, 7); g.fill(); g.fillStyle = '#7a7a80'; g.fillRect(x - 6 * s, y, 12 * s, 70 * s); g.fillStyle = ['#ff9ec7', '#8fd0ff', '#9be3b6'][(i + row) % 3]; g.beginPath(); g.ellipse(x, y, 100 * s, 26 * s, 0, 0, 7); g.fill();
      for (const dx of [-130, 130]) { g.fillStyle = '#c94f4f'; g.beginPath(); g.ellipse(x + dx * s, y + 40 * s, 26 * s, 10 * s, 0, 0, 7); g.fill(); g.fillStyle = '#7a7a80'; g.fillRect(x + dx * s - 4, y + 40 * s, 8, 34 * s); }
      if (RNG() < .6) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 30 * s, y - 6 * s, 22 * s, 8 * s, 0, 0, 7); g.fill(); g.fillStyle = '#ffd27a'; g.beginPath(); g.ellipse(x + 30 * s, y - 6 * s, 14 * s, 6 * s, 0, 0, 7); g.fill(); } }
  },
  // the cinema hall through the projection port
  screen(g) {
    g.fillStyle = '#120a14'; g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#2a1018'; g.fillRect(0, 0, 330, CH); g.fillRect(CW - 330, 0, 330, CH); for (let x = 0; x < 330; x += 40) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 14, CH); g.fillRect(CW - 330 + x, 0, 14, CH); } // curtains
    g.fillStyle = '#fff6e8'; rr(g, 380, 140, CW - 760, 560, 10); g.fill();
    g.fillStyle = '#8fd0ff'; g.fillRect(392, 152, CW - 784, 300); g.fillStyle = '#9be3b6'; g.fillRect(392, 452, CW - 784, 236); // the film: a kitty on a hill
    g.fillStyle = '#fff3a8'; g.beginPath(); g.arc(1500, 260, 60, 0, 7); g.fill(); g.fillStyle = '#ffb3cf'; g.beginPath(); g.arc(1000, 470, 90, 0, 7); g.fill(); g.beginPath(); g.moveTo(930, 410); g.lineTo(945, 330); g.lineTo(990, 395); g.fill(); g.beginPath(); g.moveTo(1070, 410); g.lineTo(1055, 330); g.lineTo(1010, 395); g.fill();
    g.fillStyle = '#333'; g.beginPath(); g.arc(970, 460, 10, 0, 7); g.arc(1030, 460, 10, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,246,220,.07)'; g.beginPath(); g.moveTo(CW / 2 - 30, CH); g.lineTo(380, 140); g.lineTo(CW - 380, 140); g.lineTo(CW / 2 + 30, CH); g.fill(); // the beam
    for (let row = 0; row < 6; row++) { const y = 800 + row * 70, s = 1 + row * .15; for (let i = 0; i < 18; i++) { const x = 70 + i * 112 * s - row * 80; g.fillStyle = row % 2 ? '#6a1424' : '#7a1828'; rr(g, x, y, 92 * s, 80, 22); g.fill(); } }
    g.fillStyle = 'rgba(80,200,120,.9)'; g.fillRect(140, 860, 70, 24); g.fillRect(CW - 210, 860, 70, 24); // exit lights
  },
  // East Coast beach from the lifeguard tower
  beach(g, c, night) {
    sky(g, c, HY + 10);
    g.fillStyle = grad(g, HY, HY + 280, night ? ['#1c2a58', '#24396a'] : c === 'rain' ? ['#7f93a6', '#93a7b8'] : ['#4fb2e0', '#8fd6ee']); g.fillRect(0, HY, CW, 300);
    for (const [x, s] of [[300, .5], [900, .35], [1500, .6], [1850, .3]]) { g.fillStyle = night ? '#3a3e58' : '#5a6a80'; g.fillRect(x, HY - 30 * s, 260 * s, 30 * s); g.fillStyle = night ? '#4a4e68' : '#e05a5a'; g.fillRect(x + 160 * s, HY - 80 * s, 50 * s, 50 * s); if (night) { g.fillStyle = '#fff1a0'; g.fillRect(x + 20, HY - 36 * s, 6, 6); g.fillRect(x + 200 * s, HY - 90 * s, 6, 6); } } // ships waiting at sea
    g.strokeStyle = night ? 'rgba(255,240,200,.35)' : 'rgba(255,255,255,.7)'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { const y = HY + 220 + i * 18; g.beginPath(); for (let x = 0; x <= CW; x += 40) g.lineTo(x, y + Math.sin(x * .02 + i) * 6); g.stroke(); }
    g.fillStyle = night ? '#8a7f66' : '#f6dfae'; g.fillRect(0, HY + 280, CW, CH - HY - 280); g.fillStyle = night ? 'rgba(0,0,0,.08)' : 'rgba(200,160,100,.25)'; for (let i = 0; i < 200; i++) g.fillRect(r(0, CW), r(HY + 300, CH), 6, 3);
    palm(g, 160, CH - 80, 340); palm(g, 1880, CH - 40, 380); palm(g, 1500, HY + 340, 180);
    for (const [x, col] of [[560, '#ff8fb8'], [1160, '#8fd0ff']]) { g.strokeStyle = '#999'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, HY + 520); g.lineTo(x, HY + 400); g.stroke(); g.fillStyle = col; g.beginPath(); g.moveTo(x - 110, HY + 420); g.quadraticCurveTo(x, HY + 330, x + 110, HY + 420); g.closePath(); g.fill(); } // beach umbrellas
    g.fillStyle = '#ff9ec7'; rr(g, 640, HY + 520, 150, 40, 12); g.fill();
  },
  // the sea through the bunker's slit
  sea(g, c, night) {
    sky(g, c, HY + 10);
    g.fillStyle = grad(g, HY, CH, night ? ['#1c2a58', '#2c3f6a'] : c === 'rain' ? ['#7f93a6', '#a3b3c1'] : ['#4fb2e0', '#9fdcf0']); g.fillRect(0, HY, CW, CH - HY);
    for (const [x, s] of [[400, .5], [1200, .4], [1700, .6]]) { g.fillStyle = night ? '#3a3e58' : '#5a6a80'; g.fillRect(x, HY - 30 * s, 260 * s, 30 * s); g.fillRect(x + 160 * s, HY - 80 * s, 50 * s, 50 * s); }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { const y = HY + 60 + i * 50; g.beginPath(); for (let x = 0; x <= CW; x += 40) g.lineTo(x, y + Math.sin(x * .015 + i * 2) * 8); g.stroke(); }
    g.fillStyle = night ? '#6a6450' : '#e9d29a'; g.beginPath(); g.moveTo(0, CH); g.lineTo(0, CH - 300); g.quadraticCurveTo(CW / 2, CH - 420, CW, CH - 280); g.lineTo(CW, CH); g.fill();
    g.strokeStyle = night ? '#4a6a4a' : '#8fbf6a'; g.lineWidth = 5; for (let i = 0; i < 120; i++) { const x = r(0, CW), y = CH - r(120, 330); g.beginPath(); g.moveTo(x, y + 60); g.quadraticCurveTo(x + r(-20, 20), y + 30, x + r(-30, 30), y); g.stroke(); } // dune grass
  },
  // the apron outside the baggage hall
  apron(g, c, night) {
    sky(g, c, HY + 10);
    g.fillStyle = night ? '#4a4870' : '#e8e4f8'; g.fillRect(0, HY - 120, CW, 120); g.fillStyle = night ? '#ffe39a' : '#9fc4e6'; for (let x = 20; x < CW; x += 70) g.fillRect(x, HY - 96, 44, 60); // the terminal across the apron
    g.fillStyle = night ? '#d8c8ff' : '#b08cf0'; g.fillRect(0, HY - 132, CW, 14);
    g.fillStyle = night ? '#3c3f4c' : '#a8acb6'; g.fillRect(0, HY, CW, CH - HY);
    g.fillStyle = night ? '#e8d870' : '#ffd84a'; for (let x = -200; x < CW; x += 300) g.fillRect(x, HY + 200, 160, 10); g.fillRect(0, HY + 420, CW, 8);
    jet(g, 520, HY + 150, 1.6, 1); jet(g, 1540, HY + 110, 1.2, -1, '#b08cf0');
    for (let i = 0; i < 4; i++) { const x = 900 + i * 150, y = HY + 520; g.fillStyle = '#5a8fd0'; g.fillRect(x, y - 60, 120, 60); g.fillStyle = ['#ff8fb8', '#ffd27a', '#9be3b6', '#c9a3ff'][i]; g.fillRect(x + 10, y - 100, 44, 40); g.fillRect(x + 62, y - 90, 44, 30); g.fillStyle = '#333'; g.beginPath(); g.arc(x + 20, y + 4, 12, 0, 7); g.arc(x + 100, y + 4, 12, 0, 7); g.fill(); } // baggage carts
    g.fillStyle = '#ffb347'; rr(g, 640, HY + 450, 180, 80, 14); g.fill(); g.fillStyle = 'rgba(40,50,70,.6)'; g.fillRect(700, HY + 460, 70, 30); g.fillStyle = '#333'; g.beginPath(); g.arc(680, HY + 532, 16, 0, 7); g.arc(790, HY + 532, 16, 0, 7); g.fill(); // tug
    if (night) { g.fillStyle = '#ffffff'; for (let x = 60; x < CW; x += 260) { g.fillStyle = '#9a9aaa'; g.fillRect(x - 4, HY - 10, 8, 80); g.fillStyle = '#fff6c8'; g.fillRect(x - 20, HY - 18, 40, 12); } }
  },
  // the runway from up in the tower cab
  runway(g, c, night) {
    sky(g, c, HY - 60);
    g.fillStyle = grad(g, HY - 80, HY - 40, night ? ['#1c2a58', '#24396a'] : ['#7fc8e8', '#a6daee']); g.fillRect(0, HY - 80, CW, 40); // the sea on the horizon
    g.fillStyle = night ? '#2f5544' : '#8fd09a'; g.fillRect(0, HY - 40, CW, CH - HY + 40);
    const vx = CW / 2, vy = HY - 40;
    g.fillStyle = night ? '#3a3c48' : '#8a8e98'; g.beginPath(); g.moveTo(vx - 30, vy); g.lineTo(vx + 30, vy); g.lineTo(vx + 900, CH); g.lineTo(vx - 900, CH); g.fill(); // runway in perspective
    g.strokeStyle = '#ffffff'; for (let k = 0; k < 12; k++) { const t0 = Math.pow(k / 12, 2), t1 = Math.pow((k + .5) / 12, 2); g.lineWidth = 3 + t1 * 14; g.beginPath(); g.moveTo(vx, vy + t0 * (CH - vy)); g.lineTo(vx, vy + t1 * (CH - vy)); g.stroke(); }
    g.fillStyle = night ? '#ffffff' : 'rgba(255,255,255,.9)'; for (let k = 1; k < 18; k++) { const t = Math.pow(k / 18, 1.8), y = vy + t * (CH - vy), hw = 30 + t * 880, s = (night ? 6 : 3) + t * (night ? 14 : 9); for (const sd of [-1, 1]) { g.fillStyle = night ? (k % 2 ? '#fff3a8' : '#ff9ec7') : '#ffffff'; g.beginPath(); g.arc(vx + sd * (hw + 10 + t * 20), y, s, 0, 7); g.fill(); } }
    g.fillStyle = night ? '#34363f' : '#9ca0aa'; g.beginPath(); g.moveTo(0, HY + 140); g.lineTo(vx - 250, HY + 60); g.lineTo(vx - 200, HY + 70); g.lineTo(0, HY + 190); g.fill(); // taxiway
    jet(g, 420, HY + 120, .7, 1); jet(g, vx + 160, HY + 30, .45, -1, '#b08cf0');
    jet(g, 1500, HY - 230, .55, 1, '#8fd0ff'); // one climbing away
    g.fillStyle = night ? '#4a4870' : '#e8e4f8'; g.fillRect(1640, HY + 40, 400, 120); g.fillStyle = night ? '#ffe39a' : '#9fc4e6'; for (let x = 1660; x < CW; x += 60) g.fillRect(x, HY + 60, 36, 40);
  }
};

const CACHE = {};
export function viewTex(key, cond = 'day', seed = 1) {
  const id = key + cond + seed; if (CACHE[id]) return CACHE[id];
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d');
  RNG = rng(1000 + seed * 7 + key.length * 131); const night = cond === 'night';
  (SCENES[key] || SCENES.supertrees)(g, cond, night);
  if (cond === 'rain') { g.fillStyle = 'rgba(120,135,160,.18)'; g.fillRect(0, 0, CW, CH); }
  if (cond === 'snow') { g.fillStyle = 'rgba(240,246,255,.25)'; g.fillRect(0, 0, CW, CH); g.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(r(0, CW), r(HY + 80, CH), r(40, 120), r(8, 18), 0, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  return (CACHE[id] = t);
}
// streaks (rain) or flakes (snow) that slide down behind the glass
export function fallTex(kind) {
  const id = 'fall' + kind; if (CACHE[id]) return CACHE[id];
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); RNG = rng(77);
  if (kind === 'rain') { g.strokeStyle = 'rgba(220,235,255,.55)'; g.lineWidth = 2; for (let i = 0; i < 70; i++) { const x = r(0, 256), y = r(0, 256); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 26); g.stroke(); } }
  else { g.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(r(0, 256), r(0, 256), r(1.5, 4), 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return (CACHE[id] = t);
}
export const VIEW_H = { hy: HY / CH }; // horizon as a fraction from the top
// the dome's glass roof: sky through a white steel grid
export function ceilTex(cond = 'day') {
  const id = 'ceil' + cond; if (CACHE[id]) return CACHE[id];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = grad(g, 0, 256, (SKY[cond] || SKY.day).slice(0, 2)); g.fillRect(0, 0, 256, 256);
  if (cond !== 'night') { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(90, 120, 70, 26, 0, 0, 7); g.fill(); }
  g.strokeStyle = cond === 'night' ? '#8a90b0' : '#f8faf8'; g.lineWidth = 10; g.strokeRect(0, 0, 256, 256); g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 256); g.moveTo(256, 0); g.lineTo(0, 256); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (CACHE[id] = t);
}
