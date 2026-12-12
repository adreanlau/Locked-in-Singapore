// After a build: fill in the version shown in the game, stamp index.html with a hash of its own contents
// (data-build on <html>) and write version.json with the game hash (v), the page hash (p) and the version (ver).
// A phone holding an old copy of the page sees that p no longer matches and reloads once, so page-only updates
// (like the intro) show up straight away too. Bump "version" in package.json for each release.
const c = require('crypto'), f = require('fs');
const h = b => c.createHash('sha1').update(b).digest('hex').slice(0, 10);
const ver = require('../package.json').version, game = h(f.readFileSync('game.js'));
const blank = t => t.replace(/<html lang="en" data-build="[0-9a-f]*">/, '<html lang="en">').replace(/(<span class="ver" data-ver="(?:short|long)">)[^<]*(<\/span>)/g, '$1$2');
let page = blank(f.readFileSync('index.html', 'utf8'));
const p = h(page + game), build = p.slice(0, 7);
page = page.replace('<html lang="en">', `<html lang="en" data-build="${p}">`)
  .replace(/(<span class="ver" data-ver="short">)(<\/span>)/g, `$1v${ver}$2`)
  .replace(/(<span class="ver" data-ver="long">)(<\/span>)/g, `$1Version ${ver} · build ${build}$2`);
f.writeFileSync('index.html', page);
f.writeFileSync('version.json', JSON.stringify({ v: game, p, ver }) + '\n');
