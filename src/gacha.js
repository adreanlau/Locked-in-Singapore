// Kitty Gacha: the vending machines in town. Pay GACHA_PRICE golden fish, get one random Wonder Vault item.
// The odds are fixed and shown to the player before they pay (app stores require this too).
import { SLOT_KEYS, ITEMS, itemOf } from './wardrobe.js';

export const GACHA_PRICE = 100;
// tier: who is in it, its chance of being picked, and what a spare sells back for (always below the price,
// so selling spares can never make more fish than you spend)
export const TIERS = [
  { k: 'c', name: 'Common', col: '#7cc8ff', pct: 70, sell: 30, has: it => !it.ride && !it.fx },
  { k: 'r', name: 'Rare', col: '#c17cff', pct: 25, sell: 50, has: it => !it.ride && !!it.fx },
  { k: 'l', name: 'Legendary', col: '#ffb020', pct: 5, sell: 80, has: it => !!it.ride },
];
const ALL = [...SLOT_KEYS, 'rs'].flatMap(k => ITEMS[k].map((_, i) => itemOf(k + (i + 1))));
for (const t of TIERS) t.items = ALL.filter(t.has);
export const tierOf = it => TIERS.find(t => t.has(it));
// chance of one exact item, in percent
export const itemPct = it => { const t = tierOf(it); return t.pct / t.items.length; };
export const sellOf = it => tierOf(it).sell;
export const fmtPct = p => +p.toFixed(2) + '%';

export function roll(rnd = Math.random) {
  let r = rnd() * 100;
  for (const t of TIERS) { if (r < t.pct) return t.items[Math.floor(rnd() * t.items.length) % t.items.length]; r -= t.pct; }
  const t = TIERS[0]; return t.items[Math.floor(rnd() * t.items.length) % t.items.length];
}
