# Modélise la salle 6 (la dernière vanne) en 3D et l'exporte pour le jeu.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P outils/blender/salle6.py
#
# Le mur de briques peint (public/img/s6/fond.webp) sert de fond. Devant : le panneau riveté et ses trois hublots
# (les roues : leurs symboles sont posés par le jeu), le boîtier du levier et sa poignée, le cadre du filtre.
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from commun import *  # noqa: F401,F403

acier = mat('acier', '#4F6A70', rugosite=0.4, metal=0.45)
fonce = mat('fonce', '#203136', rugosite=0.5, metal=0.3)
rivet = mat('rivet', '#A9B5B2', rugosite=0.3, metal=0.6)
rouge = mat('rouge', SAUMON, rugosite=0.35)
ZP = -1.3  # face avant du panneau

def anneau(nom, cx, cy, z, r, epais, m, seg=48):
    pts = [(cx + math.cos(a) * r, cy + math.sin(a) * r, z) for a in [i * 2 * math.pi / seg for i in range(seg + 1)]]
    return tube(nom, pts, epais, m)

# --- Le panneau : px x 180..1740, y 200..730 ---
boite('panneau', (X_(180), Y_(730), -2.4), (X_(1740), Y_(200), ZP), acier, arrondi=0.12)
rivets = []
for i in range(20):
    x = X_(220) + i * (X_(1700) - X_(220)) / 19
    for y in (Y_(235), Y_(695)):
        rivets.append(sphere('r', (x, y, ZP + 0.02), (0.07, 0.07, 0.05), rivet, seg=8))
joindre('rivets', rivets)
for i, x in enumerate((480, 960, 1440)):
    cx, cy = X_(x), Y_(470)
    cylindre(f'creux_{i}', (cx, cy, ZP - 0.25), (cx, cy, ZP + 0.01), 1.78, fonce, 48)
    anneau(f'hublot_{i}', cx, cy, ZP + 0.08, 1.85, 0.16, acier)
    anneau(f'liseré_{i}', cx, cy, ZP + 0.12, 1.66, 0.05, rouge)
    vis = []
    for k in range(10):
        a = k * 2 * math.pi / 10
        vis.append(sphere('v', (cx + math.cos(a) * 2.08, cy + math.sin(a) * 2.08, ZP + 0.03), (0.08, 0.08, 0.05), rivet, seg=8))
    joindre(f'vis_{i}', vis)

# --- Le boîtier du levier, sous le panneau : px x 800..1120, y 700..1060 ---
boite('boitier', (X_(800), Y_(1060), -2.4), (X_(1120), Y_(700), -1.25), acier, arrondi=0.1)
boite('fente', (X_(925), Y_(1030), -1.26), (X_(995), Y_(760), -1.2), mat('noir', NOIR, rugosite=0.5))
# La poignée : origine au milieu, elle descend quand on tire
poignee = [cylindre('levier', (X_(835), Y_(745), -0.8), (X_(1085), Y_(745), -0.8), 0.33, rouge, 32),
           cylindre('tige', (X_(960), Y_(745), -1.25), (X_(960), Y_(745), -0.8), 0.12, rivet, 16)]
joindre('levier', poignee)

# --- Le filtre, en bas à droite : px (1640, 880), r 118 ---
FX, FY = X_(1640), Y_(880)
anneau('filtre_cadre', FX, FY, -0.5, 1.32, 0.16, fonce)
anneau('filtre_bord', FX, FY, -0.42, 1.18, 0.05, mat('creme', CREME, rugosite=0.4))
cylindre('filtre_fond', (FX, FY, -1.3), (FX, FY, -1.25), 1.4, fonce, 40)

# --- Les tuyaux qui partent du panneau, sur les côtés ---
tuyau = mat('tuyau', '#5F7A80', rugosite=0.35, metal=0.5)
for y in (380, 560):
    tube(f'tuyau_g_{y}', [(X_(-200), Y_(y), -1.85), (X_(190), Y_(y), -1.85)], 0.3, tuyau)
    tube(f'tuyau_d_{y}', [(X_(1730), Y_(y), -1.85), (X_(2200), Y_(y), -1.85)], 0.3, tuyau)
for x in (480, 960, 1440):
    tube(f'tuyau_h_{x}', [(X_(x), Y_(200), -1.85), (X_(x), Y_(-200), -1.85)], 0.32, tuyau)

exporter(6)
