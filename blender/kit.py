# Shared Blender helpers for the store. Copied from ../../blender-ad/blender/scene.py (which builds
# the whole ad scene on import, so it can't be imported), plus sticker/polygon helpers for new puzzles.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
STORE = os.path.dirname(HERE)
AD = os.path.join(os.path.dirname(STORE), 'blender-ad')
ASSET = lambda p: os.path.join(AD, 'assets', p)
PUBLIC = os.path.join(STORE, 'public')
TMP = os.path.join(HERE, 'tmp')

SP, CS = 1.018, 0.985                  # cubie spacing and size (the 3×3 is 57 mm)
PLINTH_H = 2.4
BW, BH, WALL = 3.5, 3.2, 0.07          # box
# the live 3×3 centre sits here inside the box (three.js world y = -0.62, Blender z = -0.62)
CUBE_IN_BOX_Z = -0.62
PLINTH_TOP_Z = CUBE_IN_BOX_Z - WALL - 1.5105

FACE_N = {'U': (0, 0, 1), 'D': (0, 0, -1), 'F': (0, -1, 0), 'B': (0, 1, 0), 'R': (1, 0, 0), 'L': (-1, 0, 0)}
COL = {'U': '#f2f2ef', 'D': '#ffd21f', 'F': '#00a85a', 'B': '#0b5bd3', 'R': '#d91f26', 'L': '#ff6d00'}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def sc():
    return bpy.context.scene


def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


_mats = {}
def mat(name, hexc, rough, coat=0.0, metal=0.0):
    if name in _mats and _mats[name].name in bpy.data.materials: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(hexc), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.08
    _mats[name] = m
    return m


def decal_mat(name, png):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(os.path.join(AD, 'blender', png))
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.45
    nt.links.new(tx.outputs['Color'], b.inputs['Base Color']); nt.links.new(tx.outputs['Alpha'], b.inputs['Alpha'])
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    return m


def link(o, parent=None):
    sc().collection.objects.link(o)
    if parent: o.parent = parent
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; return link(o, parent)


def baked(name, me, mods):
    """Apply modifiers once and return a plain mesh."""
    tmp = link(bpy.data.objects.new('_tmp', me))
    for kind, kw in mods:
        md = tmp.modifiers.new(kind, kind)
        for k, v in kw.items(): setattr(md, k, v)
    dg = bpy.context.evaluated_depsgraph_get()
    out = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg)); out.name = name
    bpy.data.objects.remove(tmp); return out


def smooth(me):
    for p in me.polygons: p.use_smooth = True
    return me


def rounded_rect(name, w, h, r, seg=8):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for s in range(seg + 1):
            a = math.radians(a0 + s * 90 / seg); pts.append((cx + r * math.cos(a), cy + r * math.sin(a), 0))
    me = bpy.data.meshes.new(name); me.from_pydata(pts, [], [list(range(len(pts)))]); return me


def rbox(name, sx, sy, sz, bev, seg=4):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return smooth(baked(name, me, [('BEVEL', dict(width=bev, segments=seg, limit_method='NONE', harden_normals=True))]))


def obj(name, me, m=None, loc=(0, 0, 0), parent=None, rot=None):
    o = bpy.data.objects.new(name, me); o.location = loc
    if rot is not None: o.rotation_euler = rot
    if m is not None:
        if not me.materials: me.materials.append(m)
        else:
            o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = m
    return link(o, parent)


def cubie_mesh(size=CS, bevel=0.085, seg=5):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=size); me = bpy.data.meshes.new('cubie_raw'); bm.to_mesh(me); bm.free()
    return smooth(baked('cubie', me, [('BEVEL', dict(width=bevel, segments=seg, limit_method='NONE', harden_normals=True))]))


def sticker_mesh(name, size, r, thick, seg=8):
    return baked(name, rounded_rect(name + '_o', size, size, r, seg), [
        ('SOLIDIFY', dict(thickness=thick, offset=1)),
        ('BEVEL', dict(width=min(0.006, thick / 3), segments=2, limit_method='ANGLE', harden_normals=True))])


