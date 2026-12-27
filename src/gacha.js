// Kitty Gacha: the vending machines in town. Pay GACHA_PRICE golden fish, get one random prize
// that is not sold anywhere else. The odds are fixed and shown to the player before they pay (app stores require this
// too). A Mythic prize is guaranteed by the PITY-th spin.
// Since January 2027 only pieces with a `pool` (r, l or m) are in the machines. Everything that used to be in there is
// hidden for now: players keep what they won, and can still sell or give their spares (the `has` tests give its tier).
import { SLOT_KEYS, ITEMS, itemOf, seasonOpen } from './wardrobe.js';

export const GACHA_PRICE = 100, TEN = 10, TEN_PRICE = GACHA_PRICE * TEN, PITY = 50;
// tier: who is in it, its chance of being picked, and what a spare sells back for (always below the price,
// so selling spares can never make more fish than you spend). Listed from most to least common.
export const TIERS = [
  { k: 'c', name: 'Common', col: '#6cc4ff', pct: 0, sell: 30, has: it => !it.pool && !it.gacha && !it.ride && !it.fx && !it.season },
  { k: 'r', name: 'Rare', col: '#c17cff', pct: 75, sell: 50, has: it => it.pool ? it.pool === 'r' : !it.gacha && !it.ride && !!it.fx && !it.season },
  { k: 'l', name: 'Legendary', col: '#ffb020', pct: 22, sell: 80, has: it => it.pool ? it.pool === 'l' : !!it.ride && (!it.gacha || !!it.season) },
  { k: 'm', name: 'Mythic', col: '#ff4fd8', pct: 3, sell: 90, has: it => it.pool ? it.pool === 'm' : !!it.gacha && !it.season },
];
const ALL = [...SLOT_KEYS, 'rs'].flatMap(k => ITEMS[k].map((_, i) => itemOf(k + (i + 1))));
for (const t of TIERS) t.items = ALL.filter(t.has);
export const RANK = { c: 0, r: 1, l: 2, m: 3 };
export const tierOf = it => TIERS.find(t => t.has(it)) || TIERS[0];
// chance of one exact item, in percent (before the guarantee kicks in)
// seasonal prizes (the Christmas Sleigh) are only in the machines in their season, at a fixed FEATURED % each;
// the rest of the tier shares what is left. poolOf = what can come out of a tier today.
export const FEATURED = 1;
export const poolOf = t => t.items.filter(it => it.pool && seasonOpen(it));
export const itemPct = it => { const t = tierOf(it); if (!t || !it.pool || !seasonOpen(it)) return 0; const P = poolOf(t), f = P.filter(x => x.season).length; return it.season ? FEATURED : (t.pct - f * FEATURED) / (P.length - f); };
export const featured = () => TIERS.flatMap(t => poolOf(t).filter(it => it.season));
export const sellOf = it => tierOf(it).sell;
export const fmtPct = p => +p.toFixed(2) + '%';
const one = (t, rnd) => { const P = poolOf(t); let r = rnd() * t.pct; for (const it of P) { r -= itemPct(it); if (r < 0) return it; } return P[P.length - 1]; };
const tierK = k => TIERS.find(t => t.k === k);

// one spin. pity = spins since the last Mythic; atLeast = 'l' forces Legendary or better (the 10x guarantee)
export function roll(rnd = Math.random, pity = 0, atLeast = null) {
  if (pity >= PITY - 1) return one(tierK('m'), rnd);
  let r = rnd() * 100;
  for (const t of TIERS) { if (r < t.pct) { if (atLeast && RANK[t.k] < RANK[atLeast]) return one(tierK(atLeast), rnd); return one(t, rnd); } r -= t.pct; }
  return one(tierK('r'), rnd);
}
