# Modélise la salle 1 (l'aquarium) en 3D, style lisse, et l'exporte pour le jeu.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P outils/blender/salle1.py
#
# Repère (celui du jeu, en Three.js) : x à droite, y en haut, z vers la caméra, en mètres.
# Le « plan de jeu » est le plan vertical z = 0 : un point (px, py) de l'ancienne image 2D 1920×1080
# y est posé en ((px - 960) / 100, -(py - 540) / 100). Le poisson nage dans ce plan, et les objets
# avec lesquels il interagit (tuyau, loquet) y sont aussi : le code du jeu garde ses coordonnées en px.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from commun import *  # noqa: F401,F403

# --- L'aquarium : x -9.6..9.6, y -5.4..5.4, z -4..3 ---
X, Y, Z0, Z1 = 9.6, 5.4, -4.0, 3.0
verre = mat('verre', '#9FC4C8', rugosite=0.05, alpha=0.1)
cadre = mat('cadre', NOIR, rugosite=0.35, metal=0.3)
boite('vitre_fond', (-X, -Y, Z0 - 0.05), (X, Y, Z0), verre)
for cote in (-1, 1):
    boite('vitre_' + ('g' if cote < 0 else 'd'), (cote * X - 0.02, -Y, Z0), (cote * X + 0.02, Y, Z1), verre)
# Les arêtes du cadre
aretes = []
for (x, y) in [(-X, -Y), (X, -Y), (-X, Y), (X, Y)]:
    aretes.append(cylindre('a', (x, y, Z0), (x, y, Z1), 0.12, cadre, 12))
for z in (Z0, Z1):
    for y in (-Y, Y):
        aretes.append(cylindre('a', (-X, y, z), (X, y, z), 0.12, cadre, 12))
    for x in (-X, X):
        aretes.append(cylindre('a', (x, -Y, z), (x, Y, z), 0.12, cadre, 12))
joindre('cadre', aretes)

# Le couvercle (px y 0..78) avec la trappe (px x 1180..1560) qui pivote sur son bord arrière
couv = mat('couvercle', PETROLE, rugosite=0.4)
yc0, yc1 = 5.4 - 0.78, 5.4
boite('couvercle_g', (-X, yc0, Z0), ((1180 - 960) / 100, yc1, Z1), couv)
boite('couvercle_d', ((1560 - 960) / 100, yc0, Z0), (X, yc1, Z1), couv)
boite('couvercle_arriere', ((1180 - 960) / 100, yc0, Z0), ((1560 - 960) / 100, yc1, -1.2), couv)
trappe = boite('trappe', ((1180 - 960) / 100 + 0.05, yc0 + 0.1, -1.2), ((1560 - 960) / 100 - 0.05, yc1 - 0.05, Z1),
               mat('trappe', SAUMON, rugosite=0.4), origine=((1370 - 960) / 100, yc1, -1.2), arrondi=0.05)

# --- Le loquet : une coupelle retournée sous le couvercle, et un bras à trois crans ---
PT = -0.28  # profondeur du tuyau, du loquet et des bulles (calque 7 du jeu 2D)
sphere('coupelle', ((1370 - 960) / 100, 5.4 - 1.95, PT), (0.62, 0.32, 0.62), mat('coupelle', CREME, rugosite=0.3))
loquet = boite('loquet', ((1300 - 960) / 100, 5.4 - 1.25, PT - 0.12), ((1500 - 960) / 100, 5.4 - 1.05, PT + 0.12),
               mat('loquet', BRIQUE, rugosite=0.35, metal=0.2), origine=((1300 - 960) / 100, 5.4 - 1.15, PT), arrondi=0.04)
for i in range(4):  # les crans, gravés sur le couvercle
    boite(f'cran_{i}', ((1290 - 960) / 100 + i * 0.12, 5.4 - 0.98, PT + 0.18), ((1290 - 960) / 100 + i * 0.12 + 0.06, 5.4 - 0.82, PT + 0.22), mat('cran', CREME))

# --- Le tuyau d'air : du haut de l'aquarium jusqu'à la pompe ; une version gonflée par-dessus ---
chemin = [(5.5, 6.0, PT), (5.5, 2.0, PT), (5.5, -2.2, PT), (5.2, -3.1, PT), (4.4, -3.2, PT)]
tube('tuyau', chemin, 0.16, mat('tuyau', CREME, rugosite=0.25))
tube('tuyau_gonfle', chemin, 0.42, mat('tuyau_gonfle', SAUMON, rugosite=0.25))
pompe = boite('pompe', ((1300 - 960) / 100, -(900 - 540) / 100, PT - 0.5), ((1440 - 960) / 100, -(960 - 540) / 100, PT + 0.5), mat('pompe', NOIR, rugosite=0.3), arrondi=0.12)
sphere('pompe_bouton', ((1370 - 960) / 100, -(890 - 540) / 100, PT), (0.14, 0.14, 0.14), mat('rouge', SAUMON, rugosite=0.3))

