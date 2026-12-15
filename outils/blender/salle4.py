# Modélise la salle 4 (l'évier, vu de dessous) en 3D et l'exporte pour le jeu.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P outils/blender/salle4.py
#
# Le décor peint (public/img/s4/fond.webp : le placard sous l'évier, le seau, les bidons) sert de mur du fond.
# Devant : le plan de travail, la cuve de l'évier à façade vitrée, le robinet et son levier, la bonde.
# Le siphon (le tuyau à bosse) est créé par le jeu, pour que l'eau puisse y avancer.
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from commun import *  # noqa: F401,F403

inox = mat('inox', '#B9C4C2', rugosite=0.25, metal=0.6)
plan_ = mat('plan', '#2E3E44', rugosite=0.5)
bord = mat('bord', CREME, rugosite=0.45)

# --- Le plan de travail (px y 150..230), percé au-dessus de la cuve ---
Z0, Z1 = -2.0, 1.3
boite('plan_g', (X_(-100), Y_(235), Z0), (X_(330), Y_(150), Z1), plan_)
boite('plan_d', (X_(1270), Y_(235), Z0), (X_(2020), Y_(150), Z1), plan_)
boite('plan_ar', (X_(330), Y_(235), Z0), (X_(1270), Y_(150), -1.3), plan_)
boite('plan_av', (X_(330), Y_(235), 1.1), (X_(1270), Y_(150), Z1), plan_)
for nom, a, b in (('liseré_g', -100, 330), ('liseré_d', 1270, 2020)):
    boite(nom, (X_(a), Y_(160), Z1), (X_(b), Y_(140), Z1 + 0.08), bord)

# --- La cuve : px x 330..1270, fond à y 640 ; façade vitrée pour voir l'eau ---
XC0, XC1, YF, YH = X_(330), X_(1270), Y_(640), Y_(235)
ZA, ZV = -1.3, 1.1
boite('cuve_fond', (XC0, YF - 0.1, ZA), (XC1, YF, ZV), inox)
boite('cuve_ar', (XC0, YF, ZA - 0.08), (XC1, YH, ZA), inox)
for nom, x in (('cuve_g', XC0), ('cuve_d', XC1)):
    boite(nom, (x - 0.06, YF, ZA), (x + 0.06, YH, ZV), inox)
boite('cuve_vitre', (XC0, YF, ZV), (XC1, YH, ZV + 0.04), mat('verre', '#9FC4C8', rugosite=0.05, alpha=0.12))
# Le trop-plein, en haut à droite de la cuve
cylindre('trop_plein', (X_(1232), Y_(290), ZA + 0.02), (X_(1232), Y_(290), ZA + 0.06), 0.28, mat('trou', NOIR, rugosite=0.4), 24)
# La sortie de la bonde, au fond
cylindre('sortie', (X_(800), YF + 0.005, 0), (X_(800), YF + 0.02, 0), 0.36, mat('noir', NOIR, rugosite=0.3, metal=0.5), 32)

# --- La bonde et sa chaînette : origine au bouchon, elle monte quand on tire ---
bonde = [cylindre('bonde', (X_(800), YF, 0), (X_(800), YF + 0.22, 0), 0.4, mat('bouchon', '#2A2A2A', rugosite=0.4), 32)]
for i in range(16):  # la chaînette, en maillons
    y = YF + 0.22 + i * 0.15
    bonde.append(sphere('m', (X_(800), y + 0.07, 0), (0.05, 0.08, 0.025), inox, rot=(0, 0, (i % 2) * 1.57), seg=8))
bonde.append(sphere('anneau', (X_(800), YF + 2.75, 0), (0.12, 0.12, 0.04), inox, seg=12))
joindre('bonde', bonde)

# --- Le robinet : col de cygne posé sur le plan, à gauche ---
tube('robinet', [(X_(420), Y_(150), -0.6), (X_(430), Y_(60), -0.6), (X_(520), Y_(-30), -0.6), (X_(600), Y_(60), -0.6), (X_(600), Y_(300), -0.6)], 0.17, inox)
cylindre('robinet_pied', (X_(420), Y_(150), -0.6), (X_(420), Y_(110), -0.6), 0.32, inox, 24)
cylindre('robinet_bec', (X_(600), Y_(270), -0.6), (X_(600), Y_(310), -0.6), 0.2, mat('bec', '#7E8A8C', rugosite=0.3, metal=0.5), 20)
# Le levier : il pivote autour de son axe, sur le pied du robinet (origine)
boite('levier', (X_(260), Y_(115), -0.68), (X_(430), Y_(85), -0.52), mat('levier', SAUMON, rugosite=0.35), origine=(X_(420), Y_(100), -0.6), arrondi=0.04)
cylindre('levier_axe', (X_(420), Y_(100), -0.8), (X_(420), Y_(100), -0.4), 0.14, inox, 20)

# --- L'éponge, sur le plan ---
eponge = [boite('eponge', (X_(195), Y_(150), -0.9), (X_(355), Y_(95), -0.3), mat('eponge', '#C9B27A', rugosite=0.95), arrondi=0.08),
          boite('vert', (X_(195), Y_(108), -0.9), (X_(355), Y_(95), -0.3), mat('grattoir', '#4E6B4A', rugosite=0.95), arrondi=0.03)]
joindre('eponge', eponge)

exporter(4)
