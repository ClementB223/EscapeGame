# Dessine la main du chef qui plonge dans l'aquarium (salle 1), dans le style de son pantin :
# silhouette noire en papier, liseré corail, poignet à deux bandes.
#   python outils/main_chef.py [apercu.png]   →   public/img/s1/main_{bras,doigt,bout}.webp
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import math, os, random, sys
S = 1.5; A = 3            # px d'image par px de jeu ; suréchantillonnage
NOIR, CORAIL, OMBRE = (23, 19, 18), (226, 106, 85), (176, 72, 58)
R = os.path.join(os.path.dirname(__file__), '..', 'public', 'img', 's1')
random.seed(7)

def courbe(pts, n=60):  # Catmull-Rom sur (x, y, rayon)
    p = [pts[0]] + pts + [pts[-1]]; s = []
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            s.append([0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(*p[i - 1:i + 3])])
    return s + [pts[-1]]

class Feuille:
    def __init__(f, w, h): f.w, f.h, f.k = w, h, S * A; f.im = Image.new('RGBA', (round(w * f.k), round(h * f.k)))
    def masque(f, formes, dx=0, dy=0):
        m = Image.new('L', f.im.size); d = ImageDraw.Draw(m); k = f.k
        for pts in formes:
            for x, y, r in courbe(pts): d.ellipse([(x + dx - r) * k, (y + dy - r) * k, (x + dx + r) * k, (y + dy + r) * k], fill=255)
        return m
    def papier(f, formes, coul=NOIR, lisere=CORAIL, dx=7, dy=3):
        if lisere: f.im.paste(lisere, (0, 0), f.masque(formes, dx, dy))
        f.im.paste(coul, (0, 0), f.masque(formes))
    def trait(f, pts, ep=3, coul=CORAIL):  # un coup de gouge : fin aux deux bouts
        d = ImageDraw.Draw(f.im); c = courbe([(*p, 1) for p in pts])
        for i, (x, y, _) in enumerate(c):
            r = ep / 2 * math.sin(math.pi * (i + 1) / (len(c) + 1)) ** 0.6; d.ellipse([(x - r) * f.k, (y - r) * f.k, (x + r) * f.k, (y + r) * f.k], fill=coul)
    def rendre(f):
        im = f.im.resize((round(f.w * S), round(f.h * S)), Image.LANCZOS)
        g = Image.effect_noise(im.size, 26).filter(ImageFilter.GaussianBlur(0.6)).point(lambda v: max(0, min(255, (v - 128) // 2 + 128)))
        rgb = ImageChops.overlay(im.convert('RGB'), Image.merge('RGB', [g] * 3)); rgb.putalpha(im.getchannel('A')); return rgb

# Le bras : manche, poignet à deux bandes, avant-bras, paume. La paume est centrée en (150, 1150).
def bras():
    f = Feuille(300, 1250)
    f.papier([[(150, 20, 96), (158, 300, 100), (150, 560, 84), (152, 700, 80)]])
    for x, y in [(96, 250), (112, 470)]: f.trait([(x, y), (x + 22, y + 60), (x + 16, y + 130)], 5)
    f.trait([(214, 380), (200, 470), (206, 560)], 5)
    f.papier([[(150, 780, 56), (147, 900, 50), (149, 1030, 41), (150, 1090, 47), (150, 1150, 72)], [(112, 1135, 34), (104, 1170, 36)], [(190, 1140, 36), (200, 1172, 34)]])
    f.trait([(128, 850), (120, 930), (130, 1010)], 4); f.trait([(168, 1085), (176, 1125), (172, 1165)], 4); f.trait([(142, 1095), (143, 1130), (138, 1170)], 4)
    d = ImageDraw.Draw(f.im); k = f.k  # le revers de la manche
    def bande(y0, y1, e, c): d.polygon([(x * k, y * k) for x, y in [(150 - e, y0), (150, y0 + 9), (150 + e, y0 - 2), (150 + e - 3, y1 - 2), (150, y1 + 11), (150 - e + 3, y1)]], fill=c)
    bande(708, 806, 92, OMBRE); bande(704, 798, 92, CORAIL); bande(744, 756, 91, NOIR)
    return f.rendre()

def doigt():  # première phalange, articulation en (45, 40), vers le bas
    f = Feuille(96, 160); f.papier([[(45, 40, 30), (46, 80, 26), (44, 118, 25)]], dx=6); f.trait([(36, 98), (45, 103), (54, 99)], 4); return f.rendre()
def bout():   # le bout du doigt, articulation en (40, 32)
    f = Feuille(84, 150); f.papier([[(40, 32, 25), (39, 72, 21), (34, 108, 14), (31, 122, 9)]], dx=6); f.trait([(26, 84), (25, 98), (27, 110)], 4); return f.rendre()

# Articulation : mêmes valeurs que DOIGTS dans src/main_chef.js (base x, y ; échelle ; angles ouvert → fermé des deux phalanges).
DOIGTS = [(62, -92, .95, -66, 10, 26, 44), (34, -68, 1.1, -40, 14, 20, 52), (-2, -62, 1.06, -10, 18, 12, 62), (-66, -96, 1.0, 62, -6, -24, -54)]
def apercu(p, grip):
    k = S; T = Image.new('RGBA', (900, 1100), (40, 84, 94)); cx, cy = 450, 800
    def coller(im, pivot, pos, deg, e=1):
        g = Image.new('RGBA', T.size); i = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
        g.alpha_composite(i, (round(pos[0] - pivot[0] * k * e), max(0, round(pos[1] - pivot[1] * k * e))), (0, max(0, -round(pos[1] - pivot[1] * k * e)))); T.alpha_composite(g.rotate(-deg, Image.BICUBIC, center=pos))
    def un(q):
        x, y, e, a0, a1, b0, b1 = q; a, b = a0 + (a1 - a0) * grip, b0 + (b1 - b0) * grip; pos = (cx + x * k, cy + y * k); r = math.radians(a); L = 80 * e * k
        coller(p['bout'], (40, 32), (pos[0] - math.sin(r) * L, pos[1] + math.cos(r) * L), a + b, e); coller(p['doigt'], (45, 40), pos, a, e)
    un(DOIGTS[3]); un(DOIGTS[0]); coller(p['bras'], (150, 1150), (cx, cy - 120 * k), 0); un(DOIGTS[1]); un(DOIGTS[2]); return T

p = {'bras': bras(), 'doigt': doigt(), 'bout': bout()}
for n, im in p.items(): im.save(os.path.join(R, f'main_{n}.webp'), quality=88, method=6)
if len(sys.argv) > 1:
    v = Image.new('RGB', (2700, 1100))
    for i, g in enumerate((0, .55, 1)): v.paste(apercu(p, g).convert('RGB'), (900 * i, 0))
    v.resize((1350, 550)).save(sys.argv[1])
