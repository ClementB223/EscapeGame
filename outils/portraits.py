# Assemble les portraits de la boîte de dialogue à partir des vrais dessins des personnages.
# Une colonne par personnage ; en haut bouche fermée, en bas il parle.
#   python outils/portraits.py   →   public/img/perso/portraits.webp
from PIL import Image, ImageDraw
import json, os
R = os.path.join(os.path.dirname(__file__), '..', 'public', 'img')
W, H = 240, 224
persos = json.load(open(os.path.join(R, 'perso', 'pantins.json'), encoding='utf8'))

def pantin(nom, montre=()):  # le pantin entier, à deux fois sa taille de jeu
    p = persos[nom]; toile = Image.new('RGBA', (round(p['w'] * 2), round(p['h'] * 2)))
    for q in sorted(p['pieces'], key=lambda q: q['z']):
        if q['cache'] and q['nom'] not in montre: continue
        im = Image.open(os.path.join(R, 'perso', q['fichier'].replace('.png', '.webp'))).convert('RGBA')
        toile.alpha_composite(im.resize((round(q['w'] * 2), round(q['h'] * 2)), Image.LANCZOS), (round(q['x'] * 2), round(q['y'] * 2)))
    return toile

def cadrer(im, x, y, w, miroir=False):  # un morceau de largeur w (px du pantin), aux proportions de la case
    c = Image.new('RGBA', (round(w * 2), round(w * 2 * H / W))); c.paste(im, (round(-x * 2), round(-y * 2)))
    return (c.transpose(Image.FLIP_LEFT_RIGHT) if miroir else c).resize((W, H), Image.LANCZOS)

def poisson(parle):
    im = pantin('poisson')
    if parle:
        g = im.resize((im.width * 4, im.height * 4), Image.LANCZOS); d = ImageDraw.Draw(g)  # agrandi, pour un trait lisse
        d.ellipse((1964, 508, 2046, 596), fill='#14110F'); d.ellipse((1980, 552, 2032, 592), fill='#E9705C')
        im = g.resize(im.size, Image.LANCZOS)
    return cadrer(im, 160, 2, 104)
homard = lambda parle: cadrer(pantin('homard', ['bouche'] if parle else []), 208, 92, 186, True)
chef = lambda parle: cadrer(pantin('chef'), 73, 13 + (2 if parle else 0), 96)
def crevette(parle):
    im = Image.open(os.path.join(R, 's6', 'crevette.webp')).convert('RGBA'); im = im.crop(im.getbbox()).transpose(Image.FLIP_LEFT_RIGHT); im = im.resize((W - 34, round(im.height * (W - 34) / im.width)), Image.LANCZOS)
    im = im.rotate(5 if parle else 0, Image.BICUBIC, expand=True) if parle else im
    c = Image.new('RGBA', (W, H)); c.alpha_composite(im, ((W - im.width) // 2, max(0, (H - im.height) // 2))); return c

P = [poisson, homard, chef, crevette]
planche = Image.new('RGBA', (W * len(P), H * 2))
for i, f in enumerate(P):
    for o in (0, 1): planche.paste(f(o), (i * W, o * H))
planche.save(os.path.join(R, 'perso', 'portraits.webp'), quality=88, method=6)
