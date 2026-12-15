# Modélise la fin (la mer) en 3D et l'exporte pour le jeu (public/3d/sallefin.glb).
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P outils/blender/sallefin.py
#
# Le paysage peint (public/img/sfin/mer.webp : le restaurant, la lune, le phare) reste loin derrière.
# Devant : le fond de sable, des rochers et des algues. La bouche du tuyau est celle du décor peint.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from commun import *  # noqa: F401,F403
random.seed(11)

SOL = Y_(990)
boite('sable', (-16, SOL - 1, -9), (16, SOL, 6), mat('sable', '#4E5A50', rugosite=0.95))
# Des rochers, et quelques galets
roche = mat('roche', '#2B3D42', rugosite=0.8)
for i, (x, z, r) in enumerate([(-7.5, -3, 1.3), (-5.8, -5, 0.9), (6.5, -4, 1.6), (8.4, -1.5, 1.0), (2.5, -6.5, 1.1), (-1.5, -7.5, 1.6)]):
    sphere(f'rocher_{i}', (x, SOL + r * 0.3, z), (r * 1.3, r * 0.75, r), roche, rot=(0, 0, random.uniform(0, 6)), seg=12)
galets = []
for i in range(60):
    x, z, r = random.uniform(-14, 14), random.uniform(-8, 4), random.uniform(0.08, 0.22)
    galets.append(sphere('g', (x, SOL + r * 0.3, z), (r, r * 0.6, r), mat('galet', '#5E6F70', rugosite=0.7), seg=8))
joindre('galets', galets)
# Les algues : des rubans hauts, qui ondulent (le jeu les fait bouger)
for i in range(14):
    x, z = random.choice([random.uniform(-13, -6), random.uniform(5, 13)]), random.uniform(-7, 1)
    h = random.uniform(1.5, 3.8)
    pts = [(x + math.sin(k * 1.3) * 0.25, SOL + k * h / 5, z) for k in range(6)]
    tube(f'algue_{i}', pts, 0.07, mat('algue' + str(i % 3), ['#2E5A4A', '#3E6B4F', BRIQUE][i % 3], rugosite=0.6))
exporter('fin')
