# EEVEE stills for the store: posters, section stills, finishes, thumbnails, the desk and the OG image.
#   Blender -b -P blender/render_stills.py [-- only poster,finish,thumb,pieces,solve,desk,og] [--samples 64]
import bpy, sys, os, json, math, time
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *  # noqa: F401,F403
import pieces as P
import camspec
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ONLY = set(argv[argv.index('only') + 1].split(',')) if 'only' in argv else None
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 64
STILLS = os.path.join(PUBLIC, 'stills'); os.makedirs(STILLS, exist_ok=True)
VIEW = (0.42, -0.62, 0.0)   # the live cube's three-quarter view (three.js Euler XYZ), see src/journey/tracks.ts


def want(k): return ONLY is None or k in ONLY


def fresh(world=True):
    kit.reset(); kit._mats.clear(); P.LOGO_DARK = None
    eevee(SAMPLES)
    if world: world_hdri(0.9)
    sc().render.film_transparent = True


def three_rot(r):
    """three.js Euler XYZ (matrix Rx·Ry·Rz in three axes) as a Blender 4×4 matrix."""
    a, b, c = r
    return Matrix.Rotation(a, 4, Vector((1, 0, 0))) @ Matrix.Rotation(b, 4, Vector((0, 0, 1))) @ Matrix.Rotation(c, 4, Vector((0, -1, 0)))


def studio_lights(centre=Vector((0, 0, 0)), k=1.0):
    area('key', centre + Vector((-12, -6, 11)), centre, 10, 4200 * k)
    area('fill', centre + Vector((12, -6, 5)), centre, 10, 1300 * k)
    area('rim', centre + Vector((4, 12, 8)), centre, 8, 1600 * k)


def save(name, fmt='WEBP', quality=84):
    r = sc().render; s = r.image_settings
    s.file_format = fmt; s.color_mode = 'RGBA' if r.film_transparent else 'RGB'
    if fmt == 'WEBP': s.quality = quality
    else: s.compression = 90
    ext = {'WEBP': 'webp', 'PNG': 'png'}[fmt]
    path = os.path.join(PUBLIC if name == 'og' else STILLS, f'{name}.{ext}')
    r.filepath = path; t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'STILL {name} {time.time() - t:.1f}s {os.path.getsize(path) // 1024} KB', flush=True)


def front_camera(w, h, dist=6.4, fov=30):
    return camera('cam', (0, -dist, 0), (0, 0, 0), fov, w, h)


def product_shot(build, name, w, h, rot=VIEW, dist=6.4, target=2.0, fmt='WEBP', quality=84):
    built = build()
    g = built['group']
    objs = [g] + list(g.children_recursive)
    root = normalise(objs, target)
    view = empty('view'); root.parent = view; view.matrix_world = three_rot(rot)
    studio_lights()
    front_camera(w, h, dist)
    save(name, fmt, quality)


# ---------------------------------------------------------------- hero posters (match the live Stage camera)
if want('poster'):
    for name, spec, (w, h) in (('poster-hero', camspec.cam(16 / 9), (1920, 1080)),
                               ('poster-hero-portrait', camspec.cam(camspec.PORTRAIT_ASPECT), (1080, 2338))):
        fresh()
        P.build_box()
        c = P.build_nxn('hero', 3, 'classic', (0, 0, CUBE_IN_BOX_Z))
        c['group'].matrix_world = Matrix.Translation((0, 0, CUBE_IN_BOX_Z))  # square in the box, as in tracks.ts
        studio_lights(Vector((0, 0, PLINTH_TOP_Z)))
        camera('cam', three_to_blender(spec['position']), three_to_blender(spec['target']), spec['fov'], w, h)
        save(name, quality=80)

# ---------------------------------------------------------------- the 3×3 in each finish
if want('finish'):
    for fin in ('classic', 'stickerless', 'black', 'white'):
        fresh()
        product_shot(lambda: P.build_nxn('c3', 3, fin), f'finish-{fin}', 1000, 1000)

# ---------------------------------------------------------------- section stills (reduced motion)
if want('pieces'):
    fresh()
    def exploded():
        c = P.build_nxn('c3', 3, 'classic'); P.explode(c, 0.85); return c
    product_shot(exploded, 'still-pieces', 1200, 1200, rot=(0.62, -1.0, 0.1), dist=6.0)

