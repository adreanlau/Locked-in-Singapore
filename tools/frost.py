# Draws the frost on winter windows: python3 tools/frost.py out.webp  (grey = how white the glass is there; see src/views.js)
import sys, math, random, numpy as np, cv2
from PIL import Image
S = 2048; rnd = random.Random(8); im = np.zeros((S, S), np.float32); y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S
fern = np.zeros((S, S), np.uint8)
def line(a, b, w, v): cv2.line(fern, (int(a[0] * 16), int(a[1] * 16)), (int(b[0] * 16), int(b[1] * 16)), int(v), max(1, round(w)), cv2.LINE_AA, 4)
def grow(px, py, a, L, w, v, dep): # an ice fern: a curling stem with smaller ones on both sides
    n = max(4, int(L / (52 if dep == 2 else 34))); st = L / n; bend = rnd.uniform(-.018, .018)
    for i in range(n):
        q = (px + math.cos(a) * st, py + math.sin(a) * st); t = i / n; line((px, py), q, w * (1 - t * .7), v * (1 - t * .55)); px, py = q; a += bend
        if dep and 0 < i < n - 1: l = L * .3 * math.sin(math.pi * min(1, t * .85 + .15)) * rnd.uniform(.8, 1.1); [grow(px, py, a + s * 1.0, l, w * .55, v * .8, dep - 1) for s in (-1, 1)]
for cx, cy, R, n in ((0, S, 620, 6), (S, S, 620, 6), (0, 0, 330, 4), (S, 0, 330, 4)):
    mid = math.atan2(S / 2 - cy, S / 2 - cx)
    for i in range(n): a = mid + (i / (n - 1) - .5) * 1.5 + rnd.uniform(-.05, .05); e = 1 + .35 * abs(i / (n - 1) - .5) * 2; grow(cx - math.cos(mid) * 60, cy - math.sin(mid) * 60, a, R * rnd.uniform(.55, .8) * e, 9, 235, 2)
for i in range(9): grow(rnd.uniform(.2, .8) * S, S + 6, -math.pi / 2 + rnd.uniform(-.5, .5), rnd.uniform(110, 230), 6, 190, 2)
haze = sum(a * np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / r ** 2) for cx, cy, a, r in ((0, 1, .5, .19), (1, 1, .5, .19), (0, 0, .34, .12), (1, 0, .34, .12))); haze += .34 * np.exp(-(1 - y) / .035) + .16 * (np.exp(-x / .02) + np.exp(-(1 - x) / .02))
nz = cv2.GaussianBlur(np.random.RandomState(3).rand(S, S).astype(np.float32), (0, 0), 14); nz = (nz - nz.min()) / np.ptp(nz); haze = np.clip(haze * (.75 + .5 * nz), 0, .7)
shine = sum(a * np.clip(1 - np.abs(x * S / 4 - (o + 120 - 180 * y) - w / 2) / (w / 2) , 0, .25) * 4 * (1 - y) for o, w, a in ((90, 90, .2), (205, 26, .16), (390, 50, .1)))
f = fern.astype(np.float32) / 255; f = np.maximum(f * .8, cv2.GaussianBlur(f, (0, 0), 7) * .8); a = 1 - (1 - haze) * (1 - f) * (1 - shine)
Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((768, 768), Image.LANCZOS).convert('RGB').save(sys.argv[1], quality=82, method=6)
