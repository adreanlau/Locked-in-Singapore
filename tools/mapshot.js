// Draws the base pictures of the big map: each zone from above and slightly from the south, in the game's own world.
// The ground keeps an exact flat scale (PPM pixels per metre), and heights lean up the picture by TILT per metre, so
// buildings and trees show their fronts like on a theme-park map. main.js draws pins and labels on top.
//   node tools/mapshot.js outDir zone[,zone]        (needs a local server on 8791)
const { chromium } = require('playwright'); const fs = require('fs'); const w = ms => new Promise(r => setTimeout(r, ms));
const PAD = 60, CELL = 32; // PAD must match src/mapdraw.js
(async () => {
  const [out, zones] = process.argv.slice(2), b = await chromium.launch({ args: ['--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 200, height: 150 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => { window.__noCull = true; });
  await p.goto('http://127.0.0.1:8791/index.html?tod=day&wx=clear', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__lockedIn && window.__lockedIn.play, null, { timeout: 60000, polling: 500 });
  await p.evaluate(() => { document.getElementById('guestB').click(); const S = __lockedIn.S(); S.kitty = 1; S.help.world = true; S.q = 'high'; document.querySelector('#qSeg [data-q=high]').click(); __lockedIn.play(); }); await w(1200);
  for (const z of zones.split(',')) {
    await p.evaluate(z => __lockedIn.enterZone(z), z); await w(3500);
    // (the first picture after the size changes can come out black, so that one is taken twice)
    for (const [kind, PPM, TILT] of [['map', 8, .36], ['map', 8, .36], ['top', 5, 0]]) {
    const url = await p.evaluate(({ PPM, PAD, TILT, CELL }) => {
      const L = __lockedIn, r = L.renderer, Z = L.Z, scene = Z.group.parent, cam = L.camera.clone(), B = Z.bounds, x0 = B[0] - PAD, x1 = B[1] + PAD, z0 = B[2] - PAD, z1 = B[3] + PAD, SS = 2;
      const hide = o => { if (o) { o.visible = false; } }, W = Z.wx;
      for (const o of [L.WP.av.g, W.ov, W.bow, W.rain, W.snow, Z.stars, Z.sky, Z.sunSpr, W.pools]) hide(o);
      for (const m of Z.missions) hide(m.tok); for (const n of Z.npcs) hide(n.av.g); if (Z.track) for (const k of Z.track.karts.values()) for (const o of [k.g, k.sh, k.tg]) hide(o); for (const c of Z.cars || []) hide(c.g); for (const l of Z.lampFx || []) hide(l.glow);
      scene.traverse(o => { if (o.userData.cloud || o.isPoints || o.isSprite) o.visible = false; if (o.isMesh && o.material && o.material.side === 1) o.visible = false; });
      scene.fog = null; const bg = scene.background; scene.background = null;
      const cv = document.createElement('canvas'); cv.width = Math.round((x1 - x0) * PPM); cv.height = Math.round((z1 - z0) * PPM); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
      r.setPixelRatio(1); r.setSize(CELL * PPM * SS, CELL * PPM * SS, false); if (!r.__e) r.__e = r.toneMappingExposure; r.toneMappingExposure = r.__e * 1.12;
      // looking straight down with +x right and +z down the picture; heights sheared up the picture
      const V = L.V3, m4 = cam.matrixWorld.clone(), h = CELL / 2, D = 400;
      cam.matrixAutoUpdate = false; cam.updateProjectionMatrix = () => { };
      for (let cz = z0; cz < z1; cz += CELL) for (let cx = x0; cx < x1; cx += CELL) {
        const X = cx + h, Y = cz + h; if (Z.sun) { Z.sun.target.position.set(X, 0, Y); Z.sun.position.set(X, 0, Y).addScaledVector(Z.sunDir, 120); Z.sun.updateMatrixWorld(true); Z.sun.target.updateMatrixWorld(true); }
        cam.position.set(X, 200, Y); cam.quaternion.setFromAxisAngle(new V(1, 0, 0), -Math.PI / 2); cam.updateMatrix(); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.matrixWorldAutoUpdate = false;
        // view space: x = X, y = -(z - Y), depth -z = 200 - height; so height = 200 + vz
        const e = cam.projectionMatrix.elements; e.fill(0); e[0] = 1 / h; e[5] = 1 / h; e[9] = TILT / h; e[13] = 200 * TILT / h; e[10] = -2 / D; e[14] = -1; e[15] = 1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        r.render(scene, cam); g.drawImage(r.domElement, Math.round((cx - x0) * PPM), Math.round((cz - z0) * PPM), CELL * PPM, CELL * PPM);
      }
      return cv.toDataURL('image/png');
    }, { PPM, PAD, TILT, CELL });
    fs.writeFileSync(`${out}/${kind}_${z}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log(kind, z); }
  }
  await b.close();
})();
