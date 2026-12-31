// The Android app from Google Play opens this same website full screen (a "Trusted Web Activity"), so every update of the
// game reaches the web and the app together. This file holds the few things that differ inside the app:
//  - fish packs are paid with Google Play, never Stripe (Google's rule), and only once LOCKEDIN_CONFIG.playBilling is true
//  - no ads and no "Go ad-free"
//  - the phone's Back button closes what is open instead of leaving the game
import { sb } from './supa.js';

const PKG = 'com.lockedinsg.game', KEY = 'lis-app';
// the app starts at /?app=play; links it opens later carry the app's name as the referrer. Remembered for this tab only,
// so the same phone's normal browser stays the website.
export const PLAY = (() => {
  let on = false;
  try {
    const u = new URL(location.href);
    if (u.searchParams.get('app') === 'play') { on = true; u.searchParams.delete('app'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
    if (String(document.referrer).startsWith('android-app://' + PKG)) on = true;
    if (on) sessionStorage.setItem(KEY, '1'); else on = sessionStorage.getItem(KEY) === '1';
  } catch (e) { }
  return on;
})();
// our own pages open in a new window, which must stay the app's version too
if (PLAY) document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin || a.pathname === location.pathname) return; const u = new URL(a.href); u.searchParams.set('app', 'play'); a.href = u; }, true);
export const playPays = () => PLAY && !!(window.LOCKEDIN_CONFIG && window.LOCKEDIN_CONFIG.playBilling);

/* ---------- Google Play payments ---------- */
const PAY = 'https://play.google.com/billing';
let svc = null; const PRICES = {};
const service = async () => { if (svc) return svc; if (!('getDigitalGoodsService' in window)) throw new Error('no billing'); return svc = await window.getDigitalGoodsService(PAY); };
const money = p => { try { if (p.currency === 'SGD') return 'S$' + (+p.value).toFixed(2); return new Intl.NumberFormat('en-SG', { style: 'currency', currency: p.currency }).format(+p.value); } catch (e) { return `${p.currency} ${p.value}`; } };
export const playPrice = id => PRICES[id] || '';
// the price Google will charge, in the player's own currency. true when there is something to sell
export async function playPrices(ids) {
  try { const d = await (await service()).getDetails(ids); for (const x of d) PRICES[x.itemId] = money(x.price); return d.length > 0; } catch (e) { return false; }
}
// the server asks Google whether this purchase is real before any fish are given (the play-purchase Edge Function)
async function check(pack, token) {
  try { const x = await sb.functions.invoke('play-purchase', { body: { pack, token } }); return x.error || !x.data ? { error: 'later' } : x.data; } catch (e) { return { error: 'later' }; }
}
export async function playBuy(pack) {
  let res;
  try {
    await service();
    const rq = new PaymentRequest([{ supportedMethods: PAY, data: { sku: pack } }], { total: { label: 'Total', amount: { currency: 'SGD', value: '0' } } });
    res = await rq.show();
  } catch (e) { return { error: e && e.name === 'AbortError' ? 'cancel' : 'Google Play could not open the payment. Please try again.' }; }
  const token = res.details && (res.details.purchaseToken || res.details.token), r = token ? await check(pack, token) : { error: 'later' };
  try { await res.complete(r.ok || r.pending ? 'success' : 'fail'); } catch (e) { }
  return r;
}
// paid, but the game closed or the internet dropped before the fish arrived: finish it now
export async function playFinish() {
  let n = 0;
  try { const s = await service(); for (const p of await s.listPurchases()) { const r = await check(p.itemId, p.purchaseToken); if (r.ok) n++; } } catch (e) { }
  return n;
}

/* ---------- the Back button ---------- */
// one spare step is kept in the history. Back uses it up: `back()` closes whatever is open (true), otherwise a second Back leaves.
export function backButton(back, warn) {
  if (!PLAY) return;
  let t = 0, armed = false; const arm = () => { if (armed) return; armed = true; try { history.pushState({ lis: 1 }, ''); } catch (e) { } };
  addEventListener('pointerup', arm); // browsers only honour a step that was added after a tap
  addEventListener('popstate', () => { if (!armed) return; armed = false; if (back()) { arm(); return; } t = Date.now(); warn(); setTimeout(() => { if (Date.now() - t >= 2900) arm(); }, 3000); });
}
