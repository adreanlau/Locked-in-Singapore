# pack_vehicles.py raw.js out.js : the models from vehicles.py, packed small so the game loads fast (unpacked again in src/vehicles.js).
# Neighbouring triangles follow each other; every number is only the small difference to a good guess, written as printable letters.
import json, sys, base64, struct, math
def load(p): t = open(p).read().split('VEH =')[1]; return json.loads(t[t.index('{'):t.rindex('}') + 1])
CH = [chr(c) for c in range(35, 127) if c != 92]; T = 75
def put(out, v):
    u = v * 2 if v >= 0 else -v * 2 - 1
    while u >= T: out.append(CH[T + (u & 15)]); u >>= 4
    out.append(CH[u])
def oct8(x, y, z):
    s = abs(x) + abs(y) + abs(z) or 1; x /= s; y /= s
    if z < 0: x, y = (1 - abs(y)) * (1 if x >= 0 else -1), (1 - abs(x)) * (1 if y >= 0 else -1)
    return round(x * 100), round(y * 100)
def pack(q, step):
    raw = base64.b64decode(q['d']); n, m = q['n'], q['m']; P = struct.unpack(f'<{n * 3}h', raw[:n * 6]); N = struct.unpack(f'<{n * 3}b', raw[n * 6:n * 9]); A = raw[n * 9:n * 10]; I = struct.unpack(f'<{m}H', raw[n * 10:n * 10 + m * 2])
    Q = min(32767, max(200, math.ceil(q['k'] / step))); V = [tuple(round(P[i * 3 + a] / 32767 * Q) for a in (0, 1, 2)) + oct8(*N[i * 3:i * 3 + 3]) + (round(A[i] / 255 * 40),) for i in range(n)]
    slot = []; [slot.extend([k] * c) for k, c in q['s']]
    tris = [t for t in (I[i:i + 3] for i in range(0, m, 3)) if len(set(t)) == 3]; runs, new, cnt = [], {}, 0
    ix, vs = [], [[] for _ in range(6)]; prev = None; guess = (0,) * 6
    for k, c in q['s']:
        L = [t for t in tris if slot[t[0]] == k]; E = {}; done = set(); base = cnt
        for i, t in enumerate(L):
            for a in range(3): E.setdefault(frozenset((t[a], t[(a + 1) % 3])), []).append(i)
        for s in range(len(L)):
            if s in done: continue
            st = [(s, None)]
            while st:
                i, e = st.pop()
                if i in done: continue
                done.add(i); t = L[i]
                r = next((r for r in range(3) if e and t[(r + 2) % 3] not in e), next((r for r in range(3) if t[(r + 2) % 3] not in new), 0)); t = (t[r], t[(r + 1) % 3], t[(r + 2) % 3])
                known = []
                for a in t:
                    if a in new: put_u(ix, cnt - new[a]); known.append(a); continue
                    put_u(ix, 0); new[a] = cnt; cnt += 1
                    if len(known) == 2 and prev and known[0] in prev and known[1] in prev: c0 = next(v for v in prev if v not in known); g = tuple(V[known[0]][d] + V[known[1]][d] - V[c0][d] if d < 3 else (V[known[0]][d] + V[known[1]][d]) >> 1 for d in range(6))
                    elif known: g = tuple(sum(V[v][d] for v in known) // len(known) for d in range(6))
                    else: g = guess
                    for d in range(6): put(vs[d], V[a][d] - g[d])
                    known.append(a); guess = V[a]
                prev = t
                for a, b in ((t[0], t[1]), (t[2], t[0]), (t[1], t[2])):
                    for j in E[frozenset((a, b))]:
                        if j not in done: st.append((j, (a, b)))
        runs.append([k, cnt - base])
    return dict(n=cnt, m=len(tris), k=q['k'], q=Q, h=q['h'], s=runs, d=''.join(ix) + ''.join(''.join(v) for v in vs))
def put_u(out, u):
    while u >= T: out.append(CH[T + (u & 15)]); u >>= 4
    out.append(CH[u])
if __name__ == '__main__':
    D = load(sys.argv[1]); STEP = dict(jet=.004, bus=.0025, wheel=.003); O = {m: {g: pack(q, STEP.get(m.strip('~'), .0004 if m[:3] in ('cat', 'nap') else .0015) * (2 if m.endswith('~') else 1)) for g, q in p.items()} for m, p in D.items()}
    open(sys.argv[2], 'w').write('// Made by tools/blender/vehicles.py and pack_vehicles.py (Blender models of the kart, cars, buses, planes and street things). Do not edit by hand.\nexport const VEH = ' + json.dumps(O, separators=(',', ':')) + ';\n')
