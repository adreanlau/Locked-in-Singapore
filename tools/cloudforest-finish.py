# Finishes the Cloud Forest: cleans the render, lays drifting mist into it, and bends it to the shape the windows use.
#   python3 tools/cloudforest-finish.py render.png day|night|rain|snow out.webp [roof]     (needs the OpenEXR and pyoidn packages)
import sys, math, ctypes, glob, os, numpy as np, cv2, OpenEXR, pyoidn
src, cond, out = sys.argv[1:4]; ROOF = 'roof' in sys.argv; b = src[:-4]
def ex(n):
    ch = OpenEXR.File(f'{b}_{n}_0001.exr').channels(); k = next(iter(ch)); a = ch[k].pixels
    if a.ndim == 2: ks = [q for q in (('R', 'G', 'B') if 'R' in ch else ('X', 'Y', 'Z'))]; a = np.stack([ch[q].pixels for q in ks], -1)
    return np.ascontiguousarray(a[..., :3].astype(np.float32))
rgb, pos, alb, nor = ex('rgb'), ex('pos'), np.clip(ex('alb'), 0, 1), ex('nor'); h, w = rgb.shape[:2]
lib = ctypes.CDLL(sorted(glob.glob(os.path.dirname(pyoidn.__file__) + '/**/libOpenImageDenoise.so*', recursive=True))[0]); P, Z, C = ctypes.c_void_p, ctypes.c_size_t, ctypes.c_char_p
for f, r, a in (('oidnNewDevice', P, [ctypes.c_int]), ('oidnCommitDevice', None, [P]), ('oidnNewFilter', P, [P, C]), ('oidnSetSharedFilterImage', None, [P, C, P, ctypes.c_int, Z, Z, Z, Z, Z]), ('oidnSetFilterBool', None, [P, C, ctypes.c_bool]), ('oidnCommitFilter', None, [P]), ('oidnExecuteFilter', None, [P]), ('oidnGetDeviceError', ctypes.c_int, [P, ctypes.POINTER(C)])): g = getattr(lib, f); g.restype = r; g.argtypes = a
d = lib.oidnNewDevice(1); lib.oidnCommitDevice(d); f = lib.oidnNewFilter(d, b'RT'); res = np.zeros_like(rgb)
for n, a in ((b'color', rgb), (b'albedo', alb), (b'normal', nor), (b'output', res)): lib.oidnSetSharedFilterImage(f, n, a.ctypes.data, 3, w, h, 0, 0, 0)
lib.oidnSetFilterBool(f, b'hdr', True); lib.oidnCommitFilter(f); lib.oidnExecuteFilter(f); e = C(); assert not lib.oidnGetDeviceError(d, ctypes.byref(e)), e.value
im = np.clip(res, 0, None); im = im / (1 + np.maximum(0, im - .8) * .55) # bright spots roll off softly
srgb = np.where(im <= .0031308, im * 12.92, 1.055 * np.power(np.clip(im, 1e-6, None), 1 / 2.4) - .055); f = np.clip(srgb, 0, 1)
f = f ** {'day': .92, 'snow': .9, 'rain': .86, 'night': .78}[cond]; l = f.mean(2, keepdims=True); f = np.clip(l + (f - l) * 1.1, 0, 1)
if not ROOF: # mist: thicker far away and low down, in soft drifting banks, and a cloud of spray where the water lands
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]; D = np.linalg.norm(pos - np.array([0, -6.5, .6], np.float32), axis=2) # (0, -6.5, .6): the camera's place in cloudforest.py
    sky = (np.abs(nor).sum(2) < .01); D[sky] = 60
    rng = np.random.RandomState(5); T = cv2.GaussianBlur(np.tile(rng.rand(64, 64).astype(np.float32), (3, 3)), (0, 0), 1.3)[64:128, 64:128]; T = (T - T.min()) / np.ptp(T)
    def nz(u, v): return cv2.remap(T, (u % 64).astype(np.float32), (v % 64).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
    ys = np.linspace(math.atan(.8), -math.atan(.62), h)[:, None]; zs = np.where(sky, np.tan(ys) * 45, z); X = np.where(sky, np.tan(np.clip(np.linspace(-1.4, 1.4, w), -1.4, 1.4))[None, :] * 20, x)
    bank = .6 * nz(X * .55, zs * 1.5 + y * .2) + .4 * nz(X * 1.3 + 9, zs * 3.4 + y * .4)
    a = (1 - np.exp(-np.maximum(0, D - 12) / 105)) + np.clip(bank - .5, 0, 1) * 1.05 * np.clip((D - 11) / 12, 0, 1) * np.exp(-np.abs(zs - 1.5) / 6)
    a += .30 * np.exp(-np.maximum(0, zs + 5) / 2.2) * np.clip((D - 10) / 14, 0, 1); a = np.where(sky, a * .35, a)
    fx = np.exp(-(((np.linspace(-math.radians(120), math.radians(120), w)[None, :] - .01) / .11) ** 2) - ((ys + .37) / .07) ** 2); a += (.85 if cond != 'night' else .3) * fx
    a = cv2.GaussianBlur(np.clip(a, 0, .9).astype(np.float32), (0, 0), w / 1400)[..., None]
    col = np.array({'day': (.93, .97, 1), 'snow': (.96, .98, 1), 'rain': (.8, .85, .9), 'night': (.36, .36, .62)}[cond], np.float32); f = f * (1 - a) + col * a
    A, B = math.atan(.8), math.atan(-.62); my = np.array([(A - math.atan(.8 - 1.42 * (q + .5) / h)) / (A - B) * h - .5 for q in range(h)], np.float32)
    f = cv2.remap(f.astype(np.float32), np.tile(np.arange(w, dtype=np.float32), (h, 1)), np.tile(my[:, None], (1, w)), cv2.INTER_CUBIC)
from PIL import Image
Image.fromarray((np.clip(f, 0, 1) * 255 + .5).astype(np.uint8)).save(out, quality=82, method=6); print(out, f.shape, os.path.getsize(out) // 1024, 'KB')
