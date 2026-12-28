// Keeps the game smooth on this phone. It times the real pictures, on their own for a phone held upright and on its side, because the two do not cost
// the same. When pictures come late it draws a little less sharp, one small step at a time; when there is room to spare the sharpness comes back.
const STEPS = [1, .88, .77, .68], KEY = 'lockedin.pace';
export function makePace(apply) {
  const mk = () => ({ i: 0, cap: 0, good: 0, from: null, rest: 0 }), O = { p: mk(), l: mk() }; let or = 'p', n = 0, sum = 0, late = 0, warm = 0; const live = { fps: 0, k: 1 };
  try { const s = JSON.parse(localStorage.getItem(KEY)); for (const k of 'pl') if (Number.isInteger(s[k])) O[k].i = Math.max(0, Math.min(STEPS.length - 1, s[k])); } catch (e) { }
  const zero = () => { n = sum = late = 0; }, set = (o, i) => { o.i = i; o.good = 0; warm = .7; zero(); try { localStorage.setItem(KEY, JSON.stringify({ p: O.p.i, l: O.l.i })); } catch (e) { } apply(); };
  return {
    live, k: () => STEPS[O[or].i],
    turned(upright) { const q = upright ? 'p' : 'l'; if (q === or) return; or = q; warm = 1; zero(); },
    pause(s = 2) { warm = Math.max(warm, s); zero(); }, // loading a place, coming back from another app
    reset() { for (const k of 'pl') Object.assign(O[k], mk()); zero(); warm = 1; },
    // raw: seconds since the last picture
    tick(raw) {
      if (!(raw > 0) || raw > .25) { zero(); return; } if (warm > 0) { warm -= raw; return; }
      n++; sum += raw; if (raw > .0225) late++; if (sum < 1.6) return;
      const o = O[or], avg = sum / n, bad = late / n > .1 || avg > .0195; live.fps = Math.round(1 / avg); live.k = STEPS[o.i]; zero(); if (o.rest > 0) { o.rest--; return; }
      if (bad) {
        o.good = 0; if (o.up) { o.cap = o.i + 1; o.up = 0; } // that was one step too many: remember it
        if (!o.from) o.from = { i: o.i, avg, tries: 0 };
        // twice less sharp and still no quicker: something else holds the phone back (battery saver draws 30 a second), so give the sharp picture back
        else if (o.from.tries >= 2 && avg > o.from.avg * .93) { const i = o.from.i; o.from = null; o.rest = 40; return set(o, i); }
        if (o.i < STEPS.length - 1) { o.from.tries++; set(o, o.i + 1); } else if (avg <= o.from.avg * .93) o.from = null;
      } else { o.from = null; o.up = 0; if (++o.good >= 10 && o.i > (o.cap || 0)) { o.up = 1; set(o, o.i - 1); } }
    }
  };
}
