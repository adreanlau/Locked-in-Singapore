// Canvas painters for every surface. Each returns a canvas; main.js turns them into textures.
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const srand = s => { seed = s >>> 0 || 1; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function shade(hex, k) { const [r, g, b] = rgb(hex); const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})`; }
function grain(g, w, h, amt) { const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0); }
function wrapText(g, text, x, y, maxW, lh) {
  for (const para of text.split('\n')) {
    let line = '';
    for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }
    g.fillText(line, x, y); y += lh;
  }
  return y;
}

export function wood(base, rows = 6, cols = 2, w = 512, h = 512, s = 3) {
  srand(s); const [c, g] = cv(w, h); const ph = h / rows;
  for (let r = 0; r < rows; r++) {
    const off = ((r * 0.37) % 1) * w / cols;
    for (let k = -1; k <= cols; k++) {
      const x = off + k * w / cols, pw = w / cols;
      g.fillStyle = shade(base, (rnd() - .5) * .22); g.fillRect(x, r * ph, pw, ph);
      for (let i = 0; i < 18; i++) {
        g.strokeStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,230,200'},${.04 + rnd() * .07})`; g.lineWidth = .6 + rnd() * 1.6;
        const y = r * ph + rnd() * ph; g.beginPath(); g.moveTo(x, y);
        g.bezierCurveTo(x + pw * .3, y + (rnd() - .5) * 8, x + pw * .6, y + (rnd() - .5) * 8, x + pw, y + (rnd() - .5) * 5); g.stroke();
      }
      if (rnd() < .3) { g.fillStyle = 'rgba(40,20,5,.25)'; g.beginPath(); g.ellipse(x + rnd() * pw, r * ph + ph / 2, 6 + rnd() * 8, 3 + rnd() * 3, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, r * ph, 2, ph);
    }
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, r * ph, w, 2);
  }
  grain(g, w, h, 16); return c;
}
export function wallStudy() {
  srand(11); const [c, g] = cv(512, 768);
  g.fillStyle = '#1f4a3d'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(x, 0, 30, 512); }
  g.strokeStyle = 'rgba(210,180,100,.13)'; g.lineWidth = 2;
  for (let y = 32; y < 512; y += 64) for (let x = 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x + 15, y - 14); g.quadraticCurveTo(x + 27, y, x + 15, y + 14); g.quadraticCurveTo(x + 3, y, x + 15, y - 14); g.stroke(); }
  const p = g.createLinearGradient(0, 512, 0, 768); p.addColorStop(0, '#5a361f'); p.addColorStop(1, '#3f2414'); g.fillStyle = p; g.fillRect(0, 512, 512, 256);
  g.fillStyle = '#6e4529'; g.fillRect(0, 512, 512, 18); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 530, 512, 4);
  for (let x = 16; x < 512; x += 128) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.strokeRect(x, 556, 96, 180); g.strokeStyle = 'rgba(255,220,170,.08)'; g.lineWidth = 2; g.strokeRect(x + 4, 560, 88, 172); }
  g.fillStyle = '#2a170c'; g.fillRect(0, 748, 512, 20);
  grain(g, 512, 768, 12); return c;
}
export function labWall() {
  srand(5); const [c, g] = cv(512, 820);
  g.fillStyle = '#2d5d5e'; g.fillRect(0, 0, 512, 460); grain(g, 512, 460, 8);
  const ty = 460, ts = 64;
  for (let y = ty; y < 820; y += ts) for (let x = 0; x < 512; x += ts) { g.fillStyle = shade('#cfe2dc', (rnd() - .5) * .06); g.fillRect(x, y, ts, ts); }
  g.fillStyle = '#8fa7a2'; for (let y = ty; y < 820; y += ts) g.fillRect(0, y, 512, 3); for (let x = 0; x < 512; x += ts) g.fillRect(x, ty, 3, 360);
  g.fillStyle = '#1f6f6a'; g.fillRect(0, ty - 10, 512, 14);
  return c;
}
export function tiles(base, grout, n = 4, s = 2, w = 512) { srand(s); const [c, g] = cv(w, w); const ts = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = shade(base, (rnd() - .5) * .1); g.fillRect(x * ts, y * ts, ts, ts); } g.fillStyle = grout; for (let i = 0; i <= n; i++) { g.fillRect(i * ts - 2, 0, 4, w); g.fillRect(0, i * ts - 2, w, 4); } grain(g, w, w, 10); return c; }
export function plaster(base) { srand(3); const [c, g] = cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256); grain(g, 256, 256, 18); return c; }
export function bricks(base) {
  srand(8); const [c, g] = cv(1024, 512); g.fillStyle = '#9c9384'; g.fillRect(0, 0, 1024, 512);
  const bh = 64, bw = 160;
  for (let r = 0; r < 8; r++) for (let x = -(r % 2) * bw / 2; x < 1024; x += bw) { g.fillStyle = shade(base, (rnd() - .5) * .16); g.fillRect(x + 4, r * bh + 4, bw - 8, bh - 8); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x + 4, r * bh + bh - 14, bw - 8, 10); }
  grain(g, 1024, 512, 22); return c;
}
export function stone() { srand(4); const [c, g] = cv(512, 512); g.fillStyle = '#4a4440'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 70; i++) { const x = rnd() * 512, y = rnd() * 512, r = 28 + rnd() * 40; g.fillStyle = shade('#8a8076', (rnd() - .5) * .35); g.beginPath(); g.ellipse(x, y, r, r * .7, rnd() * 3, 0, 7); g.fill(); } grain(g, 512, 512, 26); return c; }
export function rug() {
  srand(9); const [c, g] = cv(1024, 700); g.fillStyle = '#7a1f2b'; g.fillRect(0, 0, 1024, 700);
  g.strokeStyle = '#d9a441'; g.lineWidth = 10; g.strokeRect(30, 30, 964, 640); g.strokeStyle = '#1d2c4a'; g.lineWidth = 34; g.strokeRect(70, 70, 884, 560);
  g.strokeStyle = '#d9a441'; g.lineWidth = 4; g.strokeRect(96, 96, 832, 508);
  for (let x = 90; x < 950; x += 40) { g.fillStyle = '#e8c47a'; g.beginPath(); g.arc(x, 70, 6, 0, 7); g.arc(x, 630, 6, 0, 7); g.fill(); }
  g.save(); g.translate(512, 350);
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillStyle = '#1d2c4a'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(120, 60, 230, 0); g.quadraticCurveTo(120, -60, 0, 0); g.fill(); }
  g.fillStyle = '#d9a441'; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill(); g.fillStyle = '#7a1f2b'; g.beginPath(); g.arc(0, 0, 48, 0, 7); g.fill(); g.fillStyle = '#e9d6a3'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill();
  g.restore(); grain(g, 1024, 700, 30); return c;
}
export function paper(text, o = {}) {
  const { w = 512, h = 384, size = 44, bg = '#f4ecd6', color = '#2b2a26', font = 'Caveat', weight = 600, pad = 34, title, lined = false } = o;
  srand(w + h); const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (lined) { g.fillStyle = 'rgba(80,120,180,.25)'; for (let y = pad + size; y < h; y += size * 1.15) g.fillRect(0, y + 6, w, 2); }
  g.fillStyle = 'rgba(120,90,40,.08)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 20 + rnd() * 60, 0, 7); g.fill(); }
  g.fillStyle = color; let y = pad + size * .85;
  if (title) { g.font = `700 ${size * .8}px "Special Elite", serif`; g.fillText(title, pad, y); y += size * 1.1; }
  g.font = `${weight} ${size}px "${font}", cursive`; wrapText(g, text, pad, y, w - pad * 2, size * 1.15);
  grain(g, w, h, 10); return c;
}
export function clock() {
  const [c, g] = cv(512, 512); const cx = 256;
  const gr = g.createRadialGradient(cx, cx, 20, cx, cx, 256); gr.addColorStop(0, '#f6efdc'); gr.addColorStop(1, '#ddd0b0'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#2b2218'; g.font = '700 54px "Special Elite", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.font = `700 ${i % 3 ? 34 : 46}px "Special Elite", serif`; g.fillText(R[i], cx + Math.sin(a) * 190, cx - Math.cos(a) * 190); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.lineWidth = i % 5 ? 2 : 5; g.strokeStyle = '#2b2218'; g.beginPath(); g.moveTo(cx + Math.sin(a) * 236, cx - Math.cos(a) * 236); g.lineTo(cx + Math.sin(a) * (i % 5 ? 226 : 218), cx - Math.cos(a) * (i % 5 ? 226 : 218)); g.stroke(); }
  const hand = (ang, len, wd) => { g.save(); g.translate(cx, cx); g.rotate(ang); g.fillStyle = '#16110b'; g.beginPath(); g.moveTo(-wd, 20); g.lineTo(-wd * .5, -len); g.lineTo(0, -len - 16); g.lineTo(wd * .5, -len); g.lineTo(wd, 20); g.fill(); g.restore(); };
  hand((9 + 40 / 60) / 12 * Math.PI * 2, 120, 12); hand(40 / 60 * Math.PI * 2, 175, 8);
  g.fillStyle = '#b8893a'; g.beginPath(); g.arc(cx, cx, 14, 0, 7); g.fill();
  return c;
}
export function landscape() {
  srand(21); const [c, g] = cv(512, 384); const s = g.createLinearGradient(0, 0, 0, 260); s.addColorStop(0, '#f2c27a'); s.addColorStop(1, '#f7e2b5'); g.fillStyle = s; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#fff3c9'; g.beginPath(); g.arc(380, 110, 34, 0, 7); g.fill();
  const hill = (y, col, amp) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 384); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x / 70 + y) * amp + rnd() * 4); g.lineTo(512, 384); g.fill(); };
  hill(200, '#8b9a7a', 18); hill(240, '#5f7a52', 22); hill(290, '#3f5c38', 14);
  g.fillStyle = '#2c3f27'; for (let i = 0; i < 9; i++) { const x = 30 + i * 55 + rnd() * 20, y = 300 + rnd() * 30; g.beginPath(); g.moveTo(x, y - 50); g.lineTo(x - 14, y); g.lineTo(x + 14, y); g.fill(); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '255,240,200' : '40,30,10'},.08)`; g.fillRect(rnd() * 512, rnd() * 384, 3, 2); }
  return c;
}
export function catPortrait() {
  const [c, g] = cv(384, 512); const b = g.createRadialGradient(192, 220, 40, 192, 260, 330); b.addColorStop(0, '#5a4a3a'); b.addColorStop(1, '#1e1812'); g.fillStyle = b; g.fillRect(0, 0, 384, 512);
  g.fillStyle = '#2b2b33'; g.beginPath(); g.ellipse(192, 420, 130, 120, 0, 0, 7); g.fill();
  g.fillStyle = '#e9e0cf'; g.beginPath(); g.ellipse(192, 400, 50, 70, 0, 0, 7); g.fill();
  g.fillStyle = '#3a3a44'; g.beginPath(); g.ellipse(192, 250, 95, 85, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(110, 220); g.lineTo(120, 140); g.lineTo(165, 185); g.fill(); g.beginPath(); g.moveTo(274, 220); g.lineTo(264, 140); g.lineTo(219, 185); g.fill();
  g.fillStyle = '#d9b54a'; g.beginPath(); g.ellipse(158, 245, 16, 12, 0, 0, 7); g.ellipse(226, 245, 16, 12, 0, 0, 7); g.fill();
  g.fillStyle = '#111'; g.fillRect(154, 234, 8, 22); g.fillRect(222, 234, 8, 22);
  g.fillStyle = '#d98a8a'; g.beginPath(); g.moveTo(184, 275); g.lineTo(200, 275); g.lineTo(192, 285); g.fill();
  g.fillStyle = '#7a1f2b'; g.fillRect(120, 330, 144, 18); g.fillStyle = '#d9a441'; g.beginPath(); g.arc(192, 360, 12, 0, 7); g.fill();
  return c;
}
export function spine(col, num) {
  const [c, g] = cv(64, 256); g.fillStyle = col; g.fillRect(0, 0, 64, 256);
  g.fillStyle = '#d9a441'; g.fillRect(0, 18, 64, 6); g.fillRect(0, 232, 64, 6); g.fillRect(0, 28, 64, 2); g.fillRect(0, 226, 64, 2);
  if (num) { g.fillStyle = '#f7e7b0'; g.font = '700 70px "Special Elite", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 32, 130); }
  else { g.fillStyle = 'rgba(217,164,65,.55)'; g.fillRect(14, 90, 36, 4); g.fillRect(14, 150, 36, 4); }
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(.3, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  return c;
}
export function panelDoor(base) {
  const [c, g] = cv(256, 512); g.drawImage(wood(base, 1, 1, 256, 512, 2), 0, 0);
  for (const [x, y, w, h] of [[30, 30, 196, 190], [30, 260, 196, 220]]) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 10; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(255,220,170,.12)'; g.lineWidth = 3; g.strokeRect(x + 10, y + 10, w - 20, h - 20); }
  return c;
}
export function steelDoor() { srand(6); const [c, g] = cv(256, 512); g.fillStyle = '#7d8f97'; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * .05})`; g.fillRect(0, rnd() * 512, 256, 1); } g.fillStyle = '#0d1a20'; g.fillRect(70, 60, 116, 110); g.strokeStyle = '#4c5b62'; g.lineWidth = 8; g.strokeRect(70, 60, 116, 110); g.fillStyle = '#ffd54f'; g.fillRect(30, 300, 196, 26); g.fillStyle = '#222'; g.font = '800 20px Nunito'; g.textAlign = 'center'; g.fillText('KEEP CLOSED', 128, 320); grain(g, 256, 512, 10); return c; }
export function heavyDoor() { const [c, g] = cv(256, 512); g.drawImage(wood('#5b3a22', 1, 5, 256, 512, 4), 0, 0); g.fillStyle = '#2b2b2b'; g.fillRect(0, 90, 256, 26); g.fillRect(0, 400, 256, 26); for (let x = 20; x < 256; x += 50) { g.fillStyle = '#555'; g.beginPath(); g.arc(x, 103, 5, 0, 7); g.arc(x, 413, 5, 0, 7); g.fill(); } return c; }
export function keypad(lcd = '----') {
  const [c, g] = cv(128, 192); g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#18321f'; g.fillRect(14, 12, 100, 30);
  g.fillStyle = '#7CFFB2'; g.font = '700 22px "Special Elite", monospace'; g.textAlign = 'center'; g.fillText(lcd, 64, 35);
  const k = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  k.forEach((t, i) => { const x = 14 + (i % 3) * 35, y = 54 + (i / 3 | 0) * 33; g.fillStyle = '#5c5c5c'; g.fillRect(x, y, 30, 27); g.fillStyle = '#eee'; g.font = '700 16px Nunito'; g.fillText(t, x + 15, y + 19); });
  return c;
}
export function letterLock() { const [c, g] = cv(256, 96); g.fillStyle = '#1d1d1d'; g.fillRect(0, 0, 256, 96); for (let i = 0; i < 4; i++) { g.fillStyle = '#3c3c3c'; g.fillRect(18 + i * 58, 18, 46, 60); g.fillStyle = '#f3e7c4'; g.font = '700 38px "Special Elite"'; g.textAlign = 'center'; g.fillText('?', 41 + i * 58, 62); } return c; }
export function chalk() {
  srand(12); const [c, g] = cv(1024, 480); g.fillStyle = '#1f3a2f'; g.fillRect(0, 0, 1024, 480);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * .04})`; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 480, 60 + rnd() * 120, 20 + rnd() * 40, rnd() * 3, 0, 7); g.fill(); }
  g.fillStyle = '#f4f2e8'; g.font = '700 92px Caveat'; g.fillText('Cooler = H₂O', 70, 140);
  g.font = '600 56px Caveat'; g.fillStyle = '#e8e4cf'; g.fillText('(count the protons!)', 90, 220);
  g.font = '600 46px Caveat'; g.fillStyle = 'rgba(240,240,230,.7)'; g.fillText('E = mc²', 700, 110); g.fillText('pH < 7 → acid', 640, 400);
  g.save(); g.strokeStyle = 'rgba(240,240,230,.7)'; g.lineWidth = 4; g.translate(830, 250); for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, 0, 80, 26, 0, 0, 7); g.stroke(); } g.fillStyle = 'rgba(240,240,230,.8)'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.restore();
  g.font = '600 50px Caveat'; g.fillStyle = 'rgba(240,240,230,.55)'; g.fillText('cooler = 1234', 80, 360); g.fillRect(70, 345, 300, 5); g.font = '600 40px Caveat'; g.fillText('nope', 390, 365);
  grain(g, 1024, 480, 16); return c;
}
export const ELEM = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr'];
export function periodic() {
  const [c, g] = cv(1024, 680); g.fillStyle = '#f3f1e8'; g.fillRect(0, 0, 1024, 680);
  g.fillStyle = '#222'; g.font = '800 34px Nunito'; g.textAlign = 'center'; g.fillText('PERIODIC TABLE OF THE ELEMENTS', 512, 50);
  const cw = 54, ch = 70, x0 = 26, y0 = 80;
  const pos = n => { if (n === 1) return [0, 0]; if (n === 2) return [17, 0]; if (n <= 10) return [n <= 4 ? n - 3 : n + 7, 1]; if (n <= 18) return [n <= 12 ? n - 11 : n - 1, 2]; return [n - 19, 3]; };
  const colr = (x) => x < 2 ? '#f6b26b' : x > 11 ? (x === 17 ? '#9fd3ea' : '#a8d58a') : '#e8a4a8';
  for (let n = 1; n <= 36; n++) { const [x, y] = pos(n); const px = x0 + x * cw, py = y0 + y * ch; g.fillStyle = colr(x); g.fillRect(px, py, cw - 4, ch - 4); g.fillStyle = '#222'; g.font = '700 15px Nunito'; g.textAlign = 'left'; g.fillText(n, px + 4, py + 17); g.font = '800 26px Nunito'; g.textAlign = 'center'; g.fillText(ELEM[n - 1], px + cw / 2 - 2, py + 52); }
  for (let y = 4; y < 7; y++) for (let x = 0; x < 18; x++) { if (y > 4 && x === 2) continue; g.fillStyle = colr(x); g.globalAlpha = .55; g.fillRect(x0 + x * cw, y0 + y * ch, cw - 4, ch - 4); g.globalAlpha = 1; }
  g.fillStyle = '#555'; g.font = '600 20px Nunito'; g.textAlign = 'left'; g.fillText('Small number = atomic number (protons)', 30, 660);
  return c;
}
export const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
export function morseChart() {
  const [c, g] = cv(512, 720); g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 512, 720); g.fillStyle = '#2b2218'; g.font = '700 34px "Special Elite"'; g.textAlign = 'center'; g.fillText('MORSE CODE', 256, 56);
  g.font = '18px Nunito'; g.fillText('dot = short flash    dash = long flash', 256, 86);
  Object.entries(MORSE).forEach(([k, v], i) => {
    const col = i < 13 ? 0 : 1, row = i % 13, x = 50 + col * 240, y = 130 + row * 44;
    g.textAlign = 'left'; g.font = '700 30px "Special Elite"'; g.fillText(k, x, y + 10);
    let px = x + 46; for (const s of v) { if (s === '.') { g.beginPath(); g.arc(px + 7, y, 7, 0, 7); g.fill(); px += 22; } else { g.fillRect(px, y - 5, 30, 10); px += 40; } }
  });
  grain(g, 512, 720, 12); return c;
}
export function plaque() {
  const [c, g] = cv(512, 128); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#e4b85a'); gr.addColorStop(.5, '#b8893a'); gr.addColorStop(1, '#8a6424'); g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#6b4c18'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 108);
  g.fillStyle = '#3a2a10'; g.font = '700 50px "Special Elite"'; g.textAlign = 'center'; g.fillText('LIT · MDCCCXCII', 256, 78); g.font = '20px "Special Elite"'; g.fillText('KEEP THE LIGHT. GUIDE THEM HOME.', 256, 106);
  return c;
}
export function logPages() {
  const [c, g] = cv(1024, 640); g.fillStyle = '#f1e7cc'; g.fillRect(0, 0, 1024, 640); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(505, 0, 14, 640);
  g.fillStyle = 'rgba(80,120,180,.25)'; for (let y = 90; y < 640; y += 48) { g.fillRect(30, y, 460, 2); g.fillRect(534, y, 460, 2); }
  g.fillStyle = '#2b2a26'; g.font = '600 38px Caveat';
  wrapText(g, '12 Oct. Storm again. Locked the matches in my sea chest. The code is the year this old light was first lit.', 40, 82, 450, 48);
  wrapText(g, '13 Oct. If the door sticks, light the lamp. It always spells out the way.', 544, 82, 450, 48);
  return c;
}
export function seaWindow() {
  srand(31); const [c, g] = cv(512, 512); const s = g.createLinearGradient(0, 0, 0, 300); s.addColorStop(0, '#060d1c'); s.addColorStop(1, '#22385a'); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(150,165,190,${.08 + rnd() * .12})`; g.beginPath(); g.ellipse(rnd() * 512, 60 + rnd() * 200, 80 + rnd() * 120, 20 + rnd() * 30, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(230,235,220,.8)'; g.beginPath(); g.arc(380, 110, 26, 0, 7); g.fill();
  const sea = g.createLinearGradient(0, 300, 0, 512); sea.addColorStop(0, '#1c3550'); sea.addColorStop(1, '#08121f'); g.fillStyle = sea; g.fillRect(0, 300, 512, 212);
  for (let y = 310; y < 512; y += 14) { g.strokeStyle = `rgba(160,200,230,${.12 + rnd() * .15})`; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x / 30 + y) * 4); g.stroke(); }
  g.fillStyle = 'rgba(230,240,255,.5)'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * 512, 300 + rnd() * 200, 10 + rnd() * 20, 2);
  return c;
}
export function nightCity() {
  srand(17); const [c, g] = cv(512, 512); const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#0a1228'); s.addColorStop(1, '#2a3558'); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * .8})`; g.fillRect(rnd() * 512, rnd() * 300, 2, 2); }
  g.fillStyle = '#f2eed8'; g.beginPath(); g.arc(150, 120, 40, 0, 7); g.fill();
  for (let x = 0; x < 512; x += 46 + rnd() * 30) { const h = 120 + rnd() * 160; g.fillStyle = '#0b0f1c'; g.fillRect(x, 512 - h, 40 + rnd() * 30, h); for (let i = 0; i < 10; i++) if (rnd() < .4) { g.fillStyle = 'rgba(255,210,120,.85)'; g.fillRect(x + 6 + rnd() * 30, 512 - h + 10 + rnd() * (h - 20), 5, 7); } }
  return c;
}
export function rain() { srand(41); const [c, g] = cv(256, 256); g.clearRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { const x = rnd() * 256, y = rnd() * 256, l = 10 + rnd() * 30; g.strokeStyle = `rgba(200,220,255,${.2 + rnd() * .35})`; g.lineWidth = 1 + rnd(); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + l); g.stroke(); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(210,230,255,.35)'; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1 + rnd() * 2.5, 0, 7); g.fill(); } return c; }
export function crate() { const [c, g] = cv(512, 512); g.drawImage(wood('#9a7348', 5, 1, 512, 512, 9), 0, 0); g.fillStyle = 'rgba(60,35,15,.75)'; g.fillRect(0, 0, 512, 40); g.fillRect(0, 472, 512, 40); g.fillRect(0, 0, 40, 512); g.fillRect(472, 0, 40, 512); g.save(); g.translate(256, 256); g.rotate(-.78); g.fillRect(-340, -22, 680, 44); g.restore(); g.fillStyle = 'rgba(30,20,10,.6)'; g.font = '800 46px "Special Elite"'; g.textAlign = 'center'; g.fillText('LAB SUPPLIES', 256, 140); return c; }
export function barrel() { const [c, g] = cv(512, 512); g.drawImage(wood('#7a4e2e', 1, 12, 512, 512, 13), 0, 0); const ctx = g; ctx.save(); ctx.translate(256, 0); ctx.rotate(Math.PI / 2); ctx.restore(); g.fillStyle = '#2f2f2f'; g.fillRect(0, 70, 512, 26); g.fillRect(0, 416, 512, 26); g.fillRect(0, 230, 512, 18); return c; }
export function chestTex() { const [c, g] = cv(512, 256); g.drawImage(wood('#6a4428', 4, 2, 512, 256, 14), 0, 0); g.fillStyle = '#2b2b2b'; g.fillRect(60, 0, 34, 256); g.fillRect(418, 0, 34, 256); g.fillStyle = '#666'; for (const x of [77, 435]) for (const y of [30, 128, 226]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } return c; }
export function sign(text, bg, fg, w = 512, h = 192, size = 80, font = '800 {s}px Nunito') { const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font.replace('{s}', size); g.textAlign = 'center'; g.textBaseline = 'middle'; const lines = text.split('\n'); lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05)); return c; }
export function uvText() { const [c, g] = cv(1024, 512); g.clearRect(0, 0, 1024, 512); g.fillStyle = '#7a1fff'; g.shadowColor = '#c08cff'; g.shadowBlur = 24; g.font = '700 150px Caveat'; g.textAlign = 'center'; g.fillText('DOOR =', 512, 210); g.fillText('ELEMENT 10', 512, 380); return c; }
export function globe() { srand(55); const [c, g] = cv(512, 256); g.fillStyle = '#c9b27a'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#7a8f5a'; for (let i = 0; i < 9; i++) { g.beginPath(); const x = rnd() * 512, y = 40 + rnd() * 170; g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x + (rnd() - .5) * 140, y + (rnd() - .5) * 90); g.fill(); } g.strokeStyle = 'rgba(80,50,20,.4)'; for (let x = 0; x < 512; x += 43) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } grain(g, 512, 256, 20); return c; }
export function stripes(a, b, n = 8) { const [c, g] = cv(256, 64); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 256 / n, 0, 256 / n, 64); } return c; }
export function curtain() { const [c, g] = cv(256, 512); for (let x = 0; x < 256; x++) { const v = .55 + .45 * Math.sin(x / 256 * Math.PI * 10); g.fillStyle = shade('#6e1622', (v - .7) * .8); g.fillRect(x, 0, 1, 512); } grain(g, 256, 512, 12); return c; }
export function dot() { const [c, g] = cv(64, 64); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; }
export function leather(col) { srand(77); const [c, g] = cv(256, 256); g.fillStyle = col; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .12})`; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1 + rnd() * 4, 0, 7); g.fill(); } grain(g, 256, 256, 14); return c; }
export function epoxy() { srand(19); const [c, g] = cv(512, 512); g.fillStyle = '#3b4548'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '0,0,0'},${rnd() * .12})`; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 512); return c; }
export function ceilingTiles() { const [c, g] = cv(256, 256); g.fillStyle = '#c9d2d0'; g.fillRect(0, 0, 256, 256); srand(23); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .15})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); } g.fillStyle = '#8b9593'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 0, 5, 256); return c; }

