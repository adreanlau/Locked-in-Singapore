# Where the water is, for the moving waterfall in src/views.js: python3 tools/cloudforest-falls.py mask-render.png tex/views/falls.webp
# (mask render: cloudforest.py -- mask.png day 2048 6 mask)
import sys, math, numpy as np, cv2
from PIL import Image
f = cv2.imread(sys.argv[1])[..., 0].astype(np.float32); h, w = f.shape; A, B = math.atan(.8), math.atan(-.62)
my = np.array([(A - math.atan(.8 - 1.42 * (q + .5) / h)) / (A - B) * h - .5 for q in range(h)], np.float32); f = cv2.remap(f, np.tile(np.arange(w, dtype=np.float32), (h, 1)), np.tile(my[:, None], (1, w)), cv2.INTER_LINEAR)
f = f[:, round(w * .4):round(w * .64)]; f = cv2.GaussianBlur(cv2.erode(f, np.ones((3, 3))), (0, 0), 1.2); f[:, :3] = 0; f[:, -3:] = 0
Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)).resize((512, 720), Image.LANCZOS).convert('RGB').save(sys.argv[2], quality=80, method=6)
