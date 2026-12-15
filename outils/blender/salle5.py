# Modélise la salle 5 (le collecteur, dans le noir) en 3D et l'exporte pour le jeu.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P outils/blender/salle5.py
#
# Le mur peint (public/img/s5/fond.webp) sert de fond. Devant : trois gros conduits qui partent vers la droite.
# Celui du haut finit sur une grille, celui du milieu sur un mur de briques, celui du bas donne sur la mer.
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from commun import *  # noqa: F401,F403

ZC, R = -0.8, 1.15  # axe des conduits (profondeur) et rayon
acier = mat('acier', '#33484D', rugosite=0.45, metal=0.4)
rivet = mat('rivet', '#6F8287', rugosite=0.35, metal=0.5)

def conduit(nom, x, y, bout):
    """Un conduit ouvert, de la bouche (px x, y) jusqu'au bord droit de la scène."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=40, radius1=R, radius2=R, depth=1)
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
    o = objet(nom, me, acier)
    longueur = (2600 - x) / 100
    o.scale = (1, 1, longueur)
    o.location = B(X_(x) + longueur / 2, Y_(y), ZC)
    o.rotation_euler = (0, math.pi / 2, 0)
    o.data.materials[0].use_backface_culling = False
    # La bride de la bouche, rivetée
    bride = [cylindre(nom + '_bride', (X_(x) - 0.12, Y_(y), ZC), (X_(x) + 0.12, Y_(y), ZC), R + 0.22, rivet, 40)]
    for k in range(12):
        a = k * 2 * math.pi / 12
        bride.append(sphere('r', (X_(x) - 0.14, Y_(y) + math.sin(a) * (R + 0.1), ZC + math.cos(a) * (R + 0.1)), (0.05, 0.06, 0.06), mat('rivet_clair', '#A9B5B2', metal=0.6), seg=8))
    joindre(nom + '_bride', bride)
    # Des colliers tous les deux mètres
    for k in range(1, 6):
        cx = X_(x) + k * 2.2
        if cx > X_(2000):
            break
        cylindre(f'{nom}_collier_{k}', (cx - 0.08, Y_(y), ZC), (cx + 0.08, Y_(y), ZC), R + 0.08, rivet, 40)
    return o

conduit('conduit_haut', 1050, 230, 1600)
conduit('conduit_milieu', 1120, 540, 1500)
conduit('conduit_bas', 1050, 860, 1920)

# Le fond du conduit du haut : une grille
grille = []
for k in range(9):
    z = ZC - R + 0.2 + k * (2 * R - 0.4) / 8
    grille.append(cylindre('g', (X_(1600), Y_(230) - R, z), (X_(1600), Y_(230) + R, z), 0.05, rivet, 8))
joindre('grille', grille)
# Le fond du conduit du milieu : un mur de briques
briques = mat('briques', BRIQUE, rugosite=0.8)
mur = []
for i, y in enumerate([Y_(540) - R + 0.15 + j * 0.36 for j in range(7)]):
    for k in range(7):
        z = ZC - R + (k + 0.5 * (i % 2)) * 0.36
        if (y - Y_(540)) ** 2 + (z - ZC) ** 2 < (R - 0.1) ** 2:
            mur.append(boite('b', (X_(1500), y - 0.16, z - 0.16), (X_(1520), y + 0.16, z + 0.16), briques, arrondi=0.02))
joindre('mur', mur)

exporter(5)