# --- Le sol : un socle de sable et des galets lisses ---
SOL = -3.9
boite('sable', (-X, -Y, Z0), (X, SOL, Z1), mat('sable', PETROLE, rugosite=0.9))
galets = {c: [] for c in (FONCE, EAU, BRIQUE, CREME)}
poids = [FONCE] * 8 + [EAU] * 3 + [BRIQUE] + [CREME]  # surtout sombres : le sol ne doit pas voler la vedette
for i in range(240):
    c = random.choice(poids)
    x, z, r = random.uniform(-X + 0.3, X - 0.3), random.uniform(Z0 + 0.3, Z1 - 0.2), random.uniform(0.1, 0.24)
    galets[c].append(sphere('g', (x, SOL + r * 0.35, z), (r, r * 0.55, r * random.uniform(0.7, 1.1)), mat('galet' + c, c, rugosite=0.5), rot=(0, 0, random.uniform(0, 6.28)), seg=10))
for c, objs in galets.items():
    joindre('galets_' + c.lstrip('#'), objs)

# --- La ruine antique (px x 89..471) : deux colonnes, une arche, des morceaux tombés ---
pierre, accent = mat('pierre', CREME, rugosite=0.7), mat('pierre_accent', SAUMON, rugosite=0.7)
ruine = []
for xp in (140, 410):
    x = (xp - 960) / 100
    ruine.append(cylindre('r', (x, SOL, -2.2), (x, SOL + 3.2, -2.2), 0.32, pierre))
    ruine.append(boite('r', (x - 0.45, SOL, -2.65), (x + 0.45, SOL + 0.3, -1.75), pierre))
    ruine.append(boite('r', (x - 0.45, SOL + 3.2, -2.65), (x + 0.45, SOL + 3.5, -1.75), accent))
bpy.ops.mesh.primitive_torus_add(major_radius=1.35, minor_radius=0.28, major_segments=32, minor_segments=12)
arche = bpy.context.object
arche.location = B((275 - 960) / 100, SOL + 3.5, -2.2); arche.rotation_euler = (math.pi / 2, 0, 0)
arche.data.materials.append(pierre)
bm = bmesh.new(); bm.from_mesh(arche.data)  # on ne garde que le demi-cercle du haut
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > 0.05], context='VERTS'); bm.to_mesh(arche.data); bm.free()
ruine.append(arche)
ruine.append(cylindre('r', ((80 - 960) / 100, SOL + 0.3, -0.8), ((260 - 960) / 100, SOL + 0.3, -0.5), 0.3, pierre))
ruine.append(boite('r', ((330 - 960) / 100, SOL, -1.0), ((420 - 960) / 100, SOL + 0.45, -0.4), accent, arrondi=0.05))
joindre('ruine', ruine)

# --- La plante en plastique (px x 1620..1900) : une tige et des feuilles allongées ---
tige_x, tige_z = (1760 - 960) / 100, -1.6
plante = [cylindre('p', (tige_x, SOL, tige_z), (tige_x, SOL + 7.4, tige_z), 0.08, mat('tige', BRIQUE))]
for i in range(16):
    h = SOL + 0.6 + i * 0.45
    angle = (i % 2 * 2 - 1) * random.uniform(0.5, 0.9)
    longueur = 1.4 - i * 0.04
    plante.append(sphere('p', (tige_x + math.sin(angle) * longueur * 0.55, h + longueur * 0.3, tige_z + random.uniform(-0.4, 0.4)),
                         (0.22, longueur * 0.6, 0.06), mat('feuille' + str(i % 2), SAUMON if i % 2 else BRIQUE, rugosite=0.35),
                         rot=(random.uniform(-0.3, 0.3), 0, -angle)))
joindre('plante', plante)

# --- La surface de l'eau, juste sous le couvercle ---
boite('surface', (-X + 0.05, 4.32, Z0), (X - 0.05, 4.36, Z1), mat('surface', '#7FB3BA', rugosite=0.1, alpha=0.35))

exporter(1)
