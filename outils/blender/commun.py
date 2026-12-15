# Outils partagés par les scripts de modélisation des salles (salle1.py, salle2.py…).
# Repère (celui du jeu, en Three.js) : x à droite, y en haut, z vers la caméra, en mètres.
# Le « plan de jeu » est le plan vertical z = 0 : un point (px, py) de l'ancienne image 2D 1920×1080
# y est posé en ((px - 960) / 100, -(py - 540) / 100).
import bpy, bmesh, math, os, random
from mathutils import Vector

RACINE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)

# --- Palette (celle de src/style.css) ---
def hexa(h, a=1.0):
    h = h.lstrip('#')
    lin = lambda c: (c / 255) / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4
    return (*[lin(int(h[i:i + 2], 16)) for i in (0, 2, 4)], a)

MATS = {}
def mat(nom, couleur, rugosite=0.55, alpha=1.0, metal=0.0):
    if nom in MATS:
        return MATS[nom]
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = hexa(couleur)
    p.inputs['Roughness'].default_value = rugosite
    p.inputs['Metallic'].default_value = metal
    p.inputs['Alpha'].default_value = alpha
    if alpha < 1:
        m.surface_render_method = 'BLENDED'
    MATS[nom] = m
    return m

NOIR, CREME, SAUMON, BRIQUE, PETROLE, EAU, FONCE = '#14110F', '#EADFCB', '#E9705C', '#A93A28', '#12343D', '#3B7480', '#0B2229'

# --- Repère du jeu → Blender (Blender a Z en haut ; le glTF fait la conversion inverse) ---
def B(x, y, z):
    return Vector((x, -z, y))
def px(x, y, z=0.0):
    """Un point de l'ancienne image 2D, posé à la profondeur z."""
    return B((x - 960) / 100, -(y - 540) / 100, z)

def objet(nom, mesh, materiau, lisse=True):
    o = bpy.data.objects.new(nom, mesh)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(materiau)
    if lisse:
        for f in o.data.polygons:
            f.use_smooth = True
    return o

def boite(nom, mini, maxi, materiau, origine=None, arrondi=0.0):
    """Boîte entre deux coins (repère du jeu). origine : point de pivot (repère du jeu), par défaut le centre."""
    a, b = B(*mini), B(*maxi)
    lo = Vector([min(a[i], b[i]) for i in range(3)]); hi = Vector([max(a[i], b[i]) for i in range(3)])
    o_ = B(*origine) if origine else (lo + hi) / 2
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector([lo[i] + (v.co[i] + 0.5) * (hi[i] - lo[i]) for i in range(3)]) - o_
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
    o = objet(nom, me, materiau, lisse=False)
    o.location = o_
    if arrondi:
        mod = o.modifiers.new('arrondi', 'BEVEL'); mod.width = arrondi; mod.segments = 3
    return o

def sphere(nom, centre, rayons, materiau, rot=(0, 0, 0), seg=16):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
    o = objet(nom, me, materiau)
    o.location = B(*centre)
    o.scale = (rayons[0], rayons[2], rayons[1])
    o.rotation_euler = rot
    return o

def cylindre(nom, bas, haut, rayon, materiau, seg=24):
    a, b = B(*bas), B(*haut)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=rayon, radius2=rayon, depth=(b - a).length)
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
    o = objet(nom, me, materiau)
    o.location = (a + b) / 2
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    return o

def tube(nom, points, rayon, materiau):
    """Un tuyau lisse qui passe par des points (repère du jeu)."""
    cu = bpy.data.curves.new(nom, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = rayon; cu.bevel_resolution = 6; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for bp, p in zip(sp.bezier_points, points):
        bp.co = B(*p); bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(nom, cu); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o.select_set(False)
    o.data.materials.append(materiau)
    for f in o.data.polygons: f.use_smooth = True
    return o

def joindre(nom, objets):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objets: o.select_set(True)
    bpy.context.view_layer.objects.active = objets[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    objets[0].name = objets[0].data.name = nom
    return objets[0]


def X_(px_): return (px_ - 960) / 100
def Y_(py_): return -(py_ - 540) / 100

def exporter(n):
    sortie = f'{RACINE}/public/3d/salle{n}.glb'
    os.makedirs(os.path.dirname(sortie), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=f'{RACINE}/outils/blender/salle{n}.blend')
    bpy.ops.export_scene.gltf(filepath=sortie, export_format='GLB', export_apply=True, export_yup=True, export_extras=True)
    print('OK', sortie)
