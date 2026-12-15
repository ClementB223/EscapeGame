# Modélise la salle 2 (le bac du bar) en 3D, style lisse, et l'exporte pour le jeu.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P outils/blender/salle2.py
#
# Même repère que salle1.py (voir commun.py). L'eau du bac va de px x 262 à 1658 et de y 622 (surface)
# à 984 (fond) ; le poisson y nage dans le plan z = 0. L'eau elle-même est créée par le jeu (elle bouge).
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from commun import *  # noqa: F401,F403

# --- Le bac : un évier de bar en métal clair, façade vitrée pour voir dedans ---
XG, XD = X_(262), X_(1658)          # -6.98 .. 6.98
FOND, BORD = Y_(984), Y_(600)        # -4.44 .. -0.6
ZA, ZV = -2.2, 1.4                   # paroi arrière, vitre avant
E = 0.15                             # épaisseur des parois
metal = mat('metal', '#C9BCA5', rugosite=0.3, metal=0.45)
bois = mat('bois', PETROLE, rugosite=0.6)
dessus = mat('dessus', CREME, rugosite=0.45)
boite('bac_fond', (XG, FOND - E, ZA), (XD, FOND, ZV), metal)
boite('bac_arriere', (XG, FOND, ZA - E), (XD, BORD, ZA), metal)
for nom, x in (('bac_g', XG), ('bac_d', XD)):
    boite(nom, (x - E / 2, FOND, ZA), (x + E / 2, BORD, ZV), metal)
boite('vitre', (XG, FOND, ZV), (XD, BORD, ZV + 0.04), mat('verre', '#9FC4C8', rugosite=0.05, alpha=0.12))
boite('vitre_bord', (XG, BORD - 0.08, ZV), (XD, BORD, ZV + 0.1), metal)
# La bonde, sous le bouchon
cylindre('bonde', (X_(1480), FOND - 0.02, -0.42), (X_(1480), FOND + 0.01, -0.42), 0.7, mat('bonde', NOIR, rugosite=0.3, metal=0.5), 32)

# --- Le comptoir autour du bac ---
boite('comptoir_g', (-12, -6, -4.4), (XG - E / 2, BORD, ZV + 0.2), bois)
boite('comptoir_d', (XD + E / 2, -6, -4.4), (12, BORD, ZV + 0.2), bois)
boite('comptoir_bas', (XG, -6, ZV - 0.1), (XD, FOND - E, ZV + 0.2), bois)
boite('comptoir_arriere', (XG, -6, -4.4), (XD, -0.1, ZA - E), bois)
for nom, a, b in (('dessus_g', -12, XG), ('dessus_d', XD, 12)):
    boite(nom, (a, BORD, -4.4), (b, BORD + 0.12, ZV + 0.3), dessus, arrondi=0.03)
boite('dessus_arriere', (XG, -0.1, -4.4), (XD, 0.02, ZA - E), dessus, arrondi=0.03)

# --- Le rebord de gauche, au-dessus de l'eau, et la soucoupe de gros sel ---
boite('rebord', (X_(330), -0.35, -2.5), (X_(700), -0.23, -0.9), mat('rebord', BRIQUE, rugosite=0.5), arrondi=0.03)
soucoupe = cylindre('soucoupe', (X_(510), -0.23, -1.6), (X_(510), -0.11, -1.6), 1.2, mat('soucoupe', CREME, rugosite=0.25), 40)
sel = [sphere('s', (X_(510), -0.05, -1.6), (0.85, 0.35, 0.85), mat('sel', '#F4EEE2', rugosite=0.9), seg=20)]
for i in range(26):  # des grains, en tas
    a, r = random.uniform(0, 6.28), random.uniform(0, 0.75)
    sel.append(boite('g', (X_(510) + math.cos(a) * r - 0.06, 0.1 + random.uniform(-0.15, 0.12), -1.6 + math.sin(a) * r - 0.06),
                     (X_(510) + math.cos(a) * r + 0.06, 0.22 + random.uniform(-0.15, 0.12), -1.6 + math.sin(a) * r + 0.06), MATS['sel']))
joindre('sel_tas', sel)

