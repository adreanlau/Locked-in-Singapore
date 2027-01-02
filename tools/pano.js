// Photographs the real game world for the escape rooms' windows: a wrap-around picture (cylinder, SPAN degrees)
// from where each room stands. Needs a local server on 8791 and Playwright.
//   node tools/pano.js outDir view[,view] cond[,cond] [width]
// Each picture is W wide; its height covers elevation tangents UP..DOWN (see src/views.js, which shows them).
const { chromium } = require('playwright'); const fs = require('fs');
const w = ms => new Promise(r => setTimeout(r, ms));
const SPAN = 240, UP = .8, DOWN = -.62;
// zone, camera position, compass direction of the middle (degrees: 0 looks along -z, 90 along +x)
const CAMS = JSON.parse(fs.readFileSync(__dirname + '/pano-cams.json', 'utf8'));
(async () => {
  const [out, views, conds, W0] = process.argv.slice(2), W = +(W0 || 1024), H = Math.round(W * (UP - DOWN) / (SPAN * Math.PI / 180));
  const b = await chromium.launch({ args: ['--ignore-gpu-blocklist'] });
  for (const cond of conds.split(',')) {
    const byZone = {}; for (const v of views.split(',')) (byZone[CAMS[v].zone] = byZone[CAMS[v].zone] || []).push(v);
    const ctx = await b.newContext({ viewport: { width: 200, height: 150 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await ctx.newPage();
    p.on('pageerror', e => console.log('ERR', e.message)); await p.addInitScript(() => { window.__noCull = true; });
    await p.goto(`http://127.0.0.1:8791/index.html?tod=${cond === 'night' ? 'night' : 'day'}&wx=${{ day: 'clear', night: 'clear', rain: 'rain', snow: 'snow' }[cond]}`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__lockedIn && window.__lockedIn.play, null, { timeout: 120000, polling: 500 });
    await w(500); await p.evaluate(() => { document.getElementById('guestB').click(); const S = __lockedIn.S(); S.kitty = 1; S.help.world = true; __lockedIn.play(); }); await w(1500);
    for (const zone in byZone) {
      await p.evaluate(z => __lockedIn.enterZone(z), zone); await p.waitForFunction(() => __lockedIn.Z && __lockedIn.Z.wx && __lockedIn.Z.wx.k, null, { timeout: 60000 });
      for (const v of byZone[zone]) {
        const c = CAMS[v], t0 = Date.now();
        await p.evaluate(c => { const L = __lockedIn; L.WP.pos.set(c.at ? c.at[0] : c.pos[0], 0, c.at ? c.at[1] : c.pos[2]); }, c); await w(5000); // the light and the snow settle
        const url = await p.evaluate(({ c, W, H, SPAN, UP, DOWN }) => {
          const L = __lockedIn, r = L.renderer, Z = L.Z, V3 = L.V3, scene = Z.group.parent, cam = L.camera.clone(), N = 24, SS = 2, sw = Math.round(W / N);
          const cv = document.createElement('canvas'); cv.width = sw * N; cv.height = H; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
          const old = [r.domElement.width, r.domElement.height], vis = []; const hide = o => { if (o && o.visible) { o.visible = false; vis.push(o); } };
          hide(L.WP.av.g); hide(Z.wx.rain); hide(Z.wx.snow); for (const m of Z.missions) hide(m.tok); for (const n of Z.npcs) hide(n.av.g); if (Z.shoot) hide(Z.shoot.G); // kitties walk about and shooting stars pass: not in a still picture for (const n of c.hide || []) for (const o of Z[n] || []) hide(o.g || o);
          { const q = new V3(); scene.traverse(o => { if (o.isSprite && o.getWorldPosition(q).distanceTo(new V3(...c.pos)) < 16) hide(o); }); } // a big glow this near would show the joins between the strips
          if (c.clear) scene.traverse(o => { // you are standing in it: leave out the tower the camera is in
            if (!o.isMesh || o === Z.sky || o.isInstancedMesh) return; const bb = (o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox)).clone().applyMatrix4(o.matrixWorld);
            if (bb.max.y > c.pos[1] - 1 && bb.max.x - bb.min.x < 30 && bb.max.z - bb.min.z < 30 && bb.distanceToPoint(new V3(...c.pos)) < c.clear) hide(o); });
          if (c.within) scene.traverse(o => { // a dome of its own: leave out whatever stands outside it (another town's buildings)
            if (!o.isMesh && !o.isSprite && !o.isLine) return; if (o === Z.sky || o.isInstancedMesh) return; const bb = o.isSprite ? null : (o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox)).clone().applyMatrix4(o.matrixWorld);
            const q = o.isSprite ? o.getWorldPosition(new V3()) : bb.clampPoint(new V3(c.within[0], 2, c.within[1]), new V3()), [x, z, r] = c.within; if (bb && bb.max.y < 1.2) return; if (bb && bb.max.y > 300) return; if (Math.hypot(q.x - x, q.z - z) > r) hide(o); });
          const fog = scene.fog, f0 = fog && [fog.near, fog.far]; if (fog) { fog.near = 60; fog.far = Math.max(fog.far, 260); }
          r.setPixelRatio(1); r.setSize(sw * SS, H * SS, false); cam.position.set(...c.pos); cam.rotation.order = 'YXZ';
          for (const o of [Z.wx.ov, Z.wx.bow, Z.stars, Z.sky]) if (o && o.position) { o.position.x = c.pos[0]; o.position.z = c.pos[2]; }
          const st = SPAN * Math.PI / 180 / N, n = .15, k = Math.tan(st / 2);
          for (let i = 0; i < N; i++) {
            cam.rotation.set(0, -(c.yaw * Math.PI / 180 + (i + .5) * st - SPAN * Math.PI / 360), 0); cam.updateMatrixWorld(true);
            cam.projectionMatrix.makePerspective(-k * n, k * n, UP * n, DOWN * n, n, 1200); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateProjectionMatrix = () => { };
            r.render(scene, cam); g.drawImage(r.domElement, i * sw, 0, sw, H);
          }
          if (fog) [fog.near, fog.far] = f0; vis.forEach(o => o.visible = true); r.setSize(200, 150, false);
          return cv.toDataURL('image/png');
        }, { c, W, H, SPAN, UP, DOWN });
        fs.writeFileSync(`${out}/${v}_${cond}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log(v, cond, Date.now() - t0, 'ms');
      }
    }
    await ctx.close();
  }
  await b.close();
})();
