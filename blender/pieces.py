# Builders for every puzzle in the range plus the hero box. All in Blender units, Z-up.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from kit import *  # noqa: F401,F403
import kit

LOGO_DARK = LOGO_LIGHT = None


def logos():
    global LOGO_DARK, LOGO_LIGHT
    if LOGO_DARK is None or LOGO_DARK.name not in bpy.data.materials:
        LOGO_DARK, LOGO_LIGHT = decal_mat('logo_dark', 'logo_dark.png'), decal_mat('logo_light', 'logo_light.png')
    return LOGO_DARK, LOGO_LIGHT


def body_mat(): return mat('body_classic', '#121214', 0.34)
def sticker_mat(hexc): return mat('st_' + hexc, hexc, 0.24, 0.35)


def finishes():
    dark, light = logos()
    return {
        'classic': dict(body=mat('body_classic', '#121214', 0.34), st={f: mat('st_' + c, c, 0.24, 0.35) for f, c in COL.items()}, tile=False, logo=dark, lift=0.018),
        'stickerless': dict(body=mat('body_sl', '#17171a', 0.4), st={f: mat('sl_' + c, c, 0.32) for f, c in COL.items()}, tile=True, logo=dark, lift=0.03),
        'black': dict(body=mat('body_black', '#0c0c0e', 0.45), st={f: mat('bk_st', '#1c1c1f', 0.12, 0.6) for f in COL}, tile=False, logo=light, lift=0.018),
        'white': dict(body=mat('body_white', '#e9e9e6', 0.38), st={f: mat('wh_st', '#f8f8f5', 0.3, 0.2) for f in COL}, tile=False, logo=dark, lift=0.018),
    }


# ---------------------------------------------------------------- N×N (3×3 has the logo)
def build_nxn(name, n=3, finish='classic', loc=(0, 0, 0), seg=5, logo=True):
    F = finishes()[finish]
    f = 3 / n
    sp, cs = SP * f, CS * f
    cub = cubie_mesh(cs, 0.085 * f, seg)
    st = sticker_mesh(name + '_tile' if F['tile'] else name + '_st', (0.93 if F['tile'] else 0.82) * f, (0.16 if F['tile'] else 0.11) * f,
                      0.03 if F['tile'] else 0.018, 8 if seg >= 4 else (4 if seg == 3 else 2))
    group = empty(name, loc); pieces = []
    r = (n - 1) / 2
    idx = [i - r for i in range(n)]
    for i in idx:
        for j in idx:
            for k in idx:
                if max(abs(i), abs(j), abs(k)) < r - 1e-6: continue  # hidden inner pieces
                home = Vector((i, j, k)) * sp
                c = obj(f'{name}_{i}_{j}_{k}', cub, F['body'], home, group)
                for face, nrm in FACE_N.items():
                    nv = Vector(nrm)
                    if abs(Vector((i, j, k)).dot(nv) - r) > 1e-6: continue
                    s = obj(f'{c.name}_{face}', st, F['st'][face], nv * (cs / 2 + 0.0005), c)
                    s.rotation_mode = 'QUATERNION'; s.rotation_quaternion = nv.to_track_quat('Z', 'Y')
                    if logo and n == 3 and face == 'U' and i == 0 and j == 0:
                        lg = decal(c.name + '_logo', F['logo'], 0.82, (0, 0, cs / 2 + F['lift'] + 0.0012), (0, 0, 0), c)
                pieces.append((c, home))
    return dict(group=group, pieces=pieces, sp=sp)


def turn(cube, face, quarter, p=1.0):
    """Turn a face layer of a built N×N about the group origin (pieces are direct children)."""
    nv = Vector(FACE_N[face]); R = Matrix.Rotation(-quarter * (math.pi / 2) * p, 4, nv)
    bpy.context.view_layer.update()  # matrix_local is stale until the depsgraph runs
    for c, _ in cube['pieces']:
        if c.matrix_local.translation.dot(nv) > 0.5 * cube['sp']:
            c.matrix_local = R @ c.matrix_local


def explode(cube, amount, seed=7):
    rnd = random.Random(seed)
    for c, home in cube['pieces']:
        tilt = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()
        c.matrix_local = Matrix.Translation(home * (1 + amount)) @ Matrix.Rotation(0.55 * amount, 4, tilt)