# --- La planche, sur le comptoir du fond, et les deux verres à cocktail ---
boite('planche', (X_(759), 0.02, -3.9), (X_(1172), 0.12, -2.5), mat('planche', BRIQUE, rugosite=0.5), arrondi=0.02)
verre = mat('verre_cocktail', '#CFE3E3', rugosite=0.05, alpha=0.28)
def cocktail(nom, x, givre):
    z, y0 = -3.2, 0.12
    pied = cylindre(nom, (x, y0, z), (x, y0 + 0.05, z), 0.45, verre, 32)
    morceaux = [pied, cylindre('t', (x, y0, z), (x, y0 + 1.1, z), 0.05, verre, 12)]
    # La coupe : un cône à l'envers, ouvert en haut
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=40, radius1=0.05, radius2=0.78, depth=0.95)
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free()
    coupe = objet('c', me, verre); coupe.location = B(x, y0 + 1.58, z)
    liquide = bpy.data.meshes.new('l'); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=0.05, radius2=0.62, depth=0.72)
    bm.to_mesh(liquide); bm.free()
    l = objet('l', liquide, mat('cocktail', '#7FB3BA', rugosite=0.1, alpha=0.55)); l.location = B(x, y0 + 1.46, z)
    morceaux += [coupe, l, sphere('o', (x + 0.1, y0 + 1.45, z), (0.2, 0.17, 0.17), mat('olive', '#2E3A1E', rugosite=0.3)),
                 sphere('p', (x + 0.27, y0 + 1.47, z), (0.06, 0.06, 0.06), mat('rouge', SAUMON, rugosite=0.3))]
    if givre:  # le bord givré de sel
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=40, radius1=0.79, radius2=0.79, depth=0.08)
        me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free()
        g = objet('g', me, MATS['sel']); g.location = B(x, y0 + 2.02, z); morceaux.append(g)
    return joindre(nom, morceaux)
cocktail('verre_doux', X_(866), False)
cocktail('verre_sale', X_(1064), True)

# --- Au fond du bac : le bouchon, l'éponge, le parasol ---
PF = -0.9  # profondeur des cachettes : juste derrière le poisson
bouchon = [cylindre('bouchon', (X_(1480), FOND, -0.42), (X_(1480), FOND + 0.6, -0.42), 0.62, mat('bouchon', NOIR, rugosite=0.4), 32)]
bouchon.append(tube('anneau', [(X_(1480) - 0.25, FOND + 0.6, -0.42), (X_(1480), FOND + 1.0, -0.42), (X_(1480) + 0.25, FOND + 0.6, -0.42)], 0.06, metal))
joindre('bouchon', bouchon)
eponge = [boite('eponge', (X_(705), FOND, PF - 0.5), (X_(875), FOND + 0.85, PF + 0.5), mat('eponge', '#D9C27A', rugosite=0.95), arrondi=0.12)]
for i in range(14):  # les trous
    x, y = random.uniform(X_(715), X_(865)), random.uniform(FOND + 0.12, FOND + 0.75)
    eponge.append(sphere('t', (x, y, PF + 0.52), (0.07, 0.06, 0.03), mat('trou', '#5E4A1C', rugosite=1)))
joindre('eponge', eponge)
# Le parasol, couché : un mât et une toile à rayures
px_, py_ = X_(1060), FOND
parasol = [cylindre('mat', (px_ - 0.6, py_ + 0.08, PF), (px_ + 0.5, py_ + 1.2, PF), 0.04, mat('mat', CREME, rugosite=0.4))]
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=False, segments=12, radius1=0.85, radius2=0.02, depth=0.45)
me = bpy.data.meshes.new('toile'); bm.to_mesh(me); bm.free()
toile = objet('toile', me, mat('rayure_a', SAUMON, rugosite=0.5))
toile.data.materials.append(mat('rayure_b', CREME, rugosite=0.5))
for f in toile.data.polygons:
    c = f.center
    f.material_index = int((math.atan2(c.y, c.x) + math.pi) / (2 * math.pi) * 12) % 2
toile.location = B(px_ + 0.38, py_ + 1.05, PF)
toile.rotation_euler = (0, -0.75, 0)
parasol.append(toile)
joindre('parasol', parasol)

exporter(2)
