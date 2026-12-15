# Modélise la salle 3 (la cuisine) en 3D et l'exporte pour le jeu.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P outils/blender/salle3.py
#
# Le décor peint (public/img/s3/fond.webp) sert de mur du fond, à z = -2.4. Devant lui : la cuisinière,
# la hotte, les poêles, la barre à tickets ; au premier plan, le bac du poisson, la rigole et l'évier.
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from commun import *  # noqa: F401,F403

MUR = -2.4
inox = mat('inox', '#B9C4C2', rugosite=0.28, metal=0.6)
fonte = mat('fonte', '#1E2A2E', rugosite=0.45, metal=0.3)
emaille = mat('emaille', PETROLE, rugosite=0.4)
noir = mat('noir', NOIR, rugosite=0.5)

# --- La cuisinière : px x 760..1490, dessus à y 700 ---
ZC0, ZC1 = MUR, -0.2
boite('cuisiniere', (X_(760), Y_(985), ZC0), (X_(1490), Y_(712), ZC1), emaille, arrondi=0.04)
boite('plaque', (X_(770), Y_(712), ZC0 + 0.1), (X_(1480), Y_(700), ZC1 - 0.05), mat('plaque', '#2A1A16', rugosite=0.35, metal=0.4))
boite('plaque_bord', (X_(760), Y_(712), ZC1 - 0.12), (X_(1490), Y_(690), ZC1), mat('liseré', BRIQUE, rugosite=0.4))
boutons = []
for i in range(9):
    x = X_(805 + i * 80)
    boutons.append(cylindre('b', (x, Y_(770), ZC1), (x, Y_(770), ZC1 + 0.16), 0.17, noir, 20))
joindre('boutons', boutons)
for x0, x1 in ((800, 1110), (1140, 1450)):  # les portes du four
    boite('porte', (X_(x0), Y_(960), ZC1), (X_(x1), Y_(820), ZC1 + 0.03), fonte, arrondi=0.02)
    boite('vitre_four', (X_(x0 + 30), Y_(940), ZC1 + 0.03), (X_(x1 - 30), Y_(850), ZC1 + 0.05), mat('vitre_four', '#0B1418', rugosite=0.1))
    cylindre('poignee', (X_(x0 + 20), Y_(838), ZC1 + 0.14), (X_(x1 - 20), Y_(838), ZC1 + 0.14), 0.05, inox, 12)

# --- La hotte, au-dessus ---
hotte = boite('hotte', (X_(710), Y_(195), MUR), (X_(1510), Y_(130), -0.6), fonte, arrondi=0.03)
boite('hotte_haut', (X_(880), Y_(130), MUR), (X_(1340), Y_(-40), -1.5), fonte)
boite('hotte_grille', (X_(740), Y_(200), -1.6), (X_(1480), Y_(194), -0.7), mat('grille', '#4A5558', rugosite=0.6, metal=0.4))

# --- Les poêles suspendues, à gauche ---
cylindre('barre_poeles', (X_(320), Y_(115), MUR + 0.25), (X_(650), Y_(115), MUR + 0.25), 0.05, inox, 12)
for nom, x, y, r in (('poele_1', 390, 285, 0.68), ('poele_2', 565, 300, 0.52)):
    p = [cylindre(nom, (X_(x), Y_(y), MUR + 0.2), (X_(x), Y_(y), MUR + 0.3), r, fonte, 32),
         cylindre('m', (X_(x), Y_(y) + r, MUR + 0.25), (X_(x), Y_(115), MUR + 0.25), 0.05, fonte, 10)]
    joindre(nom, p)

# --- La barre à tickets ---
cylindre('barre_tickets', (X_(860), Y_(290), -2.0), (X_(1420), Y_(290), -2.0), 0.06, inox, 12)
for x in (955, 1080, 1192, 1320):  # les pinces
    boite('pince', (X_(x) - 0.12, Y_(305), -2.02), (X_(x) + 0.12, Y_(280), -1.93), mat('pince', '#7E8A8C', rugosite=0.3, metal=0.5))
