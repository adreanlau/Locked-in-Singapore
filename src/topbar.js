// iPhone (iOS 26) paints a soft strip behind the clock, in the colour of the page background. With a light pink page that was a white
// band over the night sky. So while you play, the page behind the game takes the colour that is really at the top of the picture.
// The colour is read back without waiting for it (a fence), a little row of pixels about once a second, so it costs no hiccups.
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1), TEST = /[?&]top=1/.test(location.search);
const vis = q => { const e = document.querySelector(q); return e && !e.hidden ? e : null; };
const rgba = e => { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g) || [0, 0, 0, 0]; return [+m[0], +m[1], +m[2], m[3] == null ? 1 : +m[3]]; };
export function makeTopbar(renderer) {
  if (!IOS && !TEST) return { tick() { }, cover() { } };
  const gl = renderer.getContext(), box = document.getElementById('game'), sky = [255, 245, 249]; let buf = null, len = 0, sync = null, at = 0, got = 0, shown = '', n = 0;
  const paint = c => { const s = `rgb(${c.map(v => Math.round(v)).join()})`; if (s === shown) return; shown = s; document.documentElement.style.backgroundColor = document.body.style.backgroundColor = box.style.backgroundColor = s; };
  // what lies over the picture: a full page has its own colour, a dimmed window shades the sky
  const over = () => {
    if (document.querySelector('.gfx')) return [19, 7, 32]; let e = vis('#cc') || vis('#wv') || vis('#start'); if (e) return rgba(e).slice(0, 3);
    if (document.querySelector('#fade.on')) return [255, 238, 246];
    e = vis('#nb') || vis('#bigmap') || vis('#md') || vis('#help'); if (!e) return sky; const c = rgba(e); return sky.map((v, i) => v + (c[i] - v) * c[3]);
  };
  function take() {
    const d = new Uint8Array(len * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; } const k = got++ < 2 ? 1 : .6; for (let i = 0; i < 3; i++) sky[i] += (s[i] / len - sky[i]) * k;
  }
  return {
    // straight after the picture was drawn
    tick(now) {
      if (sync) { const r = gl.clientWaitSync(sync, 0, 0); if (r !== gl.TIMEOUT_EXPIRED || now - at > 3000) { gl.deleteSync(sync); sync = null; if (r !== gl.TIMEOUT_EXPIRED && r !== gl.WAIT_FAILED) take(); } }
      else if (now - at > 800) {
        at = now; const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; if (!w || !h) return; renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null);
        if (!buf) buf = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); if (len !== w) { len = w; gl.bufferData(gl.PIXEL_PACK_BUFFER, w * 4, gl.STREAM_READ); }
        gl.readPixels(0, Math.max(0, h - Math.round(h * .045)), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      }
      if (++n % 12 === 0) paint(over());
    },
    cover() { if (++n % 12 === 0) paint(over()); }, // the picture itself is covered and not drawn
  };
}