if want('solve'):
    fresh()
    def mid_solve():
        c = P.build_nxn('c3', 3, 'classic')
        for f, q in (('R', 2), ('D', -1), ('F', 1), ('L', 2), ('U', 1), ('B', -1), ('R', 1)): P.turn(c, f, q)
        P.turn(c, 'U', 1, 0.45)
        return c
    product_shot(mid_solve, 'still-solve', 1200, 1200)

# ---------------------------------------------------------------- thumbnails
if want('thumb'):
    builds = {
        'c2': lambda: P.build_nxn('c2', 2, logo=False), 'c3': lambda: P.build_nxn('c3', 3, 'classic'),
        'c4': lambda: P.build_nxn('c4', 4, seg=3, logo=False), 'c5': lambda: P.build_nxn('c5', 5, seg=3, logo=False),
        'pyraminx': P.build_pyraminx, 'skewb': P.build_skewb, 'megaminx': P.build_megaminx, 'mirror': P.build_mirror,
    }
    rots = {'pyraminx': (0.3, 0.27, 0.0), 'megaminx': (0.3, -0.4, 0.0)}
    for pid, b in builds.items():
        fresh()
        product_shot(b, f'thumb-{pid}', 600, 600, rot=rots.get(pid, VIEW), quality=80)

# ---------------------------------------------------------------- the desk
def desk_set():
    obj('desk_top', rbox('desk_top', 48, 30, 1.2, 0.12), oak(), (0, 2, -0.6))
    mug = empty('mug', (-8, 4.5, 0)); ceramic = mat('ceramic', '#f3f2ee', 0.12, 0.5)
    obj('mug_body', lathe('mug_body', [(0.0, 0.0), (1.9, 0.0), (2.15, 0.15), (2.25, 0.6), (2.25, 4.9), (2.2, 5.05), (2.05, 5.0), (2.05, 0.45), (0.0, 0.45)]), ceramic, (0, 0, 0), mug)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.15, minor_radius=0.26, major_segments=48, minor_segments=16); h = bpy.context.object
    for col in list(h.users_collection): col.objects.unlink(h)
    link(h, mug); h.location = (-2.55, 0, 2.6); h.rotation_euler = (math.pi / 2, 0, 0); h.data.materials.append(ceramic); smooth(h.data)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=2.04, depth=0.02); cf = bpy.context.object
    for col in list(cf.users_collection): col.objects.unlink(cf)
    link(cf, mug); cf.location = (0, 0, 4.2); cf.data.materials.append(mat('coffee', '#2a1a10', 0.08, 0.6))
    mug.rotation_euler = (0, 0, math.radians(-25))
    nb = empty('notebook', (9.5, -1.0, 0)); nb.rotation_euler = (0, 0, math.radians(-14)); cover = mat('cover', '#cfc7b8', 0.75)
    obj('nb_back', rbox('nb_back', 8.0, 11.0, 0.07, 0.03, 2), cover, (0, 0, 0.035), nb)
    obj('nb_pages', rbox('nb_pages', 7.8, 10.8, 0.26, 0.02, 2), mat('pages', '#f4f0e6', 0.85), (0.02, 0, 0.2), nb)
    obj('nb_front', rbox('nb_front', 8.0, 11.0, 0.07, 0.03, 2), cover, (0, 0, 0.365), nb)
    obj('nb_band', rbox('nb_band', 0.22, 11.06, 0.42, 0.05, 2), mat('band', '#2a2a2b', 0.5), (3.1, 0, 0.2), nb)
    U = 53.5
    pencil = empty('pencil', (8.6, -2.6, 0.62))
    for o in import_gltf('models/polyhaven-stationery-supplies/stationery_supplies_2k.gltf', keep=['pencil_new_a']):
        o.parent = pencil; o.location = (0, 0, 0)
    pencil.scale = (U, U, U); pencil.rotation_euler = (0, 0, math.radians(58))
    plant = empty('plant', (10, 15, 0))
    for o in import_gltf('models/polyhaven-potted-plant-04/potted_plant_04_2k.gltf'):
        o.parent = plant
    plant.scale = (U * 0.75,) * 3; plant.rotation_euler = (0, 0, math.radians(20))
    sun = bpy.data.lights.new('window', 'SPOT'); sun.energy = 260000; sun.spot_size = math.radians(38)
    sun.shadow_soft_size = 2.2; sun.color = (1.0, 0.9, 0.78)
    so = link(bpy.data.objects.new('window', sun)); so.location = (-55, 38, 34)
    so.rotation_euler = (Vector((0, 0, 0)) - so.location).to_track_quat('-Z', 'Y').to_euler()
    area('desk_fill', (14, -18, 16), (0, 0, 0), 16, 2600, (0.95, 0.97, 1.0))


