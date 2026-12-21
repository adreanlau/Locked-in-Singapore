// Rewarded video ads ("watch an ad for ×2 fish").
// With an ad network set in config.js, ads come from Google's H5 Games Ads (AdSense "Ad Placement API"):
//   window.LOCKEDIN_CONFIG.ads = { adsense: 'ca-pub-1234567890123456', test: true }   // test: Google's test ads
// Without one (or when the network has no ad ready), a short "house ad" from the game itself plays instead, so the
// ×2 button always works. The house ad advertises going ad-free (S$2), which also makes ×2 instant.
const cfg = () => (window.LOCKEDIN_CONFIG && window.LOCKEDIN_CONFIG.ads) || {};
let loading = null;
function loadNetwork() {
  const c = cfg(); if (!/^ca-pub-\d{10,20}$/.test(c.adsense || '')) return Promise.resolve(false);
  if (loading) return loading;
  loading = new Promise(res => {
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(c.adsense);
    if (c.test) s.setAttribute('data-adbreak-test', 'on');
    s.setAttribute('data-ad-frequency-hint', '30s');
    s.onload = () => res(true); s.onerror = () => res(false);
    document.head.appendChild(s);
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
  });
  return loading;
}
// start loading early (only does anything once an ad network is set), so the first ad is ready sooner
export function adsWarmUp() { loadNetwork(); }

// a network ad: 'viewed' (watched to the end), 'skipped' (closed early) or 'none' (no ad ready / blocked)
function networkAd(name, hooks) {
  return new Promise(res => {
    let result = 'none', done = false; const end = r => { if (!done) { done = true; res(r); } };
    const t = setTimeout(() => end('none'), 8000); // nothing happened at all (blocked by an ad blocker, offline…)
    try {
      window.adBreak({
        type: 'reward', name,
        beforeAd: () => { clearTimeout(t); hooks.start && hooks.start(); },
        afterAd: () => { hooks.end && hooks.end(); },
        beforeReward: showAdFn => { clearTimeout(t); showAdFn(); },
        adDismissed: () => { result = 'skipped'; },
        adViewed: () => { result = 'viewed'; },
        adBreakDone: () => { clearTimeout(t); end(result); },
      });
    } catch (e) { clearTimeout(t); end('none'); }
  });
}

// the game's own ad: a short countdown card, closable early (no reward)
function houseAd(hooks) {
  return new Promise(res => {
    const SEC = 10, el = document.createElement('div'); el.id = 'houseAd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Advertisement');
    el.innerHTML = `<div class="ha"><span class="hatag">Ad</span><button class="hax" type="button" aria-label="Close the ad (no reward)">✕</button>
      <div class="haart" aria-hidden="true">🐾<span>✨</span></div>
      <h3>Go ad-free for S$2</h3><p>No more ads, and <b>×2 fish</b> after every escape happens instantly. Forever, on your account.</p>
      ${hooks.buyAdFree ? '<button class="ghost hab" type="button">Go ad-free</button>' : ''}
      <div class="habar"><i></i></div><button class="pri hago" type="button" disabled>Reward in ${SEC}s</button></div>`;
    document.body.appendChild(el); hooks.start && hooks.start();
    const go = el.querySelector('.hago'), bar = el.querySelector('.habar i'), t0 = performance.now();
    let left = SEC, raf = 0;
    const finish = r => { cancelAnimationFrame(raf); el.remove(); hooks.end && hooks.end(); res(r); };
    const tick = () => { const s = (performance.now() - t0) / 1000; bar.style.width = Math.min(100, s / SEC * 100) + '%'; const l = Math.max(0, Math.ceil(SEC - s)); if (l !== left) { left = l; go.textContent = l ? `Reward in ${l}s` : 'Claim your reward'; } if (l <= 0) { go.disabled = false; return; } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    go.onclick = () => finish('viewed');
    el.querySelector('.hax').onclick = () => finish(left <= 0 ? 'viewed' : 'skipped');
    const b = el.querySelector('.hab'); if (b) b.onclick = () => { finish('skipped'); hooks.buyAdFree(); };
  });
}

// show one rewarded ad. Resolves true only if the player watched it to the end.
// hooks: { start(), end() } (pause / resume the game's sound), buyAdFree() (house ad's button)
export async function rewardedAd(name, hooks = {}) {
  let r = 'none';
  if (await loadNetwork() && window.adBreak) r = await networkAd(name, hooks);
  if (r === 'none') r = await houseAd(hooks);
  return r === 'viewed';
}