/* ---------- v3: parameterised puzzle art + open-world surfaces ---------- */
export function clockAt(h, m, fast = '') {
  const [c, g] = cv(512, 512); const cx = 256;
  const gr = g.createRadialGradient(cx, cx, 20, cx, cx, 256); gr.addColorStop(0, '#f6efdc'); gr.addColorStop(1, '#ddd0b0'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#2b2218'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.font = `700 ${i % 3 ? 34 : 46}px "Special Elite", serif`; g.fillText(R[i], cx + Math.sin(a) * 190, cx - Math.cos(a) * 190); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.lineWidth = i % 5 ? 2 : 5; g.strokeStyle = '#2b2218'; g.beginPath(); g.moveTo(cx + Math.sin(a) * 236, cx - Math.cos(a) * 236); g.lineTo(cx + Math.sin(a) * (i % 5 ? 226 : 218), cx - Math.cos(a) * (i % 5 ? 226 : 218)); g.stroke(); }
  if (fast) { g.font = '600 26px "Special Elite"'; g.fillStyle = '#7a1f1f'; g.fillText(fast, cx, cx + 92); }
  const hand = (ang, len, wd) => { g.save(); g.translate(cx, cx); g.rotate(ang); g.fillStyle = '#16110b'; g.beginPath(); g.moveTo(-wd, 20); g.lineTo(-wd * .5, -len); g.lineTo(0, -len - 16); g.lineTo(wd * .5, -len); g.lineTo(wd, 20); g.fill(); g.restore(); };
  hand(((h % 12) + m / 60) / 12 * Math.PI * 2, 120, 12); hand(m / 60 * Math.PI * 2, 175, 8);
  g.fillStyle = '#b8893a'; g.beginPath(); g.arc(cx, cx, 14, 0, 7); g.fill();
  return c;
}
export function plaqueText(main, sub) {
  const [c, g] = cv(1024, 256); g.scale(2, 2); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#e4b85a'); gr.addColorStop(.5, '#b8893a'); gr.addColorStop(1, '#8a6424'); g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#6b4c18'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 108);
  g.fillStyle = '#3a2a10'; g.textAlign = 'center'; let s = 50; g.font = `700 ${s}px "Special Elite"`; while (g.measureText(main).width > 470 && s > 20) { s -= 2; g.font = `700 ${s}px "Special Elite"`; } g.fillText(main, 256, 74);
  g.font = '20px "Special Elite"'; g.fillText(sub || '', 256, 106); return c;
}
export function board(lines, scribble = true) {
  srand(lines.join('').length + 12); const [c, g] = cv(1024, 480); g.fillStyle = '#1f3a2f'; g.fillRect(0, 0, 1024, 480);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * .04})`; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 480, 60 + rnd() * 120, 20 + rnd() * 40, rnd() * 3, 0, 7); g.fill(); }
  lines.forEach((l, i) => { g.fillStyle = i ? '#e8e4cf' : '#f4f2e8'; g.font = `${i ? 600 : 700} ${i ? 58 : 90}px Caveat`; g.fillText(l, 70 + i * 16, 140 + i * 90); });
  if (scribble) { g.font = '600 46px Caveat'; g.fillStyle = 'rgba(240,240,230,.6)'; g.fillText('E = mc²', 720, 110); g.fillText('pH < 7 → acid', 660, 410); }
  grain(g, 1024, 480, 16); return c;
}
export function uvLines(lines) { const [c, g] = cv(1024, 512); g.clearRect(0, 0, 1024, 512); g.fillStyle = '#7a1fff'; g.shadowColor = '#c08cff'; g.shadowBlur = 24; g.font = '700 140px Caveat'; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, 512, 200 + i * 170 - (lines.length - 1) * 60)); return c; }
export function shape(g, k, x, y, r, col) {
  g.fillStyle = col; g.beginPath();
  if (k === 0) { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } }
  if (k === 1) g.arc(x, y, r * .85, 0, 7);
  if (k === 2) { g.moveTo(x, y - r); g.lineTo(x + r * .95, y + r * .75); g.lineTo(x - r * .95, y + r * .75); }
  if (k === 3) g.rect(x - r * .78, y - r * .78, r * 1.56, r * 1.56);
  if (k === 4) { g.moveTo(x, y - r); g.lineTo(x + r * .75, y); g.lineTo(x, y + r); g.lineTo(x - r * .75, y); }
  if (k === 5) { g.moveTo(x - r * .3, y - r); g.lineTo(x + r * .3, y - r); g.lineTo(x + r * .3, y - r * .3); g.lineTo(x + r, y - r * .3); g.lineTo(x + r, y + r * .3); g.lineTo(x + r * .3, y + r * .3); g.lineTo(x + r * .3, y + r); g.lineTo(x - r * .3, y + r); g.lineTo(x - r * .3, y + r * .3); g.lineTo(x - r, y + r * .3); g.lineTo(x - r, y - r * .3); g.lineTo(x - r * .3, y - r * .3); }
  g.closePath(); g.fill();
}
export const SHAPE_COL = ['#d8a417', '#2f6fbf', '#3a9b55', '#c8322b', '#8a4fc0', '#e0712a'];
export function symbolPoster(vals) {
  const [c, g] = cv(512, 680); g.fillStyle = '#f3efe2'; g.fillRect(0, 0, 512, 680); g.fillStyle = '#222'; g.font = '800 40px Nunito'; g.textAlign = 'center'; g.fillText('THE KEY', 256, 60);
  vals.forEach((v, i) => { const y = 130 + i * 92; shape(g, i, 150, y, 34, SHAPE_COL[i]); g.fillStyle = '#222'; g.font = '800 64px Nunito'; g.fillText('= ' + v, 320, y + 22); });
  grain(g, 512, 680, 10); return c;
}
export function symbolNote(seq, title) {
  const [c, g] = cv(512, 300); g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, 512, 300); g.fillStyle = '#2b2a26'; g.font = '600 40px Caveat'; g.fillText(title, 30, 56);
  seq.forEach((k, i) => shape(g, k, 256 + (i - (seq.length - 1) / 2) * 100, 175, 38, SHAPE_COL[k])); grain(g, 512, 300, 10); return c;
}
export function cipherPoster(shift) {
  const [c, g] = cv(512, 680); g.fillStyle = '#1d2433'; g.fillRect(0, 0, 512, 680); g.fillStyle = '#ffd54f'; g.font = '800 44px Nunito'; g.textAlign = 'center'; g.fillText('SECRET SHIFT', 256, 70);
  g.strokeStyle = '#ffd54f'; g.lineWidth = 6; g.beginPath(); g.arc(256, 300, 170, 0, 7); g.stroke(); g.beginPath(); g.arc(256, 300, 120, 0, 7); g.stroke();
  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; g.font = '700 24px Nunito';
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 - Math.PI / 2; g.fillStyle = '#fff'; g.fillText(AB[i], 256 + Math.cos(a) * 146, 308 + Math.sin(a) * 146); g.fillStyle = '#9fb3d8'; g.fillText(AB[(i + 26 - shift) % 26], 256 + Math.cos(a) * 96, 308 + Math.sin(a) * 96); }
  g.fillStyle = '#fff'; g.font = '800 44px Nunito'; g.fillText('BACK ' + shift, 256, 316);
  g.font = '600 30px Nunito'; g.fillStyle = '#ffd54f'; g.fillText(`Outer letter → inner letter`, 256, 530); g.fillText(`(${AB[shift]} becomes A)`, 256, 575);
  return c;
}
export const CNAME = { R: 'Red', B: 'Blue', G: 'Green', Y: 'Yellow', P: 'Purple', O: 'Orange' };
export const CHEX = { R: '#d0352b', B: '#2f6fd0', G: '#2f9e55', Y: '#f0c419', P: '#8a4fc0', O: '#ee7d24' };
export function dotsPainting(seq) {
  srand(seq.length * 7 + 3); const [c, g] = cv(640, 400); g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 640, 400);
  g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 200); g.lineTo(600, 200); g.stroke();
  seq.forEach((k, i) => { const x = 110 + i * (420 / Math.max(1, seq.length - 1)); g.fillStyle = CHEX[k]; g.beginPath(); g.arc(x, 200, 46, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x - 14, 186, 14, 0, 7); g.fill(); });
  g.fillStyle = 'rgba(60,40,20,.6)'; g.font = 'italic 24px "Special Elite"'; g.fillText('"In Order"', 470, 370); grain(g, 640, 400, 14); return c;
}
export function scrap(i, n, d) {
  srand(i * 13 + n); const [c, g] = cv(256, 200); g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 256, 200);
  g.fillStyle = '#f4ecd6'; g.beginPath(); g.moveTo(8, 12); for (let x = 20; x <= 248; x += 18) g.lineTo(x, 6 + rnd() * 14); g.lineTo(250, 188); for (let x = 236; x >= 8; x -= 18) g.lineTo(x, 182 + rnd() * 14); g.closePath(); g.fill();
  g.fillStyle = '#2b2a26'; g.font = '600 30px Caveat'; g.fillText(`piece ${i} of ${n}`, 30, 52); g.font = '700 110px Caveat'; g.textAlign = 'center'; g.fillText(d, 128, 160); return c;
}
export function facade(o = {}) {
  const { base = '#d9d2c3', win = '#3a4a5a', lit = 0, cols = 6, rows = 8, frame = '#bdb5a5', w = 256, h = 512, s = 1, stripe = null, glass = false } = o;
  srand(s); const [c, g] = cv(w, h); g.fillStyle = base; g.fillRect(0, 0, w, h);
  const cw = w / cols, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    if (stripe && r % 2 === 0) { g.fillStyle = stripe; g.fillRect(0, r * rh, w, rh * .18); }
    for (let k = 0; k < cols; k++) {
      const on = rnd() < lit; g.fillStyle = on ? (rnd() < .5 ? '#ffd98a' : '#fff1c4') : glass ? shade(win, (rnd() - .5) * .3) : win;
      if (glass) g.fillRect(k * cw + 1, r * rh + 1, cw - 2, rh - 2); else { g.fillRect(k * cw + cw * .18, r * rh + rh * .28, cw * .64, rh * .5); g.fillStyle = frame; g.fillRect(k * cw + cw * .18, r * rh + rh * .78, cw * .64, rh * .05); }
    }
  }
  grain(g, w, h, 8); return c;
}
export function emissiveWindows(o = {}) { const { cols = 6, rows = 8, lit = .4, w = 256, h = 512, s = 1, glass = false } = o; srand(s); const [c, g] = cv(w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const cw = w / cols, rh = h / rows; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) if (rnd() < lit) { g.fillStyle = rnd() < .5 ? '#ffcf7a' : '#fff0c0'; if (glass) g.fillRect(k * cw + 1, r * rh + 1, cw - 2, rh - 2); else g.fillRect(k * cw + cw * .18, r * rh + rh * .28, cw * .64, rh * .5); } return c; }
export function skyGrad(stops, stars = 0) { const [c, g] = cv(16, 512); const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([p, col]) => gr.addColorStop(p, col)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); return c; }
export function starfield() { srand(91); const [c, g] = cv(1024, 512); g.clearRect(0, 0, 1024, 512); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${.2 + rnd() * .8})`; const s = rnd() < .1 ? 2 : 1; g.fillRect(rnd() * 1024, rnd() * 300, s, s); } return c; }
export function grass(base = '#4f7d3a') { srand(61); const [c, g] = cv(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = shade(base, (rnd() - .5) * .5); g.fillRect(rnd() * 512, rnd() * 512, 2, 3 + rnd() * 4); } return c; }
export function paving(a = '#b9b0a2', b = '#a39a8c', n = 8) {
  srand(62); const [c, g] = cv(512, 512); const s = 512 / n; g.fillStyle = '#6f685e'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const x0 = x * s + 2, y0 = y * s + 2, w = s - 4, base = shade((x + y) % 2 ? a : b, (rnd() - .5) * .14);
    g.fillStyle = base; g.fillRect(x0, y0, w, w);
    // speckled stone, worn centre, bevelled edges (lit top-left, shaded bottom-right)
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.04 + rnd() * .07})`; g.fillRect(x0 + rnd() * w, y0 + rnd() * w, 1 + rnd() * 2, 1 + rnd() * 2); }
    const gr = g.createRadialGradient(x0 + w / 2, y0 + w / 2, 2, x0 + w / 2, y0 + w / 2, w * .7); gr.addColorStop(0, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = gr; g.fillRect(x0, y0, w, w);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x0, y0, w, 2); g.fillRect(x0, y0, 2, w); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x0, y0 + w - 2, w, 2); g.fillRect(x0 + w - 2, y0, 2, w);
    if (rnd() < .12) { g.fillStyle = 'rgba(60,50,40,.12)'; g.beginPath(); g.ellipse(x0 + rnd() * w, y0 + rnd() * w, 6 + rnd() * 14, 4 + rnd() * 9, rnd() * 3, 0, 7); g.fill(); } }
  // a little moss in the joints
  for (let i = 0; i < 140; i++) { const k = rnd() < .5, t = Math.floor(rnd() * n) * s; g.fillStyle = `rgba(90,120,60,${.25 + rnd() * .25})`; if (k) g.fillRect(t - 1.5, rnd() * 512, 3, 3 + rnd() * 8); else g.fillRect(rnd() * 512, t - 1.5, 3 + rnd() * 8, 3); }
  grain(g, 512, 512, 12); return c;
}
export function sand() {
  srand(63); const [c, g] = cv(512, 512); g.fillStyle = '#e4d1a2'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '190,165,115' : '245,232,200'},.18)`; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 40 + rnd() * 80, 20 + rnd() * 50, rnd() * 3, 0, 7); g.fill(); }
  // wind ripples
  for (let y = 0; y < 512; y += 9 + rnd() * 6) { g.strokeStyle = 'rgba(160,130,80,.16)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x * .03 + y) * 3 + Math.sin(x * .011) * 4); g.stroke();
    g.strokeStyle = 'rgba(255,248,225,.18)'; g.lineWidth = 1.4; g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y - 2 + Math.sin(x * .03 + y) * 3 + Math.sin(x * .011) * 4); g.stroke(); }
  for (let i = 0; i < 14000; i++) { g.fillStyle = shade('#e2cf9f', (rnd() - .5) * .45); g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 1.5, 1 + rnd() * 1.5); }
  // shells and pebbles
  for (let i = 0; i < 26; i++) { const x = rnd() * 512, y = rnd() * 512; g.fillStyle = ['#fff6ec', '#f4d6c8', '#d9c2a8', '#b8a48c'][i % 4]; g.beginPath(); g.ellipse(x, y, 2 + rnd() * 3, 1.5 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x - 1, y + 2, 4, 1); }
  return c;
}
export function asphalt(lines = true) {
  srand(64); const [c, g] = cv(256, 512); g.fillStyle = '#8d88ab'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = shade('#8d88ab', (rnd() - .5) * .55); g.fillRect(rnd() * 256, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
  // tyre wear down each lane, patched seams and a few hairline cracks
  for (const x of [64, 192]) { const gr = g.createLinearGradient(x - 40, 0, x + 40, 0); gr.addColorStop(0, 'rgba(40,36,60,0)'); gr.addColorStop(.5, 'rgba(40,36,60,.12)'); gr.addColorStop(1, 'rgba(40,36,60,0)'); g.fillStyle = gr; g.fillRect(x - 40, 0, 80, 512); }
  for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(60,56,84,.22)'; g.fillRect(rnd() * 180, rnd() * 480, 40 + rnd() * 50, 20 + rnd() * 30); }
  for (let i = 0; i < 6; i++) { let x = rnd() * 256, y = rnd() * 512; g.strokeStyle = 'rgba(40,36,56,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 18; y += rnd() * 14; g.lineTo(x, y); } g.stroke(); }
  if (lines) { g.fillStyle = '#ece6cc'; for (let y = 0; y < 512; y += 128) g.fillRect(124, y, 8, 70); g.fillStyle = '#d8c25a'; g.fillRect(10, 0, 6, 512); g.fillRect(240, 0, 6, 512);
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(120,116,140,.5)'; const k = rnd(); g.fillRect(k < .33 ? 10 + rnd() * 6 : k < .66 ? 240 + rnd() * 6 : 124 + rnd() * 8, rnd() * 512, 1, 1); } }
  return c;
}
export function lattice(col = '#8c4b8f') { const [c, g] = cv(256, 256); g.fillStyle = shade(col, -.35); g.fillRect(0, 0, 256, 256); g.strokeStyle = col; g.lineWidth = 7; for (let i = -256; i < 512; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); } return c; }
export function concrete(base = '#9a978f') { srand(65); const [c, g] = cv(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .05})`; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 30 + rnd() * 90, 20 + rnd() * 50, rnd() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 512); grain(g, 512, 512, 20); return c; }
export function carpet(base = '#4a1420') { srand(66); const [c, g] = cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = shade(base, .25); g.lineWidth = 3; for (let x = 0; x < 256; x += 32) for (let y = 0; y < 256; y += 32) { g.beginPath(); g.arc(x + 16, y + 16, 9, 0, 7); g.stroke(); } grain(g, 256, 256, 18); return c; }
export function screen(kind = 0) { srand(70 + kind); const [c, g] = cv(256, 160); g.fillStyle = '#04121c'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#2bd6ff'; g.fillStyle = '#2bd6ff'; g.lineWidth = 2; if (kind % 2) { g.beginPath(); g.arc(128, 80, 60, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 80, 30, 0, 7); g.stroke(); g.beginPath(); g.moveTo(128, 80); g.lineTo(178, 50); g.stroke(); for (let i = 0; i < 6; i++) g.fillRect(70 + rnd() * 116, 30 + rnd() * 100, 4, 4); } else { g.font = '14px monospace'; for (let i = 0; i < 8; i++) g.fillText(['SQ', 'TR', 'CX', 'MH', 'EK', 'JL'][i % 6] + (100 + rnd() * 900 | 0) + '  ' + ['BOARDING', 'DELAYED', 'ON TIME', 'GATE OPEN'][rnd() * 4 | 0], 12, 22 + i * 18); } return c; }
// paper screens on a wooden frame, with a row of little paws; and woven straw mats
export function shoji(paper = '#fff8ee', frame = '#d9a27a') {
  const [c, g] = cv(512, 512); g.fillStyle = paper; g.fillRect(0, 0, 512, 512); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(255,214,228,.45)'); gr.addColorStop(.6, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,226,190,.35)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(255,160,190,.5)'; for (const [x, y, a] of [[128, 96, .2], [384, 96, -.2], [128, 224, -.15], [384, 224, .25]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 9, 17, 14, 0, 0, 7); g.fill(); for (const [q, w] of [[-20, -6], [-7, -17], [7, -17], [20, -6]]) { g.beginPath(); g.ellipse(q, w, 6.5, 8, 0, 0, 7); g.fill(); } g.restore(); }
  g.fillStyle = frame; for (const x of [0, 128 - 5 + 128, 512 - 10]) g.fillRect(x, 0, 10, 512); for (const y of [30, 158, 286]) g.fillRect(0, y, 512, 7); g.fillRect(0, 330, 512, 182); g.fillStyle = '#c98f68'; g.fillRect(0, 326, 512, 9); g.fillRect(0, 498, 512, 14); g.fillStyle = 'rgba(255,240,220,.35)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(i * 128 + 14, 350, 100, 134, 12); g.fill(); } grain(g, 512, 512, 6); return c;
}
export function tatami() {
  const [c, g] = cv(512, 512); for (const [x, y, w, h, up] of [[0, 0, 512, 256, 0], [0, 256, 512, 256, 0]]) { g.fillStyle = y ? '#d5dda0' : '#dfe5ae'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(130,140,70,.28)'; g.lineWidth = 1; for (let i = y; i < y + h; i += 4) { g.beginPath(); g.moveTo(x, i + .5); g.lineTo(x + w, i + .5); g.stroke(); } g.strokeStyle = 'rgba(130,140,70,.2)'; for (let i = 0; i < w; i += 32) { g.beginPath(); g.moveTo(i, y); g.lineTo(i, y + h); g.stroke(); } g.fillStyle = '#f59ab8'; g.fillRect(x, y, w, 14); g.fillRect(x, y + h - 14, w, 14); g.fillStyle = '#ffd3e0'; for (let i = 8; i < w; i += 32) { g.fillRect(i, y + 5, 10, 4); g.fillRect(i, y + h - 9, 10, 4); } } return c;
}
export function planks(base) { return wood(base, 8, 1, 512, 512, 27); }
export function hdbFace(col, s = 1, lit = .3, night = false) {
  srand(s); const [c, g] = cv(256, 512); g.fillStyle = '#efeae0'; g.fillRect(0, 0, 256, 512);
  const rows = 12, rh = 512 / rows;
  for (let r = 0; r < rows; r++) { g.fillStyle = col; g.fillRect(0, r * rh, 256, rh * .14); for (let k = 0; k < 4; k++) { g.fillStyle = night && rnd() < lit ? '#ffd98a' : '#4b5866'; g.fillRect(k * 64 + 10, r * rh + rh * .32, 44, rh * .44); g.fillStyle = '#d6d0c4'; g.fillRect(k * 64 + 8, r * rh + rh * .8, 48, 3); } }
  grain(g, 256, 512, 8); return c;
}

/* ---------- cute world ---------- */
// soft pastel lawn with tiny flowers
export function cuteGrass(base = '#8fd69a') {
  srand(81); const [c, g] = cv(512, 512); g.fillStyle = shade(base, -.06); g.fillRect(0, 0, 512, 512);
  // soft light and dark patches so the lawn doesn't look like one flat colour
  for (let i = 0; i < 46; i++) { g.fillStyle = shade(base, (rnd() - .45) * .24); g.globalAlpha = .55; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 30 + rnd() * 70, 20 + rnd() * 45, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
  // thousands of single blades, each a little tapered stroke leaning its own way, darker at the root
  for (let i = 0; i < 16000; i++) { const x = rnd() * 512, y = rnd() * 512, h = 4 + rnd() * 7, lean = (rnd() - .5) * 4, k = (rnd() - .55) * .4;
    g.strokeStyle = shade(base, k - .12); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + lean * .4, y - h * .5); g.stroke();
    g.strokeStyle = shade(base, k + .1); g.lineWidth = .9; g.beginPath(); g.moveTo(x + lean * .4, y - h * .5); g.lineTo(x + lean, y - h); g.stroke(); }
  // clover clumps
  for (let i = 0; i < 40; i++) { const x = rnd() * 512, y = rnd() * 512; for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + rnd(); g.fillStyle = shade(base, -.18 + rnd() * .1); g.beginPath(); g.arc(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2.4, 0, 7); g.fill(); } }
  const cols = ['#ffffff', '#ffd1e6', '#fff1a8', '#e2d4ff'];
  for (let i = 0; i < 34; i++) { const x = rnd() * 512, y = rnd() * 512, r = 1.6 + rnd() * 1.4, col = cols[i % 4]; g.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .8, 0, 7); g.fill(); } g.fillStyle = '#ffc94a'; g.beginPath(); g.arc(x, y, r * .6, 0, 7); g.fill(); }
  return c;
}
// rounded candy tiles
export function candyTiles(a = '#ffd9e6', b = '#fff4f8', grout = '#ffffff', n = 8) {
  srand(82); const [c, g] = cv(512, 512); g.fillStyle = shade(grout, -.1); g.fillRect(0, 0, 512, 512); const s = 512 / n;
  for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(90,80,80,.08)'; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  const rr = (x0, y0, w, r) => { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + w, r); g.arcTo(x0 + w, y0 + w, x0, y0 + w, r); g.arcTo(x0, y0 + w, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const col = shade((x + y) % 2 ? a : b, (rnd() - .5) * .07), p = 3, r = s * .22; const x0 = x * s + p, y0 = y * s + p, w = s - p * 2;
    g.fillStyle = 'rgba(0,0,0,.12)'; rr(x0 + 1, y0 + 2, w, r); g.fill();                     // tile edge shadow
    g.fillStyle = col; rr(x0, y0, w, r); g.fill();
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.03 + rnd() * .05})`; g.fillRect(x0 + 4 + rnd() * (w - 8), y0 + 4 + rnd() * (w - 8), 1.5, 1.5); }
    const gl = g.createLinearGradient(x0, y0, x0 + w, y0 + w); gl.addColorStop(0, 'rgba(255,255,255,.28)'); gl.addColorStop(.35, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,.06)'); g.fillStyle = gl; rr(x0, y0, w, r); g.fill(); // glaze
  }
  return c;
}

