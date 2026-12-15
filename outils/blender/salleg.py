# Modélise le bac à graisse en 3D et l'exporte pour le jeu (public/3d/salleg.glb).
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P outils/blender/salleg.py
#
# Le mur de briques peint (public/img/sg/fond.webp) sert de mur du fond. Devant : le bac riveté à façade vitrée,
# l'arrivée d'eau avec ses deux vannes, la sortie à droite, la bonde. La croûte de graisse est faite par le jeu.
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from commun import *  # noqa: F401,F403

acier = mat('acier', '#7E8F8C', rugosite=0.35, metal=0.55)
rivet = mat('rivet', '#A9B5B2', rugosite=0.3, metal=0.6)
X0, X1, Y0, Y1 = X_(466), X_(1560), Y_(1038), Y_(432)
ZA, ZV = -1.3, 1.0

# --- Le bac : fond, arrière, côtés, façade vitrée, cadre riveté ---
boite('bac_fond', (X0, Y0 - 0.12, ZA), (X1, Y0, ZV), acier)
boite('bac_ar', (X0, Y0, ZA - 0.1), (X1, Y1, ZA), mat('bac_int', '#173A3C', rugosite=0.6))
for nom, x in (('bac_g', X0), ('bac_d', X1)):
    boite(nom, (x - 0.08, Y0, ZA), (x + 0.08, Y1, ZV), acier)
boite('bac_vitre', (X0, Y0, ZV), (X1, Y1, ZV + 0.04), mat('verre', '#9FC4C8', rugosite=0.05, alpha=0.1))
cadre, rivets = [], []
for (a, b) in [((X0 - 0.35, Y1 - 0.05), (X1 + 0.35, Y1 + 0.3)), ((X0 - 0.35, Y0 - 0.3), (X1 + 0.35, Y0 + 0.05)),
               ((X0 - 0.35, Y0 - 0.3), (X0 + 0.05, Y1 + 0.3)), ((X1 - 0.05, Y0 - 0.3), (X1 + 0.35, Y1 + 0.3))]:
    cadre.append(boite('c', (a[0], a[1], ZV), (b[0], b[1], ZV + 0.14), acier))
joindre('bac_cadre', cadre)
for i in range(24):
    x = X0 - 0.15 + i * (X1 - X0 + 0.3) / 23
    for y in (Y1 + 0.12, Y0 - 0.12):
        rivets.append(sphere('r', (x, y, ZV + 0.16), (0.07, 0.07, 0.05), rivet, seg=8))
for i in range(12):
    y = Y0 - 0.12 + i * (Y1 - Y0 + 0.24) / 11
    for x in (X0 - 0.15, X1 + 0.15):
        rivets.append(sphere('r', (x, y, ZV + 0.16), (0.07, 0.07, 0.05), rivet, seg=8))
joindre('rivets', rivets)
# La trappe de visite, boulonnée sur le dessus
boite('trappe', (X_(880), Y1 + 0.02, -0.9), (X_(1180), Y1 + 0.14, 0.6), acier, arrondi=0.03)
# La bonde, au fond, avec sa chaînette
bonde = [cylindre('bonde', (X_(1013), Y0, -0.2), (X_(1013), Y0 + 0.05, -0.2), 0.46, mat('noir', NOIR, rugosite=0.3, metal=0.4), 28)]
bonde.append(tube('chaine', [(X_(1013), Y0 + 0.1, -0.2), (X_(1023), Y0 + 0.6, -0.2), (X_(999), Y0 + 0.75, -0.2), (X_(1019), Y0 + 0.96, -0.2)], 0.025, rivet))
joindre('bonde', bonde)

# --- L'arrivée d'eau, en haut à gauche : deux vannes à volant ---
tuyau = mat('tuyau', '#8C9A97', rugosite=0.35, metal=0.5)
tube('arrivee', [(X_(150), Y_(-40), -1.6), (X_(150), Y_(390), -1.6), (X_(200), Y_(470), -1.2), (X_(330), Y_(480), -0.6), (X_(486), Y_(480), -0.2)], 0.26, tuyau)
cylindre('vannes_barre', (X_(150), Y_(252), -1.6), (X_(395), Y_(252), -1.6), 0.18, tuyau, 16)
for nom, (x, y), c in (('vanne_chaud', (232, 252), SAUMON), ('vanne_froid', (395, 252), '#3B8A8F')):
    m = mat(nom, c, rugosite=0.35)
    v = [cylindre(nom, (X_(x), Y_(y), -1.25), (X_(x), Y_(y), -1.15), 0.12, m, 16)]  # moyeu (origine)
    for k in range(5):  # rayons
        a = k * 2 * math.pi / 5
        v.append(cylindre('rayon', (X_(x), Y_(y), -1.2), (X_(x) + math.cos(a) * 0.48, Y_(y) + math.sin(a) * 0.48, -1.2), 0.04, m, 8))
    pts = [(X_(x) + math.cos(a) * 0.5, Y_(y) + math.sin(a) * 0.5, -1.2) for a in [i * 2 * math.pi / 24 for i in range(25)]]
    v.append(tube('jante', pts, 0.07, m))
    cylindre('axe', (X_(x), Y_(y), -1.6), (X_(x), Y_(y), -1.2), 0.08, tuyau, 12)
    joindre(nom, v)

# --- La sortie, à droite : un gros tuyau qui part vers la droite ---
tube('sortie', [(X_(1540), Y_(532), 0), (X_(1800), Y_(532), 0), (X_(2200), Y_(532), 0)], 0.62, tuyau)
cylindre('sortie_bride', (X_(1580), Y_(532), 0), (X_(1640), Y_(532), 0), 0.78, acier, 28)

exporter('g')
