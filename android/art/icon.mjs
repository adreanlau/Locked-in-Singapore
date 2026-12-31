// draws every icon and the start picture of the Android app: node android/art/icon.mjs   (needs playwright)
import { createRequire } from 'module'; import { mkdirSync, writeFileSync } from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = new URL('./', import.meta.url).pathname, RES = HERE + '../app/src/main/res/', INK = '#6d3b52';
// three kitten friends in front of the Poppiloo Ferris wheel and the roller coaster: an orange tabby with a keyhole tag, a calico
// with a red scarf and a grey tabby. Each head is drawn on a 512 x 512 sheet, `c` holds its colours
const HEAD = 'M256 158 C372 158 440 228 440 326 C440 418 366 462 256 462 C146 462 72 418 72 326 C72 228 146 158 256 158Z';
const cat = (id, c) => `
<defs>
 <linearGradient id="gold${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".5" stop-color="#ffcb4d"/><stop offset="1" stop-color="#f2a62b"/></linearGradient>
 <radialGradient id="fur${id}" cx=".42" cy=".28" r=".85"><stop offset="0" stop-color="${c.fur[0]}"/><stop offset=".6" stop-color="${c.fur[1]}"/><stop offset="1" stop-color="${c.fur[2]}"/></radialGradient>
 <linearGradient id="eye${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#43202f"/><stop offset=".45" stop-color="${c.eye[0]}"/><stop offset="1" stop-color="${c.eye[1]}"/></linearGradient>
 <clipPath id="head${id}"><path d="${HEAD}"/></clipPath>
</defs>
<g stroke="${INK}" stroke-width="${c.w}" stroke-linejoin="round">
 <path d="M86 262 C76 204 84 152 104 140 C126 130 170 152 202 180Z" fill="${c.earL || `url(#fur${id})`}"/><path d="M426 262 C436 204 428 152 408 140 C386 130 342 152 310 180Z" fill="${c.earR || `url(#fur${id})`}"/></g>
<path d="M104 220 C99 188 104 170 113 166 C125 163 146 176 164 190Z" fill="#ffa3c2"/><path d="M408 220 C413 188 408 170 399 166 C387 163 366 176 348 190Z" fill="#ffa3c2"/>
<path d="${HEAD}" fill="url(#fur${id})" stroke="${INK}" stroke-width="${c.w}"/>
${c.tuft ? `<path d="M226 164 C224 142 234 128 248 122 C246 134 250 140 256 144 C262 132 274 126 288 128 C278 138 282 152 286 164Z" fill="${c.tuft}" stroke="${INK}" stroke-width="${c.w * .85}" stroke-linejoin="round"/><path d="M232 156 H281 L284 172 H229Z" fill="${c.tuft}"/><ellipse cx="256" cy="176" rx="46" ry="12" fill="${c.tuft}"/>` : ''}
<g clip-path="url(#head${id})">${c.patch || ''}
 <ellipse cx="146" cy="222" rx="42" ry="16" fill="#fff" opacity=".38" transform="rotate(-38 146 222)"/><ellipse cx="256" cy="430" rx="92" ry="54" fill="#fffaf2"/>
 ${c.stripe ? `<g fill="none" stroke="${c.stripe}" stroke-width="15" stroke-linecap="round"><path d="M256 190 V222"/><path d="M222 186 C221 198 223 206 227 213"/><path d="M290 186 C291 198 289 206 285 213"/>
  <path d="M64 322 C78 319 86 321 95 326"/><path d="M66 358 C78 353 88 353 98 356"/><path d="M448 322 C434 319 426 321 417 326"/><path d="M446 358 C434 353 424 353 414 356"/></g>` : ''}
</g>
<path d="${HEAD}" fill="none" stroke="${INK}" stroke-width="${c.w}"${c.tuft ? ' stroke-dasharray="0 34 1000" pathLength="1034"' : ''} opacity="${c.tuft ? 0 : 1}"/>
<g><ellipse cx="174" cy="336" rx="47" ry="54" fill="url(#eye${id})"/><ellipse cx="338" cy="336" rx="47" ry="54" fill="url(#eye${id})"/>
 <circle cx="191" cy="313" r="19" fill="#fff"/><circle cx="355" cy="313" r="19" fill="#fff"/><circle cx="156" cy="358" r="9.500" fill="#fff" opacity=".95"/><circle cx="320" cy="358" r="9.500" fill="#fff" opacity=".95"/></g>
<ellipse cx="124" cy="406" rx="27" ry="16" fill="#ff8fb0" opacity=".85"/><ellipse cx="388" cy="406" rx="27" ry="16" fill="#ff8fb0" opacity=".85"/>
<path d="M256 396 C248 390 245 386 245 381 C245 375 253 374 256 379 C259 374 267 375 267 381 C267 386 264 390 256 396Z" fill="#f0628f"/>
<path d="M256 398 C254 411 236 414 229 403 M256 398 C258 411 276 414 283 403" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
${c.tag ? `<circle cx="256" cy="460" r="33" fill="url(#gold${id})" stroke="${INK}" stroke-width="12"/><path d="M256 444 a10 10 0 0 1 5.500 18 l4 15 h-19 l4 -15 a10 10 0 0 1 5.500 -18z" fill="${INK}"/>` : ''}`;
const TABBY = { w: 17, fur: ['#ffd9a8', '#ffbb74', '#f99a55'], stripe: '#e58a4c', tuft: '#ffd0a0', eye: ['#6d3b52', '#c87a4a'], tag: 1 };
const CALICO = { w: 19, fur: ['#fffefb', '#fff6ea', '#f8e2d0'], earL: '#ffb469', earR: '#6b5560', eye: ['#2d5f8f', '#6fb7e8'], patch: '<path d="M40 100 H226 C236 190 214 262 150 268 C96 272 60 262 40 250Z" fill="#ffb469"/><path d="M330 100 H480 V330 C440 330 402 300 372 262 C340 224 322 170 330 100Z" fill="#6b5560"/>' };
const GREY = { w: 19, fur: ['#dfe3f1', '#bcc3da', '#99a2c2'], stripe: '#7d87ab', eye: ['#2f6b57', '#7fd0a0'] };
const at = (id, c, s, x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-256 -310)">${cat(id, c)}</g>`;
export const kitty = at('b', CALICO, .52, 112, 258, -9) + at('c', GREY, .52, 400, 258, 9) + at('a', TABBY, .64, 256, 366, 0);
// the wheel and the coaster: soft and simple, a lighter outline than the kitten so they stay behind
const LINE = '#b4688f', CAB = ['#ff8fb8', '#ffd76a', '#8fd8f0', '#c3a6f5', '#9fe3c0', '#ffb27a', '#ff8fb8', '#8fd8f0'];
const wheel = (x, y, r) => `<g transform="translate(${x} ${y})"><path d="M0 0 L${-r * .4} ${r * 1.35} M0 0 L${r * .5} ${r * 1.5}" stroke="${LINE}" stroke-width="13" stroke-linecap="round"/><circle r="${r}" fill="#fff" fill-opacity=".45" stroke="${LINE}" stroke-width="17"/><circle r="${r}" fill="none" stroke="#ffe3ee" stroke-width="6"/><g stroke="${LINE}" stroke-width="6">${[0, 1, 2, 3].map(i => { const a = i * Math.PI / 4 + .39; return `<path d="M${-Math.cos(a) * r} ${-Math.sin(a) * r} L${Math.cos(a) * r} ${Math.sin(a) * r}"/>`; }).join('')}</g>${CAB.map((c, i) => { const a = i * Math.PI / 4 + .39; return `<circle cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r}" r="19" fill="${c}" stroke="${LINE}" stroke-width="7"/>`; }).join('')}<circle r="21" fill="#ffd76a" stroke="${LINE}" stroke-width="8"/></g>`;
const TRK = 'M256 470 C300 380 300 96 372 92 C440 90 430 250 560 206 L720 180';
const coaster = `<g fill="none" stroke-linecap="round"><g stroke="${LINE}" stroke-width="9">${[[330, 128], [372, 96], [414, 120]].map(([x, y]) => `<path d="M${x} ${y} V270"/>`).join('')}</g><path d="${TRK}" stroke="${LINE}" stroke-width="33"/><path d="${TRK}" stroke="#7fd3ee" stroke-width="18"/><path d="${TRK}" stroke="#fff" stroke-width="5" stroke-dasharray="1 20"/></g>
<g stroke="${LINE}" stroke-width="7" stroke-linejoin="round"><g transform="translate(330 98) rotate(-48)"><rect x="-23" y="-25" width="46" height="31" rx="12" fill="#ffd76a"/></g><g transform="translate(371 68)"><rect x="-26" y="-23" width="52" height="33" rx="13" fill="#ff7fae"/></g><g transform="translate(414 95) rotate(52)"><rect x="-23" y="-25" width="46" height="31" rx="12" fill="#c3a6f5"/></g></g>`;
const sky = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdeaff"/><stop offset=".5" stop-color="#ffe3ef"/><stop offset="1" stop-color="#ffaecb"/></linearGradient></defs><rect width="512" height="512" fill="url(#bg)"/>`;
const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity=".9"><circle r="22"/><circle cx="26" cy="-10" r="27"/><circle cx="54" cy="2" r="20"/><rect x="-14" y="2" width="82" height="20" rx="10"/></g>`;
const star = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -20 q3 17 18 20 q-15 3 -18 20 q-3 -17 -18 -20 q15 -3 18 -20z" fill="#fff"/>`;
const park = (k = 1, dx = 0, dy = 0) => `<g transform="translate(${256 - 256 * k + dx} ${256 - 256 * k + dy}) scale(${k})">${cloud(226, 58, .62)}${wheel(140, 122, 88)}${coaster}${star(262, 128, .8)}${star(478, 60, .9)}</g>`;
const bg = sky + park(.9, 0, -34), bgA = sky + park(.52, 0, -34); // bgA: Android cuts the outer third of this layer away
const art = (s, dy = 0) => `<g transform="translate(${256 - 256 * s} ${256 - 256 * s + dy}) scale(${s})">${kitty}</g>`, svg = (w, body, vb = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${vb} ${vb}">${body}</svg>`;
// one-colour shape for Android's themed icons
const mono = `<g transform="translate(108 118) scale(.578)" fill="#fff"><path fill-rule="evenodd" d="M104 134 C130 124 176 150 206 172 L226 164 C224 142 234 128 248 122 C246 134 250 140 256 144 C262 132 274 126 288 128 C278 138 282 152 286 164 L306 172 C336 150 382 124 408 134 C432 146 438 206 428 262 C444 300 446 330 438 356 C424 426 352 466 256 466 C160 466 88 426 74 356 C66 330 68 300 84 262 C74 206 80 146 104 134Z M174 282 a47 54 0 1 0 .1 0Z M338 282 a47 54 0 1 0 .1 0Z M256 402 C244 394 241 388 241 382 C241 373 252 372 256 379 C260 372 271 373 271 382 C271 388 268 394 256 402Z"/></g>`;
if (process.argv[1].endsWith('icon.mjs')) {
 const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 1 });
 const shot = async (file, w, body, clear) => { await p.setViewportSize({ width: w, height: w }); await p.setContent(`<style>*{margin:0}svg{display:block}</style>${svg(w, body)}`); mkdirSync(file.replace(/\/[^/]*$/, ''), { recursive: true }); await p.screenshot({ path: file, omitBackground: !!clear }); };
 await shot(HERE + '../store/icon-512.png', 512, bg + art(1, 16));
 const D = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
 for (const [d, k] of Object.entries(D)) {
  await shot(RES + `mipmap-${d}/ic_fg.png`, 108 * k, art(.58, 20), 1); await shot(RES + `mipmap-${d}/ic_mono.png`, 108 * k, mono, 1); await shot(RES + `mipmap-${d}/ic_bg.png`, 108 * k, bgA);
  await shot(RES + `mipmap-${d}/ic_launcher.png`, 48 * k, `<clipPath id="r"><rect x="20" y="20" width="472" height="472" rx="110"/></clipPath><g clip-path="url(#r)">${bg}${art(.96, 14)}</g>`, 1);
  await shot(RES + `drawable-${d}/splash.png`, 200 * k, art(.98, -40), 1);
 }
 // the website: Home Screen icons, and one tabby face for the tiny pictures in browser tabs (three would be too small to see)
 const ROOT = HERE + '../../', face = `<g transform="translate(-22 -50) scale(1.085)">${cat('w', { ...TABBY, w: 22, tag: 0 })}</g>`;
 for (const n of [180, 192, 512]) await shot(ROOT + `icon-${n}.png`, n, bg + art(1, 16)); await shot(ROOT + 'icon-maskable-512.png', 512, bg + art(.8, 8));
 for (const n of [16, 32, 48]) await shot(ROOT + (n === 32 ? 'favicon-32.png' : `build-fav-${n}.png`), n, face, 1);
 const x = `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_bg"/>\n    <foreground android:drawable="@mipmap/ic_fg"/>\n    <monochrome android:drawable="@mipmap/ic_mono"/>\n</adaptive-icon>\n`;
 mkdirSync(RES + 'mipmap-anydpi-v26', { recursive: true }); writeFileSync(RES + 'mipmap-anydpi-v26/ic_launcher.xml', x); await b.close();
}
