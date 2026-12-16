# Les petits objets de l'évier, dessinés comme le reste du décor : aplats de papier découpé, ombres en bandes,
# contour à l'encre, trame du carton prise dans fond.webp. 1 unité = 1 px de scène. Usage : python outils/evier_objets.py
import sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
S = 8  # finesse du dessin ; l'image finale est deux fois moins grande
SORTIE = 'public/img/s4/'
rng = np.random.default_rng(11)
ENCRE = (11, 26, 31)

def rvb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def bruit(h, w, pas):
    n = rng.normal(0, 1, (h // pas + 3, w // pas + 3)).astype('float32')
    a = np.asarray(Image.fromarray(n, 'F').resize((w, h), Image.BICUBIC)); return a / a.std()

_f = Image.open(SORTIE + 'fond.webp').convert('L').crop((360, 270, 1240, 600))
_a = np.asarray(_f, float) + 4; _b = np.asarray(_f.filter(ImageFilter.GaussianBlur(8)), float) + 4
TRAME = np.clip(_a / _b - 1, -0.5, 0.5)

class Dessin:
    def __init__(s, w, h):
        s.w, s.h = w, h; s.im = Image.new('RGB', (w * S, h * S)); s.a = Image.new('L', s.im.size, 0)
    def masque(s, f):
        m = Image.new('L', s.im.size, 0); f(ImageDraw.Draw(m)); return m
    def poly(s, pts): return s.masque(lambda g: g.polygon([(x * S, y * S) for x, y in pts], fill=255))
    def rond(s, x, y, rx, ry=None): ry = ry or rx; return s.masque(lambda g: g.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], fill=255))
    def boite(s, x0, y0, x1, y1, r=0): return s.masque(lambda g: g.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], r * S, fill=255))
    def trait(s, pts, e):
        def f(g):
            g.line([(x * S, y * S) for x, y in pts], fill=255, width=int(e * S), joint='curve')
            for x, y in (pts[0], pts[-1]): g.ellipse([(x - e / 2) * S, (y - e / 2) * S, (x + e / 2) * S, (y + e / 2) * S], fill=255)
        return s.masque(f)
    def peindre(s, m, c, dans=None, neuf=False):  # neuf : agrandit la découpe ; sinon la peinture reste dans le papier
        if neuf: s.a = ImageChops.lighter(s.a, m)
        m = ImageChops.multiply(m, dans or s.a); s.im.paste(rvb(c), (0, 0), m); return m
    def finir(s, nom, tremble=0.35, contour=1.1, grain=0.55, force=1.0):
        W, H = s.im.size; yy, xx = np.mgrid[0:H, 0:W].astype('float32')
        dx = (bruit(H, W, 3 * S) * 0.7 + bruit(H, W, S) * 0.3) * tremble * S; dy = (bruit(H, W, 3 * S) * 0.7 + bruit(H, W, S) * 0.3) * tremble * S
        ix, iy = np.clip(xx + dx, 0, W - 1).astype(int), np.clip(yy + dy, 0, H - 1).astype(int)
        rgb, a = np.asarray(s.im, float)[iy, ix], np.asarray(s.a)[iy, ix]
        n = int(contour * S) * 2 + 1; bord = np.asarray(Image.fromarray(a).filter(ImageFilter.MaxFilter(n)).filter(ImageFilter.GaussianBlur(S * 0.25)), float) / 255
        k = (a / 255.)[..., None]; rgb = rgb * k + np.array(ENCRE) * (1 - k)
        th, tw = TRAME.shape; ox, oy = rng.integers(0, 200), rng.integers(0, 100)
        t = np.asarray(Image.fromarray(np.tile(TRAME, (2, 2))[oy:oy + H * 2 // S + 2, ox:ox + W * 2 // S + 2].astype('float32'), 'F').resize((W, H), Image.BICUBIC))
        use = np.clip(bruit(H, W, 5 * S) * 0.035, -0.09, 0.09)  # l'encre a pris plus ou moins bien
        rgb = rgb * (1 + (t * grain + use)[..., None] * force)
        im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(bord * 1.6 - 0.3, 0, 1) * 255]).astype('uint8'), 'RGBA').resize((W // 2, H // 2), Image.LANCZOS)
        im.save(SORTIE + nom + '.webp', quality=90); return im

def police(nom, taille): return ImageFont.truetype(f'node_modules/@fontsource/{nom}-latin-400-normal.woff', int(taille * S))

def flacon():  # 60 × 128, posé en bas
    d = Dessin(60, 128); t = np.linspace(0, 1, 14); ep = lambda k: k * k * (3 - 2 * k)
    droite = [(37, 24), (37, 31)] + [(37 + 15 * ep(k), 31 + 17 * k) for k in t] + [(53, 118), (49, 125)]
    corps = d.poly([(60 - x, y) for x, y in droite][::-1] + droite); d.peindre(corps, '#C9C2A2', neuf=True)
    d.peindre(d.poly([(41, 20), (60, 20), (60, 128), (43, 128)]), '#9FA088'); d.peindre(d.poly([(48, 20), (60, 20), (60, 128), (49.5, 128)]), '#6E7A6C')
    d.peindre(d.poly([(0, 20), (12, 20), (12, 128), (0, 128)]), '#AFAE92')
    d.peindre(d.trait([(15.5, 54), (15, 118)], 3), '#EFE9D2'); d.peindre(d.trait([(26, 29), (25, 34), (18, 43)], 2.2), '#EFE9D2')
    d.peindre(d.poly([(0, 118), (60, 116), (60, 128), (0, 128)]), '#6E7A6C')
    # le bouchon verseur, rouge comme celui du bidon
    d.peindre(d.poly([(26, 3), (33.5, 3), (38, 20), (22, 20)]), '#D65F4B', neuf=True); d.peindre(d.boite(20, 18, 40, 25, 1.5), '#D65F4B', neuf=True)
    d.peindre(d.poly([(31, 2), (34, 2), (41, 20), (41, 25.4), (34, 25.4), (34, 18)]), '#9C3B2C'); d.peindre(d.trait([(27.2, 6), (25, 17)], 1.4), '#F0A08C')
    for x in (23.5, 27, 30.5): d.peindre(d.trait([(x, 20.5), (x, 23.5)], 0.7), '#9C3B2C')
    # l'étiquette de papier, un peu de travers, un coin décollé
    et = d.poly([(8, 60), (52, 58.5), (52.5, 96), (46, 99.5), (7.5, 100)]); d.peindre(et, '#E9DFC6'); d.peindre(d.poly([(45, 57), (54, 57), (54, 101), (46, 101)]), '#C4B896', et)
    d.peindre(d.poly([(46, 99.5), (52.5, 96), (46.6, 94.6)]), '#8C7C60'); d.peindre(d.boite(6, 62.6, 54, 64, 0), '#A93A28', et); d.peindre(d.boite(6, 94.4, 45, 95.8, 0), '#A93A28', et)
    def texte(tx, nom, taille, y, c):
        f = police(nom, taille); m = Image.new('L', d.im.size, 0); ImageDraw.Draw(m).text((29.5 * S, y * S), tx, font=f, fill=255, anchor='mm'); d.peindre(m.rotate(1.5, center=(30 * S, 80 * S)), c)
    texte('VINAIGRE', 'londrina-solid/files/londrina-solid', 12.2, 72.5, '#A93A28'); texte('blanc', 'caveat-brush/files/caveat-brush', 13, 85.5, '#12343D')
    return d.finir('flacon', 0.3)

def bac():  # 136 × 40 : un bac en plastique bleu, vu de face, givré
    d = Dessin(136, 40)
    d.peindre(d.poly([(7, 10), (129, 10), (123, 36), (119, 38), (17, 38), (13, 36)]), '#4F8D9B', neuf=True)
    d.peindre(d.poly([(0, 29), (136, 27), (136, 40), (0, 40)]), '#2F6473')
    for i in range(6):  # les alvéoles
        x = 14.5 + i * 18.4; d.peindre(d.poly([(x, 15), (x + 15, 15), (x + 13.5, 33), (x + 1.5, 33)]), '#3C7786'); d.peindre(d.poly([(x + 1.5, 16), (x + 5.5, 16), (x + 5.6, 31), (x + 2.6, 31)]), '#7FB7C0')
    d.peindre(d.boite(3, 5, 133, 13.5, 3), '#78B1BB', neuf=True); d.peindre(d.boite(3, 10, 133, 14, 1), '#4F8D9B'); d.peindre(d.trait([(8, 7.4), (84, 7.2)], 1.6), '#DDEBE4'); d.peindre(d.trait([(92, 7.2), (104, 7.4)], 1.4), '#DDEBE4')
    for x, w in ((19, 9), (52, 6), (81, 11), (116, 7)):  # le givre qui déborde, en petits paquets arrondis
        for k in np.linspace(-1, 1, 5): e = 2.1 + 1.6 * (1 - k * k) + rng.uniform(-.4, .4); d.peindre(d.rond(x + k * w, 6.2 + e * .6, e * 1.25, e), '#B9D3D0'); d.peindre(d.rond(x + k * w - .3, 5.4 + e * .5, e * 1.1, e * .85), '#EEF0E4')
    return d.finir('bac_glacons', 0.3)

def glacon(i):  # 34 × 34 : un cube arrondi de trois quarts, avec ses fêlures
    d = Dessin(34, 34); p = lambda x, y: (17 + x + rng.normal(0, 0.5), 17 + y + rng.normal(0, 0.5))
    h, hd, bd, b, bg, hg, c = p(1, -14), p(13, -8), p(12, 7), p(-1, 14), p(-13, 7), p(-12.5, -7.5), p(-1, -1.5)
    plein = d.poly([h, hd, bd, b, bg, hg]).filter(ImageFilter.GaussianBlur(2.6 * S)).point(lambda v: 255 if v > 112 else 0)
    d.peindre(plein, '#A9CFD3', neuf=True); d.peindre(d.poly([h, hd, c, hg]), '#DCEBE6'); d.peindre(d.poly([hd, (34, 17), bd, (34, 34), b, c]), '#6FA3B0')
    d.peindre(d.poly([c, (c[0] + 7, c[1] - 3.2), (c[0] + 5, c[1] + 11), (c[0] + .5, c[1] + 14)]), '#8DBBC4')  # le cœur, plus clair
    q = lambda a, b2, k: (a[0] + (b2[0] - a[0]) * k, a[1] + (b2[1] - a[1]) * k)
    for a, b2 in ((hg, c), (c, hd), (c, b)): d.peindre(d.trait([q(a, b2, .12), q(a, b2, .88)], 1.2), '#F6F2E4')
    f = [(-8, 1), (-6, 4), (-7.5, 8), (-4, 10)] if i % 2 else [(-9, 4), (-5.5, 3), (-4.5, 7), (-6, 10)]
    d.peindre(d.trait([(17 + x, 17 + y) for x, y in f], 0.8), '#F6F2E4'); d.peindre(d.trait([(20, 23), (23, 19), (22.4, 15)], 0.7), '#C5E0E0')
    for x, y, r in ((8.5, 14.5, 1.2), (11.5, 18.5, .8), (25, 14, 1), (21, 27, .7)): d.peindre(d.rond(x, y, r), '#EDF2E8')
    d.peindre(d.trait([(11, 7.6), (17, 5.2)], 1.3), '#FFFDF2')
    return d.finir(f'glacon_{i}', 0.25, 0.9)

def mousse(i):  # 120 × 64 : un paquet de bulles, plus haut au milieu, posé sur l'eau
    d = Dessin(120, 64); tas = []
    for _ in range(24):
        x = np.clip(rng.normal(60, 24), 15, 105); haut = 38 * (1 - ((x - 60) / 58) ** 2) ** 0.8
        y = 50 - rng.random() * haut * 0.85; r = rng.uniform(6, 10.5) + 6 * rng.random() ** 2 * (1 - abs(x - 60) / 60); tas.append((x, max(y, r + 3), min(r, 57 - y)))
    tas += [(x, 50, rng.uniform(5.5, 9)) for x in np.arange(13, 110, 12)]; tas.sort(key=lambda c: c[1] - c[2] * 0.3)
    for x, y, r in tas:
        bas = np.clip((y - 18) / 36, 0, 1); m = d.rond(x, y, r, r * 0.96); d.peindre(m, '#7C9CA0' if bas > .5 else '#93AEAF', neuf=True)  # le cerne, entre deux bulles
        n = d.rond(x, y, r - 0.75, r * 0.96 - 0.75); d.peindre(n, '#B5C8C4' if bas > .6 else '#C9D6CF', n)
        d.peindre(d.rond(x - r * .16, y - r * .2, r * .82), '#DEE1D4' if bas > .6 else '#EAE7D8', n)
        if r > 5: d.peindre(d.rond(x - r * .3, y - r * .36, r * .46), '#F8F4E6', n)
        if r > 8.5: d.peindre(d.trait([(x + r * .25, y + r * .62), (x + r * .55, y + r * .4), (x + r * .68, y + r * .1)], 1), '#F8F4E6', n)
    return d.finir(f'mousse_{i}', 0.28, 0.8, 0.4)

def tartre(i):  # 56 × 44 : une plaque de calcaire, craquelée et grenue
    d = Dessin(56, 44); n = 26; th = np.linspace(0, 2 * np.pi, n, endpoint=False); r = 1 + rng.normal(0, 0.11, n)
    forme = lambda k, dx=0, dy=0: [(28 + dx + np.cos(a) * 22 * k * q, 22 + dy + np.sin(a) * 16 * k * q) for a, q in zip(th, r)]
    d.peindre(d.poly(forme(1)), '#8E9A92', neuf=True); d.peindre(d.poly(forme(.93, -1, -1.2)), '#C3C6B6')
    r = r * (1 + rng.normal(0, .07, n)); d.peindre(d.poly(forme(.8, -1.6, -2.2)), '#DFDCCB'); r = r * (1 + rng.normal(0, .1, n)); d.peindre(d.poly(forme(.5, -4, -4)), '#F1ECDC')
    for _ in range(46):
        a, q = rng.random() * 6.28, rng.random() ** .5 * .88; x, y = 28 + np.cos(a) * 22 * q, 22 + np.sin(a) * 16 * q; e = rng.uniform(.5, 1.7)
        d.peindre(d.rond(x + .5, y + .5, e, e * .8), '#8E9A92'); d.peindre(d.rond(x, y, e * .85, e * .7), '#F6F2E4' if rng.random() < .65 else '#B9BFB0')
    for a in rng.random(4) * 6.28:  # les craquelures
        p = [(28 + np.cos(a) * 3, 22 + np.sin(a) * 2)]
        for k in range(4): a += rng.normal(0, .45); p.append((p[-1][0] + np.cos(a) * 4.6, p[-1][1] + np.sin(a) * 3.6))
        d.peindre(d.trait(p, .75), '#5F6E6A')
    return d.finir(f'tartre_{i}', 0.6, 0.3, 0.5)

def eponge():  # 168 × 92 : la mousse beige trouée, et son dos à récurer
    d = Dessin(168, 92); bord = d.boite(4, 4, 164, 88, 9); d.peindre(bord, '#B8A382', neuf=True)
    d.peindre(d.boite(0, 0, 158, 60, 12), '#C9B794'); d.peindre(d.poly([(8, 5), (150, 5), (140, 12), (16, 13), (10, 40), (5, 44)]), '#DCCDAA')
    for _ in range(170):  # les trous : une ombre, un fond noir, un rebord éclairé
        x, y = rng.uniform(7, 161), rng.uniform(7, 62); e = rng.choice([1, 1.5, 2.2, 3.4, 4.8], p=[.3, .28, .24, .13, .05]); f = e * rng.uniform(.6, .95)
        d.peindre(d.rond(x + .6, y + .9, e + .4, f + .4), '#E6D9B8'); d.peindre(d.rond(x, y, e, f), '#7A6548'); d.peindre(d.rond(x - e * .1, y - f * .15, e * .72, f * .66), '#43382B')
    vag = [(x, 65 + 1.3 * np.sin(x * .21) + rng.normal(0, .4)) for x in range(0, 170, 3)]
    dos = d.peindre(d.poly(vag + [(168, 92), (0, 92)]), '#2F5A55'); d.peindre(d.poly([(x, y + 13) for x, y in vag] + [(168, 92), (0, 92)]), '#1E4042', dos); d.peindre(d.trait(vag, 1.6), '#7A6548')
    for _ in range(260):  # les fibres du dos
        x, y, a = rng.uniform(4, 164), rng.uniform(68, 87), rng.uniform(-.9, .9); l = rng.uniform(1.5, 4.5); d.peindre(d.trait([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], .6), rng.choice(['#4F8078', '#16302F', '#6B9A8C']), dos)
    return d.finir('eponge', 0.45, 1.0)

def filet(nom, teintes):  # 40 × 160, se répète en hauteur : des bandes de papier qui ondulent
    W, H = 160, 640; y, x = np.mgrid[0:H, 0:W]; y = y / H * 2 * np.pi; x = (x + .5) / W * 2 - 1
    onde = lambda a: sum(a / k * np.sin(k * y + rng.uniform(0, 6.28)) for k in (1, 2, 3, 5, 9))
    rgb = np.zeros((H, W, 3)) + ENCRE; g, dr = .9 + onde(.035), .9 + onde(.035)
    for (lo, hi), c in zip([(1, 1), (.72, .5), (.45, .12), (.12, -.22)], teintes):  # du bord sombre vers le clair, décalé à gauche
        m = (x > -g * lo + onde(.07) * (lo < 1) + .06) & (x < dr * hi + onde(.07) * (hi < 1) - .06); rgb[m] = rvb(c)
    for _ in range(15):  # des éclats crème, effilés
        cx, cy, l, e = rng.uniform(-.62, .5), rng.uniform(0, 6.28), rng.uniform(.25, .8), rng.uniform(.03, .075); dy = (y - cy + np.pi) % (2 * np.pi) - np.pi
        rgb[(np.abs(dy) < l) & (np.abs(x - cx - .05 * np.sin(dy * 3)) < e * (1 - (dy / l) ** 2))] = rvb(teintes[-1] if rng.random() < .55 else teintes[1])
    t = np.asarray(Image.fromarray(TRAME[:80, :40].astype('float32'), 'F').resize((W, H // 2), Image.BICUBIC)); rgb *= 1 + np.vstack([t, t[::-1]])[..., None] * .45
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), ((x > -g) & (x < dr)) * 255.]).astype('uint8'), 'RGBA'); im.save(SORTIE + nom + '.webp', quality=90); return im

def eclat(i):  # 110 × 44 : la couronne d'éclaboussures au pied du filet (la ligne d'eau est à 34)
    d = Dessin(110, 44); n = 9
    for k in range(n):
        x = 14 + 82 * k / (n - 1) + rng.uniform(-3, 3); h = (9 + 17 * np.sin(np.pi * (k + .5) / n) ** .6) * rng.uniform(.5, .95); p = (x - 55) / 55 * 10; e = rng.uniform(4.5, 7)
        pts = lambda w: [(x - w, 37), (x - w * .5 + p * .4, 35 - h * .5), (x + p, 35 - h), (x + w * .5 + p * .4, 35 - h * .5), (x + w, 37)]
        d.peindre(d.poly(pts(e)), '#4E8B99', neuf=True); d.peindre(d.poly(pts(e * .55)), '#A9CFCF')
        if rng.random() < .75: gx, gy, r = min(max(x + p * 1.35, 5), 105), max(34 - h - rng.uniform(3, 6), 4), rng.uniform(1.4, 2.6); d.peindre(d.rond(gx, gy, r), '#6FA9B4', neuf=True); d.peindre(d.rond(gx - .4, gy - .4, r * .5), '#F1EBDA')
    d.peindre(d.rond(55, 37, 48, 5.5), '#8FBFC4', neuf=True); d.peindre(d.rond(55, 36, 40, 3.2), '#F1EBDA'); d.peindre(d.rond(55, 37.4, 34, 2.6), '#6FA9B4')
    return d.finir(f'eclat_{i}', .35, .8, .4)

def pince():  # la pince libre du homard, coupée en deux pour qu'elle s'ouvre et se ferme, avec son attache ronde
    src = Image.open('public/img/perso/homard_libre_pince.webp').convert('RGBA'); a = np.asarray(src.getchannel('A'), float) / 255; W, H = src.size
    def m(f): i = Image.new('L', (W * 4, H * 4), 0); f(ImageDraw.Draw(i)); return np.asarray(i.resize((W, H), Image.LANCZOS), float) / 255
    sc = lambda p: [(x * 4, y * 4) for x, y in p]
    doigt = m(lambda g: g.polygon(sc([(204, 258), (222, 262), (262, 290), (292, 330), (300, 372), (285, 448), (20, 448), (30, 400), (140, 312)]), fill=255))
    talon = m(lambda g: g.ellipse(sc([(205, 275), (315, 400)]), fill=255))  # reste sous le doigt : pas de trou quand il tourne
    def sauver(masque, nom, clou):
        i = src.copy(); g = ImageDraw.Draw(i)
        if clou: g.ellipse([240, 302, 268, 330], fill=(20, 17, 15, 255)); g.ellipse([243, 305, 265, 327], fill=(217, 203, 178, 255)); g.ellipse([251, 313, 257, 319], fill=(20, 17, 15, 255))
        i.putalpha(Image.fromarray((a * masque * 255).astype('uint8'))); i.save(SORTIE + nom + '.webp', quality=92); return i
    return [sauver(np.clip(1 - doigt + talon, 0, 1), 'pince_bras', False), sauver(doigt, 'pince_doigt', True)]

if __name__ == '__main__':
    ims = [flacon(), bac(), eponge()] + [glacon(i) for i in range(3)] + [mousse(i) for i in range(3)] + [tartre(i) for i in range(3)]
    ims += [filet('filet_eau', ['#2F6674', '#5E9CA8', '#A9CFCF', '#F1EBDA']), filet('filet_vinaigre', ['#A8955A', '#CDBD84', '#E6DBAC', '#FAF4DC'])] + [eclat(i) for i in range(3)] + pince()
    if len(sys.argv) > 1:  # une planche pour relire
        v = Image.new('RGB', (1500, 900), '#15323B'); x = y = 10; hm = 0
        for im in ims:
            if x + im.width > 1490: x, y, hm = 10, y + hm + 10, 0
            v.paste(im, (x, y), im); x += im.width + 12; hm = max(hm, im.height)
        v.crop((0, 0, 1500, min(900, y + hm + 10))).save(sys.argv[1])
