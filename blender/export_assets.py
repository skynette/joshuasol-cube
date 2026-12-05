# Exports every web asset that isn't a still:
#   Blender -b -P blender/export_assets.py [-- only c2,megaminx]
# Writes blender/tmp/*.glb (raw, optimised later by scripts/optimize-models.mjs), public/env/studio.hdr,
# public/textures/logo_*.png and public/scene/cameras.json.
import bpy, sys, os, json, math, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *  # noqa: F401,F403
import pieces as P

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ONLY = set(argv[1].split(',')) if len(argv) > 1 and argv[0] == 'only' else None
os.makedirs(TMP, exist_ok=True)
for d in ('env', 'textures', 'scene', 'models'): os.makedirs(os.path.join(PUBLIC, d), exist_ok=True)


def want(name): return ONLY is None or name in ONLY


def export(path, use_selection=False, vertex_colors=False, materials='EXPORT'):
    kw = dict(filepath=path, export_format='GLB', export_yup=True, export_apply=True, use_selection=use_selection,
              export_materials=materials, export_image_format='WEBP', export_image_quality=85, export_cameras=False,
              export_lights=False, export_vertex_color='ACTIVE' if vertex_colors else 'NONE')
    bpy.ops.export_scene.gltf(**kw)
    print('EXPORT', path, os.path.getsize(path) // 1024, 'KB', flush=True)


def by_material(root, name):
    """Join every mesh under root into one object per material."""
    groups = {}
    for o in list(root.children_recursive):
        if o.type != 'MESH': continue
        m = o.material_slots[0].material if o.material_slots else None
        groups.setdefault(m.name if m else '_', []).append(o)
    out = []
    for i, (mname, objs) in enumerate(sorted(groups.items())):
        out.append(kit.join(objs, f'{name}_{i}_{mname}'))
    for o in list(root.children_recursive):
        if o.type == 'EMPTY': bpy.data.objects.remove(o)
    bpy.data.objects.remove(root)
    return out


def apply_all(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def bake_ao(objs, samples=32, floor=0.38):
    """Bake ambient occlusion into a per-corner colour attribute (no UVs or textures needed)."""
    s = kit.sc()
    try:
        s.render.engine = 'CYCLES'
    except TypeError:
        print('AO: Cycles unavailable, skipping bake', flush=True); return False
    s.cycles.samples = samples
    s.cycles.device = 'GPU' if bpy.context.preferences.addons.get('cycles') else 'CPU'
    for o in objs:
        attr = o.data.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        o.data.color_attributes.active_color = attr
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    for o in objs:  # lift the floor so crevices darken without going black
        for d in o.data.color_attributes['Color'].data:
            v = floor + (1 - floor) * d.color[0]
            d.color = (v, v, v, 1)
    s.render.engine = 'BLENDER_EEVEE'
    return True


# ---------------------------------------------------------------- cubie parts for the live 3×3
if want('cubie'):
    kit.reset()
    obj('body', cubie_mesh())
    obj('sticker', sticker_mesh('sticker', 0.82, 0.11, 0.018))
    obj('tile', sticker_mesh('tile', 0.93, 0.16, 0.03))
    export(os.path.join(TMP, 'cubie.glb'), materials='NONE')

# ---------------------------------------------------------------- hero box + plinth
if want('hero'):
    kit.reset()
    P.LOGO_DARK = None
    P.build_box()
    export(os.path.join(TMP, 'hero.glb'))

# ---------------------------------------------------------------- the range
RANGE = {
    'c2': lambda: P.build_nxn('c2', 2, seg=3, logo=False),
    'c4': lambda: P.build_nxn('c4', 4, seg=2, logo=False),
    'c5': lambda: P.build_nxn('c5', 5, seg=1, logo=False),
    'mirror': P.build_mirror,
    'pyraminx': P.build_pyraminx,
    'skewb': P.build_skewb,
    'megaminx': P.build_megaminx,
}
for rid, build in RANGE.items():
    if not want(rid): continue
    kit.reset(); kit._mats.clear(); P.LOGO_DARK = None
    built = build()
    objs = by_material(built['group'], rid)
    root = kit.normalise(objs, 2.0)
    apply_all(objs); bpy.data.objects.remove(root)
    bake_ao(objs)
    export(os.path.join(TMP, f'{rid}.glb'), vertex_colors=True)

# ---------------------------------------------------------------- environment, logos, cameras
if want('env'):
    kit.reset()
    img = bpy.data.images.load(kit.ASSET('hdri/polyhaven-studio-kontrast-04/studio_kontrast_04_2k.hdr'))
    img.scale(512, 256)
    img.file_format = 'HDR'
    img.filepath_raw = os.path.join(PUBLIC, 'env', 'studio.hdr')
    img.save()
    print('ENV', os.path.getsize(img.filepath_raw) // 1024, 'KB', flush=True)
    for n in ('logo_dark.png', 'logo_light.png'):
        shutil.copy(os.path.join(AD, 'blender', n), os.path.join(PUBLIC, 'textures', n))

if want('cameras'):
    import camspec
    data = camspec.load_partial()  # read before opening for write: 'w' truncates the file
    with open(camspec.OUT, 'w') as f:
        json.dump(data, f, indent=2)
    print('CAMERAS written (deskSpot is filled in by render_stills.py)', flush=True)