boite('pince_7', (X_(1320) - 0.13, Y_(306), -1.93), (X_(1320) + 0.13, Y_(279), -1.9), mat('rouge', SAUMON, rugosite=0.3))

# --- La casserole, sur la plaque ---
casserole = [cylindre('casserole', (X_(843), Y_(700), -1.1), (X_(843), Y_(610), -1.1), 0.85, inox, 40),
             cylindre('m', (X_(843) + 0.85, Y_(630), -1.1), (X_(843) + 1.5, Y_(630), -1.1), 0.07, noir, 10),
             cylindre('e', (X_(843), Y_(612), -1.1), (X_(843), Y_(608), -1.1), 0.78, mat('bouillon', '#C9BCA5', rugosite=0.2), 40)]
joindre('casserole', casserole)

# --- Le bac du poisson, à gauche, devant : verre et cadre ---
XB0, XB1, YB0, YB1 = X_(140), X_(680), Y_(1013), Y_(660)
ZB0, ZB1 = -1.0, 1.0
verre = mat('verre', '#9FC4C8', rugosite=0.05, alpha=0.12)
boite('bac_fond', (XB0, YB0 - 0.1, ZB0), (XB1, YB0, ZB1), fonte)
boite('bac_arriere', (XB0, YB0, ZB0 - 0.05), (XB1, YB1, ZB0), verre)
boite('bac_vitre', (XB0, YB0, ZB1), (XB1, YB1, ZB1 + 0.05), verre)
cadre = []
for x in (XB0, XB1):
    for z in (ZB0, ZB1):
        cadre.append(boite('c', (x - 0.08, YB0, z - 0.08), (x + 0.08, YB1, z + 0.08), inox))
for y in (YB0, YB1):
    for z in (ZB0, ZB1):
        cadre.append(boite('c', (XB0, y - 0.06, z - 0.06), (XB1, y + 0.06, z + 0.06), inox))
    for x in (XB0, XB1):
        cadre.append(boite('c', (x - 0.06, y - 0.06, ZB0), (x + 0.06, y + 0.06, ZB1), inox))
joindre('bac_cadre', cadre)
boite('bac_pied', (XB0 + 0.2, Y_(1080) - 1, ZB0 + 0.2), (XB1 - 0.2, YB0 - 0.1, ZB1 - 0.2), fonte)

# --- La rigole : une gouttière inclinée, du bac à l'évier ---
rigole = []
for z in (-0.35, 0.35):
    rigole.append(boite('r', (X_(690), Y_(935), z - 0.04), (X_(1520), Y_(895), z + 0.04), inox))
rigole.append(boite('r', (X_(690), Y_(945), -0.35), (X_(1520), Y_(935), 0.35), inox))
r = joindre('rigole', rigole)
r.rotation_euler = (0, math.radians(2.2), 0)  # elle descend vers l'évier

# --- L'évier, à droite ---
XE0, XE1, YE = X_(1500), X_(1905), Y_(880)
boite('evier_meuble', (XE0, Y_(1080) - 1, -1.1), (XE1, YE - 0.6, 1.1), inox, arrondi=0.04)
for nom, a, b in (('evier_g', (XE0, YE - 0.6, -1.1), (XE0 + 0.12, YE, 1.1)), ('evier_d', (XE1 - 0.12, YE - 0.6, -1.1), (XE1, YE, 1.1)),
                  ('evier_av', (XE0, YE - 0.6, 0.98), (XE1, YE, 1.1)), ('evier_ar', (XE0, YE - 0.6, -1.1), (XE1, YE + 0.4, -0.98))):
    boite(nom, a, b, inox)
tube('robinet', [(X_(1780), YE + 0.4, -1.0), (X_(1780), YE + 1.6, -1.0), (X_(1730), YE + 1.95, -0.7), (X_(1660), YE + 1.6, -0.45)], 0.08, inox)

exporter(3)
