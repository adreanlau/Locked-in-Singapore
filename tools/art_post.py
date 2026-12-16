# Turns the raw Blender renders (art/raw) into the small files the game loads (tex/):
# colour maps as JPEG, height renders as normal maps, paver shade + two-tone mask packed into one image.
import numpy as np, os, sys
from PIL import Image
RAW, OUT = 'art/raw', 'tex'
os.makedirs(OUT, exist_ok=True)
L = lambda f: np.asarray(Image.open(f'{RAW}/{f}').convert('L'), np.float64) / 255
H = lambda f: np.asarray(Image.open(f'{RAW}/{f}'), np.float64) / 65535  # 16-bit grey height
def save(a, name, q=86, size=None):
    im = Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype(np.uint8))
    if size: im = im.resize((size, size) if isinstance(size, int) else size, Image.LANCZOS)
    im.save(f'{OUT}/{name}', quality=q, subsampling=0); print(name, os.path.getsize(f'{OUT}/{name}') // 1024, 'KB')
def normal(h, k):
    if h.ndim == 3: h = h[..., 0]
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * .5  # dy: towards the image top
    n = np.dstack([-dx * k, -dy * k, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * .5 + .5
def col(f): return np.asarray(Image.open(f'{RAW}/{f}').convert('RGB'), np.float64) / 255

save(col('grass_col.png'), 'grass.jpg', 72)
save(normal(H('grass_h.png'), 40), 'grass_n.jpg', 70, 512)
# pavers: R = shade (normalised so a stone reads ~0.9), G/B = which of the two stone colours
sh = L('pavers_col.png'); sh = sh / np.percentile(sh, 75) * .9
mk = col('pavers_mask.png')
save(np.dstack([sh, mk[..., 0], mk[..., 1]]), 'pavers.jpg', 88)
save(normal(H('pavers_h.png'), 16), 'pavers_n.jpg', 88, 512)
save(col('sand_col.png'), 'sand.jpg', 84)
save(normal(H('sand_h.png'), 14), 'sand_n.jpg', 80, 256)
a = col('asphalt_col.png'); save(a, 'asphalt.jpg', 84)
save(normal(H('asphalt_h.png'), 10), 'asphalt_n.jpg', 72, 512)
save(normal(H('water_h.png'), 9), 'water_n.jpg', 85, 256)
f = L('fur_col.png'); f = np.clip(.5 + (f - f.mean()) / f.std() * .16, 0, 1); save(f, 'fur.jpg', 86)  # mid-grey detail for a soft-light blend
i = L('iris_col.png'); save(i, 'iris.jpg', 88, 256)
for s in ('day', 'sunset', 'night'):
    save(col(f'sky_{s}.png'), f'sky_{s}.jpg', 82)
