# Softens the map pictures into the game's pastel look and saves them small: python3 tools/map-finish.py inDir outDir
import sys, glob, os, numpy as np
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
for kind in ('map', 'top'):
    for f in sorted(glob.glob(f'{src}/{kind}_*.png')):
        a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255; a = a ** .62; l = a.mean(2, keepdims=True); a = l + (a - l) * 1.16
        a = a * .93 + np.array([1, .965, .98], np.float32) * .07
        o = f'{out}/{os.path.basename(f)[:-4]}.webp'; Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(o, quality=74 if kind == 'map' else 68, method=5); print(o, os.path.getsize(o) // 1024, 'KB')