def oak():
    m = bpy.data.materials.new('oak'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 40,) * 3
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    base = ASSET('textures/polyhaven-oak-veneer-03/oak_veneer_03_')
    def tex(suffix, non_color=False):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(base + suffix + '_2k.jpg')
        if non_color: t.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    nt.links.new(tex('diff').outputs['Color'], b.inputs['Base Color'])
    rg = tex('rough', True); mr = nt.nodes.new('ShaderNodeMath'); mr.operation = 'MULTIPLY'; mr.inputs[1].default_value = 0.8
    nt.links.new(rg.outputs['Color'], mr.inputs[0]); nt.links.new(mr.outputs['Value'], b.inputs['Roughness'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.4
    nt.links.new(tex('nor_gl', True).outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value = 0.15; b.inputs['Coat Roughness'].default_value = 0.2
    return m


def lathe(name, prof, seg=64):
    import bmesh
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    for a, b_ in zip(vs, vs[1:]): bm.edges.new((a, b_))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], angle=2 * math.pi, steps=seg, axis=(0, 0, 1), cent=(0, 0, 0))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return smooth(me)


def import_gltf(path, keep=None):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ASSET(path)); new = set(bpy.data.objects) - before
    out = []
    for o in new:
        if keep and not any(k in o.name for k in keep): bpy.data.objects.remove(o); continue
        out.append(o)
    return out


DESK_CAM = ((0, -31, 17.5), (0, 3.5, 0.6), 30)
DESK_CUBE_Z = 1.5105
DESK_CUBE_YAW = -0.5   # three.js Y rotation of the live cube on the desk

if want('desk'):
    spot = None
    for name, with_cube in (('desk-empty', False), ('desk-full', True)):
        fresh(world=False)
        world_hdri(0.7, math.radians(150), 'hdri/polyhaven-cayley-interior/cayley_interior_2k.hdr')
        sc().render.film_transparent = False
        desk_set()
        cam = camera('cam', DESK_CAM[0], DESK_CAM[1], DESK_CAM[2], 1920, 1200)
        if with_cube:
            c = P.build_nxn('desk', 3, 'classic')
            c['group'].matrix_world = Matrix.Translation((0, 0, DESK_CUBE_Z)) @ Matrix.Rotation(DESK_CUBE_YAW, 4, 'Z')
        bpy.context.view_layer.update()
        if spot is None:
            ctr = world_to_camera_view(sc(), cam, Vector((0, 0, DESK_CUBE_Z)))
            top = world_to_camera_view(sc(), cam, Vector((0, 0, DESK_CUBE_Z + 1.5)))
            bot = world_to_camera_view(sc(), cam, Vector((0, 0, DESK_CUBE_Z - 1.5)))
            pitch = math.atan2(DESK_CAM[0][2] - DESK_CAM[1][2], DESK_CAM[1][1] - DESK_CAM[0][1])
            spot = {'x': round(ctr.x, 4), 'y': round(1 - ctr.y, 4), 'size': round(abs(top.y - bot.y), 4),
                    'aspect': 1920 / 1200, 'pitch': round(pitch, 4), 'yaw': DESK_CUBE_YAW}
        save(name, quality=78)
    data = camspec.load_partial(); data['deskSpot'] = spot
    json.dump(data, open(camspec.OUT, 'w'), indent=2)
    print('DESKSPOT', spot, flush=True)

# ---------------------------------------------------------------- share image
if want('og'):
    fresh()
    sc().render.film_transparent = False
    w = sc().world; nt = w.node_tree
    bg = nt.nodes['Background']; lp = nt.nodes.new('ShaderNodeLightPath'); flat = nt.nodes.new('ShaderNodeBackground')
    flat.inputs['Color'].default_value = (*lin('#f5f5f3'), 1); flat.inputs['Strength'].default_value = 1
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs['Fac']); nt.links.new(bg.outputs[0], mix.inputs[1]); nt.links.new(flat.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], nt.nodes['World Output'].inputs['Surface'])
    product_shot(lambda: P.build_nxn('c3', 3, 'classic'), 'og', 1200, 630, dist=5.6, fmt='PNG')
