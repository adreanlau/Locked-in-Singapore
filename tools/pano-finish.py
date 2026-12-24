# Finishes a window picture: python3 tools/pano-finish.py in.png out.webp cond [--equirect]
# (Blender renders latitudes evenly; the windows need tangents. Then a soft lift so it sits well behind glass.)
import sys, math, numpy as np, cv2
src, out, cond = sys.argv[1:4]; im = cv2.imread(src, cv2.IMREAD_COLOR); h, w = im.shape[:2]; UP, DOWN = .8, -.62
if '--equirect' in sys.argv:
    im = cv2.fastNlMeansDenoisingColored(im, None, 8, 10, 7, 15); a, b = math.atan(UP), math.atan(DOWN)
    my = np.array([(a - math.atan(UP + (DOWN - UP) * (y + .5) / h)) / (a - b) * h - .5 for y in range(h)], np.float32)
    im = cv2.remap(im, np.tile(np.arange(w, dtype=np.float32), (h, 1)), np.tile(my[:, None], (1, w)), cv2.INTER_CUBIC)
f = im.astype(np.float32) / 255; g = {'day': .84, 'snow': .84, 'rain': .82, 'night': .66}.get(cond, 1); f = f ** g
l = f.mean(2, keepdims=True); f = l + (f - l) * (.96 if cond != 'night' else 1.05)
im = np.clip(f * 255, 0, 255).astype(np.uint8)
if im.shape[1] > 4096: im = cv2.resize(im, (4096, round(im.shape[0] * 4096 / im.shape[1])), interpolation=cv2.INTER_AREA) # the widest picture every phone can show
from PIL import Image
Image.fromarray(im[:, :, ::-1]).save(out, quality=80, method=6); print(out, im.shape)