// red berry skin with golden seeds (strawberry props and the strawberry house roof)
export function berry(n = 14) {
  srand(83); const [c, g] = cv(512, 256); g.fillStyle = '#ef4656'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2000; i++) { g.fillStyle = shade('#ef4656', (rnd() - .5) * .18); g.fillRect(rnd() * 512, rnd() * 256, 2, 3); }
  for (let r = 1; r < n; r++) { const y = r * 256 / n, k = Math.max(3, Math.round(26 * Math.sin(y / 256 * Math.PI))); for (let i = 0; i < k; i++) { const x = (i + (r % 2) * .5) * 512 / k; g.fillStyle = '#ffd86b'; g.beginPath(); g.ellipse(x, y, 4, 7, 0, 0, 7); g.fill(); g.fillStyle = '#fff4c0'; g.beginPath(); g.ellipse(x - 1, y - 2, 1.5, 2.5, 0, 0, 7); g.fill(); } }
  return c;
}
// rounded sign with a white border; corners are transparent
export function cuteSign(text, bg = '#ff8fb8', fg = '#ffffff', w = 512, h = 128, size = 64) {
  const [c, g] = cv(w, h); const r = h * .45, p = 6;
  const path = (x0, y0, x1, y1, rr) => { g.beginPath(); g.moveTo(x0 + rr, y0); g.arcTo(x1, y0, x1, y1, rr); g.arcTo(x1, y1, x0, y1, rr); g.arcTo(x0, y1, x0, y0, rr); g.arcTo(x0, y0, x1, y0, rr); g.closePath(); };
  g.fillStyle = '#ffffff'; path(0, 0, w, h, r); g.fill(); g.fillStyle = bg; path(p * 2, p * 2, w - p * 2, h - p * 2, r - p * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; path(p * 3, p * 3, w - p * 3, h * .45, r * .6); g.fill();
  g.fillStyle = fg; g.font = `700 ${size}px Fredoka, Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + size * .04, w - h * .8);
  // tiny paw prints at both ends
  for (const x of [h * .42, w - h * .42]) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x, h * .56, h * .09, h * .075, 0, 0, 7); g.fill(); for (const [dx, dy] of [[-.09, -.08], [-.03, -.13], [.03, -.13], [.09, -.08]]) { g.beginPath(); g.arc(x + dx * h, h * .56 + dy * h, h * .032, 0, 7); g.fill(); } }
  return c;
}
// a pink paw print (for path decals and the token coins)
export function paw(col = '#ff8fb8') { const [c, g] = cv(128, 128); g.fillStyle = col; g.beginPath(); g.ellipse(64, 78, 30, 25, 0, 0, 7); g.fill(); for (const [x, y] of [[30, 46], [50, 30], [78, 30], [98, 46]]) { g.beginPath(); g.ellipse(x, y, 12, 14, 0, 0, 7); g.fill(); } return c; }
// pastel apartment face: rounded windows with flower boxes
export function cuteFacade(base = '#ffe0ec', trim = '#ffffff', win = '#bfe6ff', cols = 4, rows = 12, s = 1) {
  srand(s); const [c, g] = cv(256, 512); g.fillStyle = base; g.fillRect(0, 0, 256, 512); const cw = 256 / cols, rh = 512 / rows;
  // painted render: faint trowel marks and weathering
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.02 + rnd() * .03})`; g.fillRect(rnd() * 256, rnd() * 512, 3 + rnd() * 10, 1 + rnd() * 3); }
  for (let r = 0; r < rows; r++) { g.fillStyle = trim; g.fillRect(0, r * rh, 256, rh * .1); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, r * rh + rh * .1, 256, 2); for (let k = 0; k < cols; k++) {
    const x = k * cw + cw * .2, y = r * rh + rh * .26, w = cw * .6, h = rh * .5;
    g.fillStyle = 'rgba(0,0,0,.1)'; g.beginPath(); g.roundRect(x - 1, y + 1, w + 6, h + 6, 12); g.fill();          // reveal shadow
    g.fillStyle = trim; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, 12); g.fill();
    // glass with a sky reflection, or a lit room
    const lit = rnd() < .2, gr = g.createLinearGradient(x, y, x + w * .4, y + h); if (lit) { gr.addColorStop(0, '#fff6c8'); gr.addColorStop(1, '#ffe28a'); } else { gr.addColorStop(0, '#eef8ff'); gr.addColorStop(.45, win); gr.addColorStop(1, shade(win, -.25)); }
    g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(x + w * .12, y + h * .9); g.lineTo(x + w * .42, y + h * .1); g.lineTo(x + w * .55, y + h * .1); g.lineTo(x + w * .25, y + h * .9); g.fill();
    g.fillStyle = trim; g.fillRect(x + w / 2 - 1.5, y, 3, h);                                                 // mullion
    if (rnd() < .35) { g.fillStyle = '#ffb3cf'; g.fillRect(x, y, w * .3, h); g.fillRect(x + w * .7, y, w * .3, h); g.fillStyle = 'rgba(0,0,0,.08)'; for (let f = 1; f < 4; f++) { g.fillRect(x + w * .075 * f, y, 1, h); g.fillRect(x + w * .7 + w * .075 * f, y, 1, h); } }
    g.fillStyle = shade(trim, -.12); g.fillRect(x - 5, y + h + 2, w + 10, 4);                                   // sill
    g.fillStyle = 'rgba(80,70,70,.05)'; g.fillRect(x + w * .2, y + h + 6, w * .6, rh * .22);                     // rain streak below the sill
    if (rnd() < .4) { g.fillStyle = '#9ed28a'; g.fillRect(x - 2, y + h - 2, w + 4, 7); for (let f = 0; f < 4; f++) { g.fillStyle = ['#ff7fa8', '#ffd84a', '#ffffff', '#c7a6ff'][f]; g.beginPath(); g.arc(x + 4 + f * w / 4, y + h - 3, 3.2, 0, 7); g.fill(); } }
    else if (rnd() < .25) { const ax = x + w + 1, ay = y + h * .55; g.fillStyle = '#eceff2'; g.fillRect(ax - 14, ay, 14, 10); g.fillStyle = 'rgba(0,0,0,.25)'; for (let f = 0; f < 4; f++) g.fillRect(ax - 12, ay + 2 + f * 2, 10, 1); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(ax - 14, ay + 10, 14, 2); } // aircon unit
  } }
  return c;
}
// make any painted canvas pastel: lighten every pixel toward white
export function pastel(c, k = .36) { const g = c.getContext('2d'); const id = g.getImageData(0, 0, c.width, c.height), d = id.data; for (let i = 0; i < d.length; i += 4) { d[i] += (255 - d[i]) * k; d[i + 1] += (255 - d[i + 1]) * k * .94; d[i + 2] += (255 - d[i + 2]) * k; } g.putImageData(id, 0, 0); return c; }