# ---------------------------------------------------------------- mirror cube
def build_mirror(name='mirror', loc=(0, 0, 0)):
    silver = mat('silver', '#e2e2e2', 0.24, 0.2, 1.0)
    cuts = {0: [-1.62, -0.38, 0.52, 1.62], 1: [-1.62, -0.6, 0.3, 1.62], 2: [-1.62, -0.52, 0.66, 1.62]}
    gap = 0.03; group = empty(name, loc); pieces = []
    for a in range(3):
        for b in range(3):
            for c in range(3):
                if (a, b, c) == (1, 1, 1): continue
                lo = Vector((cuts[0][a], cuts[1][b], cuts[2][c])); hi = Vector((cuts[0][a + 1], cuts[1][b + 1], cuts[2][c + 1]))
                size = hi - lo - Vector((gap, gap, gap)); ctr = (lo + hi) / 2
                o = obj(f'{name}_{a}{b}{c}', rbox(f'{name}_{a}{b}{c}', size.x, size.y, size.z, 0.06, 3), silver, ctr, group)
                pieces.append(o)
    # turn the top layer a little so the uneven cuts read as a shape-shifting puzzle
    R = Matrix.Rotation(math.radians(28), 4, 'Z')
    for o in pieces:
        if o.location.z > 0.66 - 1e-6: o.matrix_local = R @ o.matrix_local
    return dict(group=group, pieces=pieces)


# ---------------------------------------------------------------- polyhedral puzzles
def _body(name, bm, bevel=0.06):
    me = bpy.data.meshes.new(name + '_raw'); bm.to_mesh(me); bm.free()
    return smooth(baked(name, me, [('BEVEL', dict(width=bevel, segments=3, limit_method='ANGLE', harden_normals=True))]))


def _poly_body(name, verts, faces, bevel):
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in verts]
    for f in faces: bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return _body(name, bm, bevel)


def rest_on_face(group, outward):
    """Turn a puzzle so the face with this outward direction sits flat on the floor (−Z)."""
    group.rotation_mode = 'QUATERNION'
    group.rotation_quaternion = Vector(outward).normalized().rotation_difference(Vector((0, 0, -1)))


def build_pyraminx(name='pyraminx', loc=(0, 0, 0)):
    a = 2.0
    V = [Vector((a, a, a)), Vector((a, -a, -a)), Vector((-a, a, -a)), Vector((-a, -a, a))]
    F = [(0, 1, 2), (0, 3, 1), (0, 2, 3), (1, 3, 2)]
    colours = ['#d91f26', '#00a85a', '#0b5bd3', '#ffd21f']
    group = empty(name, loc)
    obj(name + '_body', _poly_body(name + '_body', V, F, 0.08), body_mat(), (0, 0, 0), group)
    for fi, (ia, ib, ic) in enumerate(F):
        A, B, C = V[ia], V[ib], V[ic]
        nrm = (B - A).cross(C - A).normalized()
        if nrm.dot((A + B + C) / 3) < 0: nrm = -nrm
        P = lambda i, j: A + (B - A) * (i / 3) + (C - A) * (j / 3)
        tris = [(P(i, j), P(i + 1, j), P(i, j + 1)) for i in range(3) for j in range(3 - i)]
        tris += [(P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)) for i in range(2) for j in range(2 - i)]
        for ti, t in enumerate(tris):
            obj(f'{name}_s{fi}_{ti}', poly_sticker(f'{name}_s{fi}_{ti}', t, nrm, 0.1), sticker_mat(colours[fi]), (0, 0, 0), group)
    rest_on_face(group, V[1] + V[3] + V[2])
    return dict(group=group)


