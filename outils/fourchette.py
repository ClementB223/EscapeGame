# La fourchette du bac à graisse : une silhouette de papier découpé, dans le papier gris du cadre du bac (fond.webp).
# Dents en bas, manche en haut. 1 unité = 1 px de scène ; l'image est 5 fois plus fine. Usage : python outils/fourchette.py
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
K, W, HT = 5, 60, 212
rng = np.random.default_rng(7)

def demi(y):  # demi-largeur du manche et de la tête, de haut en bas
    pts = [(2, 0), (4, 6), (12, 10), (26, 10.5), (50, 7.5), (86, 5), (112, 4.6), (124, 7), (134, 15), (144, 21), (154, 22.5), (166, 22)]
    return np.interp(y, [p[0] for p in pts], [p[1] for p in pts])
ys = np.arange(2, 167, 1.0); larg = np.convolve(np.pad(demi(ys), 5, 'edge'), np.ones(11) / 11, 'valid'); larg[0] = 1
def silhouette(retrait, tremble):
    S = 2; im = Image.new('L', (W * K * S, HT * K * S), 0); g = ImageDraw.Draw(im); e = K * S
    bruit = lambda n: np.convolve(rng.normal(0, tremble, n + 4), np.ones(5) / 2.2, 'valid')
    l = np.maximum(larg - retrait, 0.3); a, b = bruit(len(ys)), bruit(len(ys)); y = np.clip(ys, 2 + retrait, 166)
    g.polygon([((W / 2 - l[i] + a[i]) * e, y[i] * e) for i in range(len(ys))] + [((W / 2 + l[i] + b[i]) * e, y[i] * e) for i in range(len(ys) - 1, -1, -1)], fill=255)
    for c in (-18.3, -6.1, 6.1, 18.3):  # quatre dents, un peu effilées
        t = np.linspace(0, 1, 24); yy = 160 + t * (50 - retrait); d = (4.3 - 2.2 * t ** 2) - retrait * 0.8; d[-1] *= 0.4; u, v = bruit(24) * 0.6, bruit(24) * 0.6
        g.polygon([((W / 2 + c * (1 - 0.04 * t[i]) - d[i] + u[i]) * e, yy[i] * e) for i in range(24)] + [((W / 2 + c * (1 - 0.04 * t[i]) + d[i] + v[i]) * e, yy[i] * e) for i in range(23, -1, -1)], fill=255)
    return np.asarray(im.resize((W * K, HT * K), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8)), float) / 255

# Le papier : un morceau du cadre, sans ses rivets, aplani puis éclairci.
fond = np.asarray(Image.open('public/img/sg/fond.webp').convert('L'), float)
bande = fond[388:410, 500:630]; grain = np.asarray(Image.fromarray(bande.astype('uint8')).rotate(90, expand=True).resize((W * K, HT * K), Image.BICUBIC), float)
flou = np.asarray(Image.fromarray(grain.astype('uint8')).filter(ImageFilter.GaussianBlur(30)), float); grain = (grain - flou) / 255
bord = silhouette(0, 0.28)
for c in (-12.2, 0, 12.2):  # le creux arrondi entre deux dents
    gx, gy = np.meshgrid(np.arange(W * K) / K - W / 2 - c, np.arange(HT * K) / K - 168); bord[(np.hypot(gx, gy) < 2.1) | ((abs(gx) < 2.1) & (gy > 0) & (gy < 4))] = 0
face = np.asarray(Image.fromarray((bord * 255).astype('uint8')).filter(ImageFilter.MinFilter(13)).filter(ImageFilter.GaussianBlur(1)), float) / 255
x = (np.arange(W * K) / K - W / 2)[None, :]; yy = (np.arange(HT * K) / K)[:, None]
creme, gris, clair, sombre = [np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) for c in ('#D9CBB2', '#8FA3A0', '#B4C3BC', '#5E716F')]
teinte = np.interp(x / np.maximum(demi(yy), 4), [-1, -0.3, 0.35, 1], [1, 0.65, 0.25, -0.35])
rgb = np.where(teinte[..., None] > 0.5, gris + (clair - gris) * (teinte[..., None] - 0.5) * 2, sombre + (gris - sombre) * np.clip(teinte[..., None] + 0.35, 0, 0.85) / 0.85)
# Un filet gravé le long du manche, à l'encre, comme les traits des personnages.
trait = Image.new('L', (W * K, HT * K), 0); g = ImageDraw.Draw(trait)
pts = [((W / 2 + s * 5.2 * np.sin(np.pi * t) ** 0.6) * K, (10 + 30 * t) * K) for s, r in ((1, 1), (-1, -1)) for t in (np.linspace(0, 1, 30)[::r])]
g.line(pts + pts[:1], fill=200, width=5); g.line([(W / 2 * K, 48 * K), ((W / 2 + 0.6) * K, 112 * K)], fill=120, width=4)
t = (np.asarray(trait.filter(ImageFilter.GaussianBlur(1)), float) / 255)[..., None]
rgb = rgb * (1 - t) + np.array([11, 34, 41.]) * t
f = face[..., None]; rgb = (rgb * f + creme * (1 - f)) * (1 + grain[..., None] * 1.6)
im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), bord * 255]).astype('uint8'), 'RGBA'); im.save('public/img/sg/fourchette.webp', quality=90)
