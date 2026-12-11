// After a build: stamp index.html with a hash of its own contents (data-build on <html>) and write version.json
// with both the game hash (v) and the page hash (p). A phone holding an old copy of the page sees that p no longer
// matches and reloads once, so page-only updates (like the intro) show up straight away too.
const c = require('crypto'), f = require('fs');
const h = b => c.createHash('sha1').update(b).digest('hex').slice(0, 10);
let page = f.readFileSync('index.html', 'utf8').replace(/<html lang="en" data-build="[0-9a-f]*">/, '<html lang="en">');
const p = h(page);
page = page.replace('<html lang="en">', `<html lang="en" data-build="${p}">`);
f.writeFileSync('index.html', page);
f.writeFileSync('version.json', JSON.stringify({ v: h(f.readFileSync('game.js')), p }) + '\n');