def build_skewb(name='skewb', loc=(0, 0, 0)):
    h = 1.5
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2 * h)
    group = empty(name, loc)
    obj(name + '_body', _body(name + '_body', bm, 0.09), body_mat(), (0, 0, 0), group)
    for face, nrm in FACE_N.items():
        n = Vector(nrm)
        u = Vector((0, 0, 1)) if abs(n.z) < 0.5 else Vector((1, 0, 0))
        v = n.cross(u)
        c = n * h
        corners = [c + (u * sx + v * sy) * h for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        mids = [(corners[i] + corners[(i + 1) % 4]) / 2 for i in range(4)]
        col = sticker_mat(COL[face])
        obj(f'{name}_{face}_c', poly_sticker(f'{name}_{face}_c', mids, n, 0.09), col, (0, 0, 0), group)
        for i in range(4):
            tri = [corners[i], mids[i], mids[i - 1]]
            obj(f'{name}_{face}_{i}', poly_sticker(f'{name}_{face}_{i}', tri, n, 0.09), col, (0, 0, 0), group)
    return dict(group=group)


MEGA = ['#f2f2ef', '#d91f26', '#00a85a', '#7b3fb8', '#ffd21f', '#0b5bd3',
        '#fff3a0', '#7fd0ff', '#9be15d', '#ff6d00', '#ff7eb6', '#9a9a9e']


def build_megaminx(name='megaminx', loc=(0, 0, 0)):
    phi = (1 + 5 ** 0.5) / 2
    pts = [Vector((x, y, z)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    for a in (-1, 1):
        for b in (-1, 1):
            pts += [Vector((0, a / phi, b * phi)), Vector((a / phi, b * phi, 0)), Vector((a * phi, 0, b / phi))]
    s = 1.55
    pts = [p * s for p in pts]
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in pts]
    bmesh.ops.convex_hull(bm, input=vs)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts[:], edges=bm.edges[:])
    bm.faces.ensure_lookup_table()
    faces = [[v.co.copy() for v in f.verts] for f in bm.faces]
    normals = [f.normal.copy() for f in bm.faces]
    group = empty(name, loc)
    obj(name + '_body', _body(name + '_body', bm, 0.07), body_mat(), (0, 0, 0), group)
    k = 0.44  # inner pentagon scale
    rest_on_face(group, normals[0] if normals[0].dot(sum(faces[0], Vector())) > 0 else -normals[0])
    for fi, (P, n) in enumerate(zip(faces, normals)):
        if n.dot(sum(P, Vector()) / 5) < 0: n = -n
        c = sum(P, Vector()) / 5
        I = [c + (p - c) * k for p in P]
        col = sticker_mat(MEGA[fi % 12])
        obj(f'{name}_{fi}_c', poly_sticker(f'{name}_{fi}_c', I, n, 0.07), col, (0, 0, 0), group)
        X, Y = [], []
        for i in range(5):
            V, Vn, Vp = P[i], P[(i + 1) % 5], P[i - 1]
            u, w = (Vn - V).normalized(), (Vp - V).normalized()
            d = I[i] - V
            # solve d = a·u + b·w in the face plane
            uu, ww, uw = u.dot(u), w.dot(w), u.dot(w)
            du, dw = d.dot(u), d.dot(w)
            det = uu * ww - uw * uw
            a = (du * ww - dw * uw) / det; b = (dw * uu - du * uw) / det
            Y.append(V + u * a); X.append(V + w * b)
            obj(f'{name}_{fi}_k{i}', poly_sticker(f'{name}_{fi}_k{i}', [V, Y[i], I[i], X[i]], n, 0.07), col, (0, 0, 0), group)
        for i in range(5):
            j = (i + 1) % 5
            quad = [Y[i], X[j], I[j], I[i]]
            obj(f'{name}_{fi}_e{i}', poly_sticker(f'{name}_{fi}_e{i}', quad, n, 0.07), col, (0, 0, 0), group)
    return dict(group=group)


# ---------------------------------------------------------------- hero box on its plinth
def build_box(loc_top=None):
    """Plinth + open box + lid, placed so the 3×3 centre inside the box is at the origin's (0, 0, CUBE_IN_BOX_Z)."""
    dark, _ = logos()
    top = Vector((0, 0, PLINTH_TOP_Z)) if loc_top is None else Vector(loc_top)
    box_m = mat('box', '#f6f6f4', 0.55)
    p = plinth('plinth', top)
    base = obj('box_base', open_box('box_base', BW, BH, True), box_m, top)
    lid = empty('lid', top + Vector((0, 0, BH - 1.0 + 0.02)))
    obj('lid_shell', open_box('lid_shell', BW + 0.16, 1.0, False), box_m, (0, 0, 0), lid)
    decal('lid_logo', dark, 2.6, (0, 0, 1.0 + 0.002), (0, 0, 0), lid)
    decal('lid_front', dark, 1.5, (0, -(BW + 0.16) / 2 - 0.002, 0.5), (math.pi / 2, 0, 0), lid)
    return dict(plinth=p, base=base, lid=lid)
