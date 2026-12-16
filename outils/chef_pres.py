# Le chef de près (salle 1) et son deuxième pas, à partir de son dessin d'origine.
#   python outils/chef_pres.py [apercu.png]
#   → public/img/perso/chef_pas.webp, chef_dos_pas.webp : le même chef, l'autre jambe devant
#   → public/img/s1/chef_{buste,tete,bras}.webp : le même dessin, agrandi et net, découpé en morceaux pour quand il colle son visage à la vitre
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os, sys
R = os.path.join(os.path.dirname(__file__), '..', 'public', 'img')

# --- 1. L'autre jambe devant : le haut du corps ne bouge pas, les jambes passent en miroir sous le tablier ---
OURLET = [(0, 646), (28, 648), (61, 645), (89, 645), (117, 650), (144, 657), (172, 665), (206, 668), (244, 663), (292, 651), (311, 648)]
def ourlet(x):
    for (x0, y0), (x1, y1) in zip(OURLET, OURLET[1:]):
        if x <= x1: return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return OURLET[-1][1]
def autre_pas(nom, sortie, miroir):
    im = Image.open(os.path.join(R, 'perso', nom)).convert('RGBA'); w, h = im.size
    if miroir: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    haut, jambes = Image.new('RGBA', im.size), Image.new('RGBA', im.size); a, b, c = im.load(), haut.load(), jambes.load()
    for x in range(w):
        y0 = round(ourlet(x)) + 3
        for y in range(h):
            if y < y0: b[x, y] = a[x, y]
            else: c[x, y] = a[x, y]
        for y in range(y0 - 45, y0): c[x, y] = a[x, min(h - 1, y0 + 2)] # les jambes montent sous le tablier
    r = jambes.transpose(Image.FLIP_LEFT_RIGHT)
    # sous l'ourlet seulement : rien ne doit dépasser du tablier
    r.alpha_composite(haut)
    if miroir: r = r.transpose(Image.FLIP_LEFT_RIGHT)
    r.save(os.path.join(R, 'perso', sortie), quality=90, method=6); return r

# --- 2. De près : le dessin d'origine agrandi 4 fois. On ne redessine rien : on resserre seulement les bords flous ---
K = 4 # 2 px par unité du pantin (242 x 431) dans l'original, donc 8 px ici
marche = lambda v, a, b: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
def agrandir(nom):
    im = Image.open(os.path.join(R, 'perso', nom)).convert('RGBA'); w, h = im.width * K, im.height * K
    v = np.asarray(im).astype(np.float32); al = v[..., 3:] / 255; pre = v[..., :3] * al
    def monte(x): # agrandi puis à peine lissé, en flottants
        y = np.asarray(Image.fromarray(x).resize((w, h), Image.BICUBIC)); n = np.array([1, 2, 3, 2, 1]) / 9
        for axe in (0, 1): q = np.pad(y, [(2, 2) if i == axe else (0, 0) for i in (0, 1)], 'edge'); y = sum(f * np.take(q, range(i, i + y.shape[axe]), axe) for i, f in enumerate(n))
        return y.astype(np.float32)
    a = monte(al[..., 0]); c = np.stack([monte(pre[..., j]) for j in range(3)], -1) / np.maximum(a, .05)[..., None]
    # la couleur du trait le plus proche, sans le flou du bord
    vif = np.stack([np.asarray(Image.fromarray(np.clip(c[..., j], 0, 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2))) for j in range(3)], -1).astype(np.float32)
    m = marche(c[..., 0], 78, 128)[..., None]
    return Image.fromarray(np.dstack([np.clip(vif * m + np.array([19, 16, 15]) * (1 - m), 0, 255), marche(a, .4, .6) * 255]).astype(np.uint8), 'RGBA')
def enregistrer(im, nom): im.save(os.path.join(R, 's1', nom), quality=90, method=6); return im
# La tête est séparée du corps le long du col : elle passe derrière lui et peut se pencher.
t = lambda x, y: ((x - 780) / 2.25 * K, y / 2.25 * K) # relevé sur un agrandissement du dessin
corps = agrandir('chef_corps.webp')
COL = [t(1014, 404), t(1020, 408), t(1040, 428), t(1072, 458), t(1136, 498), t(1180, 462), t(1208, 424), t(1228, 396), t(1236, 398)]
m = Image.new('L', corps.size); ImageDraw.Draw(m).polygon([t(700, -20), t(700, 404)] + COL + [t(1600, 398), t(1600, -20)], fill=255)
vide = Image.new('RGBA', corps.size)
tete = Image.composite(corps, vide, m); corps2 = Image.composite(vide, corps, m)
cou = Image.new('RGBA', corps.size); ImageDraw.Draw(cou).polygon([t(1040, 400), t(1215, 400), t(1200, 470), t(1136, 520), t(1060, 470)], fill=(19, 16, 15, 255)) # le cou, caché par le col
cou.alpha_composite(tete); tete = cou.crop((0, 0, corps.width, 120 * 8)); corps2 = corps2.crop((0, 0, corps.width, 300 * 8))
pas = autre_pas('chef_corps.webp', 'chef_pas.webp', False); autre_pas('chef_dos.webp', 'chef_dos_pas.webp', True)
B, T = enregistrer(corps2, 'chef_buste.webp'), enregistrer(tete, 'chef_tete.webp')
G, D = enregistrer(agrandir('chef_bras_g.webp'), 'chef_bras_g.webp'), enregistrer(agrandir('chef_bras_d.webp'), 'chef_bras_d.webp')
if len(sys.argv) > 1:
    v = Image.new('RGBA', (242 * 8, 300 * 8), (58, 104, 114))
    for im, x, y in ((T, 46, 0), (B, 46, 0), (G, 0, 104.6), (D, 166.1, 104)):
        v.alpha_composite(im.crop((0, 0, im.width, min(im.height, v.height - round(y * 8)))), (round(x * 8), round(y * 8)))
    v.convert('RGB').resize((968, 1200)).save(sys.argv[1])