def poly_sticker(name, pts, normal, inset=0.06, thick=0.022, lift=0.0015):
    """A flat sticker on a planar polygon: shrink toward the centroid by a fixed margin, then solidify outward."""
    n = Vector(normal).normalized()
    c = sum((Vector(p) for p in pts), Vector()) / len(pts)
    out = []
    for i, p in enumerate(pts):
        p = Vector(p); d = c - p
        k = min(0.45, inset / max(d.length, 1e-6))
        out.append(p + d * k + n * lift)
    me = bpy.data.meshes.new(name + '_o'); me.from_pydata([tuple(v) for v in out], [], [list(range(len(out)))])
    me.update(); me.calc_loop_triangles()
    if me.polygons[0].normal.dot(n) < 0: me.flip_normals()
    return baked(name, me, [('SOLIDIFY', dict(thickness=thick, offset=1)),
                            ('BEVEL', dict(width=min(0.006, thick / 3), segments=2, limit_method='ANGLE', harden_normals=True))])


def open_box(name, w, h, top_open=True):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * w, v.co.z * h + h / 2))
    face = max(bm.faces, key=lambda f: f.calc_center_median().z) if top_open else min(bm.faces, key=lambda f: f.calc_center_median().z)
    bmesh.ops.delete(bm, geom=[face], context='FACES_ONLY')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return smooth(baked(name, me, [('SOLIDIFY', dict(thickness=WALL, offset=-1)),
                                   ('BEVEL', dict(width=0.02, segments=2, limit_method='ANGLE', harden_normals=True))]))


def plinth(name, loc, r=3.0, m=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=PLINTH_H); p = bpy.context.object
    for col in list(p.users_collection): col.objects.unlink(p)
    me = smooth(baked(name, p.data, [('BEVEL', dict(width=0.05, segments=3, limit_method='ANGLE', harden_normals=True))]))
    bpy.data.objects.remove(p)
    return obj(name, me, m or mat('plinth', '#e6e6e4', 0.6), Vector(loc) + Vector((0, 0, -PLINTH_H / 2)))


def decal(name, m, size, loc, rot, parent):
    me = bpy.data.meshes.new(name); s = size / 2
    me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [[0, 1, 2, 3]])
    uv = me.uv_layers.new(name='UVMap')
    for i, l in enumerate(me.loops): uv.data[i].uv = [(0, 0), (1, 0), (1, 1), (0, 1)][l.vertex_index]
    d = obj(name, me, m, loc, parent, rot); return d


def area(name, loc, target, size, energy, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, 'AREA'); ld.shape = 'DISK'; ld.size = size; ld.energy = energy; ld.color = color
    o = link(bpy.data.objects.new(name, ld)); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o


def world_hdri(strength=0.9, rot=0.0, path='hdri/polyhaven-studio-kontrast-04/studio_kontrast_04_2k.hdr'):
    w = bpy.data.worlds.new('w'); sc().world = w; w.use_nodes = True; nt = w.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, rot)
    t = nt.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(ASSET(path))
    bg = nt.nodes['Background']; bg.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    nt.links.new(t.outputs['Color'], bg.inputs['Color'])
    return w


def join(objs, name):
    """Apply transforms and join a list of mesh objects into one object."""
    objs = [o for o in objs if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    for o in objs:
        if o.data.users > 1: o.data = o.data.copy()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    return o


def normalise(objs, target=2.0):
    """Scale and move a set of objects so their combined bounds fit a target-sized cube centred on the origin."""
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs if o.type == 'MESH' for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    s = target / max(hi - lo); c = (lo + hi) / 2
    root = empty('norm_root')
    for o in objs:
        if o.parent is None: o.parent = root
    root.matrix_world = Matrix.Scale(s, 4) @ Matrix.Translation(-c)
    bpy.context.view_layer.update()
    return root


def eevee(samples=64):
    s = sc(); r = s.render
    r.engine = 'BLENDER_EEVEE'
    s.eevee.taa_render_samples = samples
    try: s.eevee.use_raytracing = True
    except Exception: pass
    s.view_settings.view_transform = 'Standard'
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'


def camera(name, loc, target, fov_y_deg, w, h):
    """A camera with a vertical field of view (matches three.js PerspectiveCamera.fov)."""
    cd = bpy.data.cameras.new(name); cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(fov_y_deg)
    o = link(bpy.data.objects.new(name, cd)); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc().camera = o; sc().render.resolution_x, sc().render.resolution_y = w, h; sc().render.resolution_percentage = 100
    return o


def three_to_blender(v):
    """three.js (x, y, z) Y-up → Blender (x, -z, y) Z-up."""
    x, y, z = v; return Vector((x, -z, y))
