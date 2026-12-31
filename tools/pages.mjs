// The website pages around the game (how to play, places, news ...). Run: node tools/pages.mjs
// Writes <page>.html, sitemap.xml and robots.txt in the project root. The words live in tools/pages/*.html.
import { readFileSync, writeFileSync } from 'fs';
const ROOT = new URL('../', import.meta.url), SITE = 'https://lockedinsg.com/', UPDATED = '2026-12-31';
const read = f => readFileSync(new URL(f, ROOT), 'utf8');
const PAGES = [
  ['how-to-play', 'How to play', 'How to Play', 'Controls for phone and computer, how a mission works, difficulty levels, hints, stars and golden fish in Locked In: Singapore.'],
  ['places', 'Places', 'Six Places to Explore', 'A guide to the six maps: Gardens by the Bay, Punggol, Ang Mo Kio Hub, East Coast Park, Changi Airport and the kitty island Poppiloo, with what to do in each.'],
  ['escape-rooms', 'Escape rooms', 'Escape Rooms and Puzzles', 'All twelve escape room missions, from Easy to Extreme, the kinds of puzzles inside and friendly solving tips. No answers given away.'],
  ['rides', 'Rides and races', 'Roller Coaster, Races and Games', 'The Whisker Whoosh roller coaster, Kitty Kart, Kitty Ski, Shoot the Fish and all the small things to do between escape rooms.'],
  ['faq', 'Questions', 'Questions and Answers', 'Is it free? Can I play with friends? Does it work on iPhone? Answers to common questions about Locked In: Singapore.'],
  ['news', "What's new", "What's New", 'The latest updates to Locked In: Singapore: new puzzles, the kitty roller coaster, race tracks, outfits and fixes.'],
  ['about', 'About', 'About and Contact', 'Who makes Locked In: Singapore, how the game is made, and how to reach us for help or feedback.']
];
// pages that exist but stay out of the menu
const QUIET = [['delete-account', 'Delete your account', 'Delete Your Account', 'How to delete your Locked In: Singapore account and what happens to your data.']];
// width and height out of a webp file, so the page never jumps while pictures load
const size = f => { const b = readFileSync(new URL(f, ROOT)), k = b.toString('latin1', 12, 16); if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, (v >> 14 & 0x3fff) + 1]; };
const css = read('tools/pages.css').trim(), year = UPDATED.slice(0, 4);
// opened from the Android app: links keep saying so, so "Play" goes back to the app's version of the game
const APP = `if(new URLSearchParams(location.search).get('app')==='play')document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&a.origin===location.origin&&a.pathname!==location.pathname){const u=new URL(a.href);u.searchParams.set('app','play');a.href=u}},true)`;
for (const [slug, menu, title, desc] of [...PAGES, ...QUIET]) {
  let n = 0; // {{pic name | alt | caption}}
  let body = read(`tools/pages/${slug}.html`).trim().replace(/\{\{pic ([\w-]+) \| ([^|}]+?) \| ([^}]+?)\}\}/g, (_, f, alt, cap) => { const [w, h] = size(`pics/${f}.webp`); return `<figure><img src="pics/${f}.webp" width="${w}" height="${h}" alt="${alt.trim()}"${n++ ? ' loading="lazy"' : ''} decoding="async"><figcaption>${cap.trim()}</figcaption></figure>`; });
  // on phones a table row becomes a small card, so every cell carries the name of its column
  body = body.replace(/<table>[\s\S]*?<\/table>/g, t => { const th = [...t.matchAll(/<th>(.*?)<\/th>/g)].map(m => m[1]); return t.replace(/<tr>(<td>[\s\S]*?)<\/tr>/g, (r, c) => { let k = 0; return '<tr>' + c.replace(/<td>/g, () => `<td data-l="${th[k++]}">`).replace(/(<td[^>]*>)([\s\S]+?)<\/td>/g, (z, o, v) => v.startsWith('<\/td') ? z : o + '<span>' + v + '</span></td>') + '</tr>'; }); });
  if (body.includes('{{')) throw new Error('left over {{ in ' + slug);
  const i = PAGES.findIndex(p => p[0] === slug), nx = PAGES[(i + 1) % PAGES.length], full = `${title} · Locked In: Singapore`;
  // the questions page also tells search engines which part is a question and which is its answer
  const qa = slug === 'faq' ? `\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [...body.matchAll(/<h3>(.*?)<\/h3>\s*([\s\S]*?)(?=<h3>|<\/section>)/g)].map(m => ({ '@type': 'Question', name: m[1], acceptedAnswer: { '@type': 'Answer', text: m[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim() } })) })}</script>` : '';
  writeFileSync(new URL(`${slug}.html`, ROOT), `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${full}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${SITE}${slug}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Locked In: Singapore"><meta property="og:title" content="${full}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${SITE}${slug}"><meta property="og:image" content="${SITE}og-image.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="google-adsense-account" content="ca-pub-6237876426867794">
<meta name="theme-color" content="#ffd6e6"><link rel="icon" href="favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png"><link rel="apple-touch-icon" href="icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito:wght@400;600;800&display=swap" rel="stylesheet">
<style>
${css}
</style>${qa}</head>
<body>
<header><div class="bar"><a class="home" href="./"><img src="icon-180.png" width="40" height="40" alt="">Locked In: Singapore</a><a class="play" href="./">Play</a></div>
<nav class="menu" aria-label="Pages">${PAGES.map(p => `<a href="${p[0]}"${p[0] === slug ? ' aria-current="page"' : ''}>${p[1]}</a>`).join('')}</nav></header>
<main>
${body}
<div class="next"><a class="play" href="./">Play the game</a><a href="${nx[0]}">Next: ${nx[1]}</a></div>
</main>
<footer><p>${PAGES.map(p => `<a href="${p[0]}">${p[1]}</a>`).join(' · ')} · <a href="legal">Terms &amp; Privacy</a></p><p>© ${year} ZYNTEX, a TOPAZIQ brand. Made in Singapore. Real places appear as settings only. The game is not made or endorsed by any of them.</p></footer>
<script>${APP}
{const a=document.querySelector('.menu [aria-current]'),m=a&&a.parentNode;if(a)m.scrollLeft=a.offsetLeft-m.offsetLeft-(m.clientWidth-a.offsetWidth)/2}</script>
</body></html>
`);
}
writeFileSync(new URL('sitemap.xml', ROOT), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...PAGES.map(p => p[0]), 'legal'].map(s => `  <url><loc>${SITE}${s}</loc><lastmod>${UPDATED}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', ROOT), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log('pages', PAGES.length);