/* ---------- posters for the newer puzzles ---------- */
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function calendarPage(month, day, days, start) {
  const [c, g] = cv(512, 600); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 512, 600);
  g.fillStyle = '#d8433c'; g.fillRect(0, 0, 512, 110); g.fillStyle = '#fff'; g.font = '800 54px Nunito'; g.textAlign = 'center'; g.fillText(MONTHS[month - 1].toUpperCase(), 256, 76);
  g.fillStyle = '#9a8a7a'; g.font = '800 24px Nunito'; 'SMTWTFS'.split('').forEach((d, i) => g.fillText(d, 46 + i * 70, 150));
  g.font = '700 34px Nunito';
  for (let d = 1; d <= days; d++) {
    const k = d - 1 + start, x = 46 + (k % 7) * 70, y = 205 + Math.floor(k / 7) * 74;
    g.fillStyle = k % 7 === 0 ? '#d8433c' : '#3a3030'; g.fillText(String(d), x, y);
    if (d === day) { g.strokeStyle = '#e0302a'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y - 12, 32, 28, -.2, 0, 7); g.stroke(); }
  }
  grain(g, 512, 600, 8); return c;
}
export const T9 = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' };
export function phonePad() {
  const [c, g] = cv(512, 680); g.fillStyle = '#2b3140'; g.fillRect(0, 0, 512, 680); g.textAlign = 'center';
  g.fillStyle = '#ffd54f'; g.font = '800 40px Nunito'; g.fillText('OLD PHONE', 256, 62);
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  keys.forEach((k, i) => {
    const x = 110 + (i % 3) * 146, y = 150 + Math.floor(i / 3) * 132;
    g.fillStyle = '#eef0f4'; g.beginPath(); g.roundRect(x - 60, y - 52, 120, 108, 22); g.fill();
    g.fillStyle = '#2b3140'; g.font = '800 52px Nunito'; g.fillText(k, x, y + 8);
    if (T9[k]) { g.font = '700 22px Nunito'; g.fillStyle = '#5a6478'; g.fillText(T9[k], x, y + 40); }
  });
  return c;
}
// rows: { terms: [shape index...], ops: ['+', '×', '−'], res: number }
export function shapeSums(rows) {
  const [c, g] = cv(512, 680); g.fillStyle = '#f3efe2'; g.fillRect(0, 0, 512, 680); g.textAlign = 'center';
  g.fillStyle = '#222'; g.font = '800 42px Nunito'; g.fillText('SHAPE SUMS', 256, 62); g.fillStyle = '#7a6a5a'; g.font = '700 25px Nunito'; g.fillText('each shape is a number, 1 to 9', 256, 98);
  rows.forEach((r, ri) => {
    const y = 170 + ri * 165, n = r.terms.length, w = n * 74 + (n - 1) * 44, x0 = 200 - w / 2;
    r.terms.forEach((k, i) => { const x = x0 + 37 + i * 118; shape(g, k, x, y, 34, SHAPE_COL[k]); if (i < n - 1) { g.fillStyle = '#222'; g.font = '800 48px Nunito'; g.fillText(r.ops[i], x + 59, y + 16); } });
    g.fillStyle = '#222'; g.font = '800 56px Nunito'; g.fillText('= ' + r.res, 420, y + 20);
  });
  grain(g, 512, 680, 10); return c;
}
export function bulbPanel(digits, labels) {
  const [c, g] = cv(512, 600); g.fillStyle = '#23262e'; g.fillRect(0, 0, 512, 600); g.textAlign = 'center';
  g.fillStyle = '#9aa3b5'; g.font = '800 30px Nunito'; g.fillText('POWER PANEL', 256, 50);
  if (labels) { g.fillStyle = '#ffd54f'; g.font = '800 34px Nunito'; [8, 4, 2, 1].forEach((v, i) => g.fillText(String(v), 110 + i * 98, 106)); }
  digits.forEach((d, r) => [8, 4, 2, 1].forEach((v, i) => {
    const x = 110 + i * 98, y = 170 + r * 112, on = d & v;
    if (on) { const gr = g.createRadialGradient(x, y, 4, x, y, 52); gr.addColorStop(0, 'rgba(255,230,120,.9)'); gr.addColorStop(1, 'rgba(255,200,60,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 52, 0, 7); g.fill(); }
    g.fillStyle = on ? '#fff3b0' : '#4a4f5c'; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill();
    g.strokeStyle = '#11131a'; g.lineWidth = 5; g.stroke();
  }));
  return c;
}
export function seqPoster(rows) {
  const [c, g] = cv(512, 680); g.fillStyle = '#eaf4ec'; g.fillRect(0, 0, 512, 680); g.textAlign = 'center';
  g.fillStyle = '#2c5a3a'; g.font = '800 40px Nunito'; g.fillText('WHAT COMES NEXT?', 256, 64);
  rows.forEach((r, i) => { const y = 170 + i * 140; g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(26, y - 56, 460, 96, 18); g.fill(); g.fillStyle = '#2b2a26'; g.font = '700 46px Nunito'; g.fillText(r.join('  ·  ') + '  ·  ?', 256, y + 6); });
  grain(g, 512, 680, 8); return c;
}
export function letterGrid(grid) {
  const [c, g] = cv(560, 600); g.fillStyle = '#fdf6e3'; g.fillRect(0, 0, 560, 600); g.textAlign = 'center';
  g.fillStyle = '#7a4a2a'; g.font = '800 34px Nunito'; g.fillText('LETTER MAP', 280, 46);
  'ABCDE'.split('').forEach((L, i) => { g.fillStyle = '#d8433c'; g.font = '800 34px Nunito'; g.fillText(L, 140 + i * 88, 100); });
  for (let r = 0; r < 5; r++) {
    g.fillStyle = '#2f6fbf'; g.font = '800 34px Nunito'; g.fillText(String(r + 1), 60, 160 + r * 88);
    for (let col = 0; col < 5; col++) { const x = 140 + col * 88, y = 160 + r * 88; g.strokeStyle = '#d9c9a8'; g.lineWidth = 3; g.strokeRect(x - 42, y - 56, 84, 84); g.fillStyle = '#2b2a26'; g.font = '700 46px Nunito'; g.fillText(grid[r][col], x, y); }
  }
  grain(g, 560, 600, 8); return c;
}
export function letterBlock(ch, col) {
  const [c, g] = cv(128, 128); g.fillStyle = '#f6e3c0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(8, 8, 112, 112);
  g.fillStyle = col; g.font = '800 82px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70); return c;
}

/* ---------- posters for the newer puzzles ---------- */
// one kitty face. o: wink, flop (one ear folded), sad, nowh (no whiskers), nose colour, bow
export function kittyFace(g, x, y, r, col = '#ffb36b', o = {}) {
  const e = '#5a3a3a'; g.save(); g.translate(x, y); g.scale(r / 50, r / 50); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = e;
  const ear = (s, flop) => { g.fillStyle = col; g.beginPath(); if (flop) { g.moveTo(s * 44, -16); g.quadraticCurveTo(s * 60, -34, s * 58, -8); g.quadraticCurveTo(s * 40, -20, s * 14, -38); } else { g.moveTo(s * 45, -14); g.lineTo(s * 42, -56); g.lineTo(s * 12, -38); } g.closePath(); g.fill(); g.stroke(); if (!flop) { g.fillStyle = '#ffd0dd'; g.beginPath(); g.moveTo(s * 37, -26); g.lineTo(s * 36, -44); g.lineTo(s * 23, -36); g.closePath(); g.fill(); } };
  ear(-1, false); ear(1, !!o.flop);
  g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 50, 42, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = e; const eye = s => { if (o.wink && s > 0) { g.beginPath(); g.arc(s * 20, 0, 8, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = 5; g.stroke(); g.lineWidth = 4; return; } g.beginPath(); g.ellipse(s * 20, -3, 7, 10, 0, 0, 7); g.fill(); g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 20 + 2.5, -7, 3, 0, 7); g.fill(); g.restore(); }; eye(-1); eye(1);
  g.fillStyle = 'rgba(255,110,150,.5)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 33, 13, 8, 5, 0, 0, 7); g.fill(); }
  g.fillStyle = '#ff7fa8'; g.beginPath(); g.moveTo(-5, 9); g.lineTo(5, 9); g.lineTo(0, 15); g.closePath(); g.fill();
  g.lineWidth = 3; g.beginPath(); if (o.sad) g.arc(0, 28, 8, Math.PI * 1.15, Math.PI * 1.85); else { g.arc(-6, 17, 6, .1, Math.PI - .2); g.moveTo(12, 17.6); g.arc(6, 17, 6, .1, Math.PI - .2); } g.stroke();
  if (!o.nowh) { g.lineWidth = 2.5; for (const s of [-1, 1]) for (const k of [0, 1]) { g.beginPath(); g.moveTo(s * 42, 8 + k * 8); g.lineTo(s * 60, 4 + k * 12); g.stroke(); } }
  if (o.bow) { g.fillStyle = '#ff5c9a'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-26, -40); g.lineTo(-26 + s * 16, -50); g.lineTo(-26 + s * 16, -30); g.closePath(); g.fill(); g.stroke(); } g.beginPath(); g.arc(-26, -40, 5, 0, 7); g.fill(); g.stroke(); }
  g.restore();
}
const poster0 = (w, h, bg, title, tc = '#7a2f58') => { const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = tc; g.font = '800 42px Nunito'; g.fillText(title, w / 2, 62); return [c, g]; };
const fishIcon = (g, x, y, r, col = '#ffc94a') => { g.save(); g.translate(x, y); g.scale(r / 24, r / 24); g.fillStyle = col; g.strokeStyle = '#a8701a'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(10, 0); g.lineTo(26, -13); g.lineTo(26, 13); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.ellipse(-4, 0, 19, 13, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(-13, -3, 2.6, 0, 7); g.fill(); g.restore(); };
export const LINE_COL = { RED: '#e0483f', GREEN: '#33a05a', PURPLE: '#8f56c9', BLUE: '#3a78d0' };
// the train map: every line runs from a kitty to a fish, with a number at each stop
export function trainMap(lines) {
  const h = 150 + lines.length * 128, [c, g] = poster0(860, h, '#fdf8ff', 'KITTY TRAIN MAP', '#5a3a7a');
  lines.forEach((l, i) => { const y = 168 + i * 128, x0 = 96, x1 = 764, n = l.stops.length, col = LINE_COL[l.name];
    g.fillStyle = col; g.textAlign = 'left'; g.font = '800 26px Nunito'; g.fillText(l.name + ' LINE', 150, y - 40);
    g.strokeStyle = col; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    g.fillStyle = '#fdf8ff'; g.beginPath(); g.arc(x0, y, 46, 0, 7); g.fill(); g.beginPath(); g.arc(x1, y, 42, 0, 7); g.fill(); kittyFace(g, x0 - 2, y + 4, 36); fishIcon(g, x1, y, 34);
    g.textAlign = 'center'; l.stops.forEach((d, k) => { const x = x0 + (x1 - x0) * (k + 1) / (n + 1); g.fillStyle = '#fff'; g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.arc(x, y, 33, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2b2a26'; g.font = '800 40px Nunito'; g.fillText(d, x, y + 14); }); });
  grain(g, 860, h, 6); return c;
}
const CAT_COL = ['#ffb36b', '#cfd3dc', '#f3d9b5', '#b9a7e0', '#9ad0c0'];
export function racePoster(cats, clues) {
  const h = 330 + clues.length * 58, [c, g] = poster0(760, h, '#fff3e2', 'THE BIG KITTY RACE', '#a3481f'), n = cats.length;
  cats.forEach((k, i) => { const x = 760 * (i + .5) / n; kittyFace(g, x, 148, 46, CAT_COL[i]); g.textAlign = 'center'; g.fillStyle = '#5a3a3a'; g.font = '800 28px Nunito'; g.fillText(k.name, x, 222); g.fillStyle = '#fff'; g.strokeStyle = '#e0712a'; g.lineWidth = 5; g.beginPath(); g.roundRect(x - 32, 232, 64, 50, 12); g.fill(); g.stroke(); g.fillStyle = '#e0712a'; g.font = '800 38px Nunito'; g.fillText(k.bib, x, 271); });
  g.fillStyle = '#5a3a3a'; g.font = '700 32px Nunito'; clues.forEach((t, i) => g.fillText(t, 380, 340 + i * 58)); grain(g, 760, h, 6); return c;
}
export function pawMap(grid, start) {
  const n = grid.length, s = 92, w = 80 + n * s, h = 110 + n * s, [c, g] = poster0(w, h, '#eaf8f0', 'PAW MAP', '#2c6a4a');
  g.font = '800 48px Nunito'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const x = 40 + k * s, y = 88 + r * s, st = r === start[0] && k === start[1]; g.fillStyle = st ? '#ffd3e4' : (r + k) % 2 ? '#fff' : '#f4fbf6'; g.strokeStyle = '#9fd3b6'; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 4, y + 4, s - 8, s - 8, 14); g.fill(); g.stroke();
    if (st) { g.fillStyle = '#ff5c9a'; g.beginPath(); g.ellipse(x + s / 2, y + s / 2 + 12, 18, 14, 0, 0, 7); g.fill(); for (const [dx, dy] of [[-21, -4], [-8, -17], [8, -17], [21, -4]]) { g.beginPath(); g.ellipse(x + s / 2 + dx, y + s / 2 + dy, 6.5, 8, 0, 0, 7); g.fill(); } }
    else { g.fillStyle = '#2b2a26'; g.fillText(grid[r][k], x + s / 2, y + s / 2 + 17); } }
  grain(g, w, h, 6); return c;
}
export function hawkerMenu(items) {
  const h = 130 + items.length * 84, [c, g] = poster0(560, h, '#fff6dc', 'KOPI KITTY STALL', '#b0402f');
  g.strokeStyle = '#e0483f'; g.lineWidth = 6; g.beginPath(); g.roundRect(12, 12, 536, h - 24, 20); g.stroke();
  items.forEach((it, i) => { const y = 142 + i * 84; g.fillStyle = i % 2 ? '#fffdf4' : '#ffeec2'; g.beginPath(); g.roundRect(34, y - 46, 492, 68, 14); g.fill(); g.fillStyle = '#4a2c1a'; g.textAlign = 'left'; g.font = '800 34px Nunito'; g.fillText(it.n, 54, y); g.textAlign = 'right'; g.fillStyle = '#b0402f'; g.fillText('$' + (it.c / 100).toFixed(2), 508, y); });
  grain(g, 560, h, 6); return c;
}
// rows of the same kitty, one in each row is a little different
export function oddPoster(rows) {
  const n = rows[0].n, w = 90 + n * 118, h = 110 + rows.length * 118, [c, g] = poster0(w, h, '#fff0f6', 'SPOT THE ODD ONE');
  rows.forEach((r, i) => { const y = 156 + i * 118; g.fillStyle = i % 2 ? '#ffe3ee' : '#ffffff'; g.beginPath(); g.roundRect(20, y - 58, w - 40, 112, 18); g.fill(); for (let k = 0; k < n; k++) kittyFace(g, 104 + k * 118, y + 7, 43, r.col, k === r.at ? { ...r.base, ...r.odd } : r.base); });
  grain(g, w, h, 6); return c;
}
export function dieFace(v, col, dark) {
  const [c, g] = cv(128, 128); g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 8; g.strokeRect(3, 3, 122, 122);
  g.fillStyle = dark ? '#5a3a1a' : '#fff'; const L = 34, m = 64, H2 = 94; ({ 1: [[m, m]], 2: [[L, L], [H2, H2]], 3: [[L, L], [m, m], [H2, H2]], 4: [[L, L], [H2, L], [L, H2], [H2, H2]], 5: [[L, L], [H2, L], [m, m], [L, H2], [H2, H2]], 6: [[L, L], [L, m], [L, H2], [H2, L], [H2, m], [H2, H2]] })[v].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); }); return c;
}
export function pawLamp(on) {
  const [c, g] = cv(160, 160); g.fillStyle = on ? '#ffe27a' : '#6f6a86'; g.fillRect(0, 0, 160, 160); if (on) { const q = g.createRadialGradient(80, 80, 8, 80, 80, 92); q.addColorStop(0, '#fffbe0'); q.addColorStop(1, '#ffd24a'); g.fillStyle = q; g.fillRect(0, 0, 160, 160); }
  g.fillStyle = on ? '#ff6fa5' : '#4f4a64'; g.beginPath(); g.ellipse(80, 100, 32, 25, 0, 0, 7); g.fill(); for (const [x, y] of [[42, 70], [64, 46], [96, 46], [118, 70]]) { g.beginPath(); g.ellipse(x, y, 11, 14, 0, 0, 7); g.fill(); } return c;
}
export function sudokuPoster(grid, marks) {
  const s = 118, [c, g] = poster0(552, 620, '#eef4ff', 'KITTY SUDOKU', '#2f4f9f'), MC = ['#ffc2d9', '#ffe08a', '#b9ecc6', '#c6d9ff'];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = 40 + k * s, y = 96 + r * s, m = marks.indexOf(r * 4 + k); g.fillStyle = m >= 0 ? MC[m] : '#fff'; g.fillRect(x, y, s, s); g.strokeStyle = '#b5c6ea'; g.lineWidth = 3; g.strokeRect(x, y, s, s); if (m >= 0) { g.fillStyle = '#7a2f58'; g.font = '800 34px Nunito'; g.fillText('ABCD'[m], x + 24, y + 38); } if (grid[r * 4 + k]) { g.fillStyle = '#2b2a26'; g.font = '800 66px Nunito'; g.fillText(grid[r * 4 + k], x + s / 2, y + s / 2 + 23); } }
  g.strokeStyle = '#2f4f9f'; g.lineWidth = 7; for (const k of [0, 2, 4]) { g.beginPath(); g.moveTo(40 + k * s, 96); g.lineTo(40 + k * s, 96 + 4 * s); g.moveTo(40, 96 + k * s); g.lineTo(40 + 4 * s, 96 + k * s); g.stroke(); }
  grain(g, 552, 620, 5); return c;
}
export function pairCard(k) {
  const [c, g] = cv(160, 160); g.fillStyle = k < 0 ? '#ff9cc4' : '#fffaf0'; g.fillRect(0, 0, 160, 160); g.strokeStyle = k < 0 ? '#fff' : '#ffb3d1'; g.lineWidth = 8; g.beginPath(); g.roundRect(9, 9, 142, 142, 20); g.stroke(); g.textAlign = 'center';
  if (k < 0) { g.fillStyle = '#fff'; g.font = '800 92px Nunito'; g.fillText('?', 80, 112); }
  else if (k === 0) kittyFace(g, 80, 86, 44); else if (k === 1) fishIcon(g, 78, 80, 48, '#6fb8ff');
  else if (k === 2) { g.fillStyle = '#ff5c7f'; g.beginPath(); g.moveTo(80, 122); g.bezierCurveTo(16, 80, 40, 28, 80, 58); g.bezierCurveTo(120, 28, 144, 80, 80, 122); g.fill(); }
  else if (k === 3) shape(g, 0, 80, 82, 48, '#f5b81f');
  else if (k === 4) { g.fillStyle = '#b58af0'; for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 - Math.PI / 2; g.beginPath(); g.arc(80 + Math.cos(a) * 28, 80 + Math.sin(a) * 28, 20, 0, 7); g.fill(); } g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(80, 80, 16, 0, 7); g.fill(); }
  else { g.fillStyle = '#5cc08a'; g.beginPath(); g.moveTo(80, 28); g.lineTo(122, 84); g.lineTo(38, 84); g.closePath(); g.fill(); g.beginPath(); g.moveTo(80, 58); g.lineTo(130, 116); g.lineTo(30, 116); g.closePath(); g.fill(); g.fillStyle = '#a8703a'; g.fillRect(71, 116, 18, 18); }
  return c;
}
