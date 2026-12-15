"""YOLO27 plane icon. Usage: python3 plane.py <colour t|r|g|p> <res> <samples> <out.png>"""
import sys, math
sys.path.insert(0, '/tmp/claude-0/s/370418149795/scratchpad/b3d')
import studio2 as st, bpy
from mathutils import Vector, Matrix

COL = sys.argv[1] if len(sys.argv) > 1 else 'r'
RES = int(sys.argv[2]) if len(sys.argv) > 2 else 256
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 40
OUT = sys.argv[4] if len(sys.argv) > 4 else '/tmp/claude-0/s/370418149795/scratchpad/b3d/v2b/plane.png'

# ---- pose: seen from above (top of the aircraft toward the camera), flying up to the right
HEADING = 49.5               # degrees above horizontal on screen
BANK = 11                    # small roll so the fin and engines show a little
PITCH = 4                    # nose slightly toward the camera
POS = (0.11, 0.0, 0.14)
SCALE = 1.02
s = st.studio(RES, SAMPLES)
s.cycles.use_adaptive_sampling = True
s.render.threads_mode = 'FIXED'; s.render.threads = 4
s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'

# ---- materials
M_WHITE = st.mat('white', (0.92, 0.93, 0.94, 1), rough=0.26, coat=1.0)
M_COL = st.mat('colour', st.COLOURS[COL], rough=0.22, coat=1.0)
M_GLASS = st.mat('glass', (0.006, 0.014, 0.03, 1), rough=0.08, coat=1.0)
M_DARK = st.mat('fan', (0.03, 0.035, 0.045, 1), rough=0.35, metal=0.8)
M_STEEL = st.mat('steel', (0.62, 0.64, 0.67, 1), rough=0.22, metal=1.0)
M_GREY = st.mat('grey', (0.42, 0.45, 0.48, 1), rough=0.35, coat=0.5)
M_CLOUD = st.mat('cloud', (0.66, 0.86, 0.92, 1), rough=1.0)
b = M_CLOUD.node_tree.nodes['Principled BSDF']
for k, v in (('Subsurface Weight', 1.0), ('Subsurface Scale', 0.25)):
    if k in b.inputs: b.inputs[k].default_value = v
if 'Subsurface Radius' in b.inputs: b.inputs['Subsurface Radius'].default_value = (1.0, 1.0, 1.0)
if 'Emission Color' in b.inputs:
    b.inputs['Emission Color'].default_value = (0.55, 0.82, 0.90, 1); b.inputs['Emission Strength'].default_value = 0.27

root = bpy.data.objects.new('plane', None); bpy.context.collection.objects.link(root)


def mesh_obj(name, verts, faces, mats, face_mat=None, smooth=True, parent=root):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    for m in mats: me.materials.append(m)
    for i, p in enumerate(me.polygons):
        p.use_smooth = smooth
        if face_mat: p.material_index = face_mat[i]
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if parent: ob.parent = parent
    return ob


def loft(name, rings, mats, ring_mat=None, cap0=True, cap1=True, parent=root):
    """rings: list of equal-length point rings. ring_mat[i] = material index of the band ring i -> i+1."""
    n = len(rings[0]); verts = [p for r in rings for p in r]; faces = []; fm = []
    for i in range(len(rings) - 1):
        for j in range(n):
            a = i * n + j; c = i * n + (j + 1) % n
            faces.append((a, c, c + n, a + n)); fm.append(ring_mat[i] if ring_mat else 0)
    if cap0: faces.append(tuple(reversed(range(n)))); fm.append(ring_mat[0] if ring_mat else 0)
    if cap1: faces.append(tuple(range((len(rings) - 1) * n, len(rings) * n))); fm.append(ring_mat[-1] if ring_mat else 0)
    ob = mesh_obj(name, verts, faces, mats, fm, parent=parent)
    ob.data.validate()
    return ob


# ---- fuselage: nose at +X, tail at -X
L, R = 2.7, 0.26
X0 = L / 2


def fus(t):
    """t 0..1 nose->tail : (x, centre z, radius)"""
    x = X0 - t * L; zc = 0.0
    if t < 0.24:
        u = 1 - t / 0.24; r = R * (1 - u ** 2.3) ** 0.5
        zc = -0.05 * u ** 2          # nose droops a touch
    elif t > 0.58:
        u = (t - 0.58) / 0.42; r = R * (1 - 0.80 * u ** 1.7); zc = R * 0.62 * u ** 1.8
    else:
        r = R
    return x, zc, r


def fus_pt(t, th, off=0.0):
    x, zc, r = fus(t); r += off
    return Vector((x, r * math.sin(th), zc + r * math.cos(th)))


NS = 48
ts = [0.0005, 0.002, 0.006, 0.012] + [0.02 + 0.98 * i / 110 for i in range(111)]
rings = [[fus_pt(t, 2 * math.pi * j / NS) for j in range(NS)] for t in ts]
# rounded tail cap
xe, ze, re = fus(1.0)
for k in range(1, 7):
    a = k / 7 * math.pi / 2
    rings.append([Vector((xe - re * 0.9 * math.sin(a), re * math.cos(a) * math.sin(2 * math.pi * j / NS), ze + re * math.cos(a) * math.cos(2 * math.pi * j / NS))) for j in range(NS)])
loft('fuselage', rings, [M_WHITE])


def patch(name, fn, nu, nv, material):
    """decal on the fuselage skin: fn(u,v) -> (t, th) for u,v in 0..1"""
    verts = [fus_pt(*fn(i / nu, j / nv), off=0.004) for i in range(nu + 1) for j in range(nv + 1)]
    faces = [(i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j) for i in range(nu) for j in range(nv)]
    ob = mesh_obj(name, verts, faces, [material])
    sol = ob.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.008; sol.offset = 0
    return ob


def disc_fn(t0, th0, dt, dth, power=3.0):
    def f(u, v):  # u radial 0..1, v angular 0..1 ; superellipse
        a = 2 * math.pi * v; c, s_ = math.cos(a), math.sin(a)
        k = (abs(c) ** power + abs(s_) ** power) ** (-1 / power)
        return t0 + dt * u * k * c, th0 + dth * u * k * s_
    return f


# windscreen: a wraparound visor on the nose
WS_T0, WS_T1, WS_A = 0.060, 0.128, math.radians(78)


def ws_fn(u, v):
    th = (2 * v - 1) * WS_A; e = abs(2 * v - 1)
    t0 = WS_T0 + 0.030 * e ** 2.2; t1 = WS_T1 - 0.004 * e ** 2 + 0.018 * e
    return t0 + (t1 - t0) * u, th


for sgn in (-1, 1):   # two panes with a centre pillar
    patch('windscreen', lambda u, v, sgn=sgn: ws_fn(u, 0.5 + sgn * (0.022 + 0.478 * v)), 10, 28, M_GLASS)

# ---- lifting surfaces
def surface(name, path, chord_fn, thick, mats, col_from=None, n=28, mirror=None):
    """path: list of (pos Vector (leading-edge point), normal Vector (thickness dir)), chord along -X."""
    rings = []; rm = []
    N = len(path)
    for i, (p, nrm) in enumerate(path):
        u = i / (N - 1); c = chord_fn(u); th = thick * c
        ring = []
        for j in range(n):
            a = 2 * math.pi * j / n; xc = math.cos(a)
            x = -c * 0.5 * (1 - xc)                          # 0 at leading edge, -c trailing
            z = th * 0.5 * math.sin(a) * (0.50 + 0.50 * xc) ** 0.7 if xc > -1 else 0.0
            z = th * 0.5 * math.sin(a) * (0.42 + 0.58 * (0.5 + 0.5 * xc) ** 0.6)
            ring.append(p + Vector((x, 0, 0)) + nrm * z)
        rings.append(ring); rm.append(1 if (col_from is not None and u >= col_from) else 0)
    ob = loft(name, rings, mats, rm)
    return ob


def wing_path(side, x_le, z0, half, sweep, dihedral, winglet=0.0, nseg=40, tip_round=0.05):
    """straight panel, optional up-curved winglet, then a rounded closing tip"""
    pts = []
    for i in range(nseg + 1):
        u = i / nseg
        pts.append((Vector((x_le - sweep * u, side * half * u, z0 + dihedral * u)), Vector((0, 0, 1))))
    p, _ = pts[-1]
    if winglet > 0:
        rad = 0.11; cant = math.radians(78)
        for k in range(1, 13):
            a = cant * k / 12
            pos = p + Vector((-0.05 * k / 12, side * rad * math.sin(a), rad * (1 - math.cos(a))))
            pts.append((pos, Vector((0, -side * math.sin(a), math.cos(a)))))
        p, nrm = pts[-1]; d = Vector((-0.42, side * math.cos(cant), math.sin(cant)))
        for k in range(1, 11):
            pts.append((p + d * winglet * k / 10, nrm))
    return pts


def taper(c0, c1, close=0.035, u_w=None, c_w=None):
    def f(u):
        c = c0 + (c1 - c0) * min(u / (u_w or 1.0), 1.0) if u_w else c0 + (c1 - c0) * u
        if u_w and u > u_w: c = c1 + (c_w - c1) * (u - u_w) / (1 - u_w)
        if u > 1 - close:                                    # round the very tip
            k = (u - (1 - close)) / close; c *= max(0.08, math.sqrt(max(0.0, 1 - k * k * 0.96)))
        return c
    return f


WHALF = 1.30
for side in (-1, 1):
    path = wing_path(side, 0.34, -0.10, WHALF, 0.36, 0.08, nseg=60)
    surface('wing', path, taper(0.66, 0.29, close=0.06), 0.17, [M_WHITE, M_COL], col_from=0.80)
    tp = wing_path(side, -0.90, 0.085, 0.56, 0.20, 0.03, nseg=30)
    surface('tailplane', tp, taper(0.40, 0.20, close=0.12), 0.16, [M_WHITE, M_COL], col_from=0.68)

# fin (coloured). path goes up; thickness along Y
fin = []
for i in range(31):
    u = i / 30
    fin.append((Vector((-0.74 - 0.34 * u, 0, 0.14 + 0.56 * u)), Vector((0, 1, 0))))
surface('fin', fin, taper(0.60, 0.33, close=0.12), 0.22, [M_COL, M_COL])


# ---- engines
def lathe(name, prof, mats, seg_mat, parent, n=40):
    rings = [[Vector((x, r * math.sin(2 * math.pi * j / n), r * math.cos(2 * math.pi * j / n))) for j in range(n)] for x, r in prof]
    return loft(name, rings, mats, seg_mat, parent=parent)


def arc(cx, cr, rad, a0, a1, k=8):
    return [(cx + rad * math.sin(math.radians(a0 + (a1 - a0) * i / k)), cr + rad * math.cos(math.radians(a0 + (a1 - a0) * i / k))) for i in range(k + 1)]


ER = 0.165                                                    # nacelle max radius
for side in (-1, 1):
    eng = bpy.data.objects.new('engine', None); bpy.context.collection.objects.link(eng); eng.parent = root
    eng.location = (0.42, side * 0.62, -0.25)
    # outer shell back -> front, lip, intake inner wall
    prof = [(-0.30, 0.012), (-0.30, 0.070), (-0.29, 0.082), (-0.20, 0.118), (-0.08, 0.150), (0.03, ER), (0.12, ER)]
    lip = arc(0.16, ER - 0.036, 0.036, 0, 180, 12)            # rounded intake lip
    prof += [(0.16, ER)] + lip[1:] + [(0.10, ER - 0.072), (0.05, ER - 0.078), (0.05, 0.0005)]
    nb = 5                                                    # bands that stay white (rear body)
    seg = [0] * nb + [1] * (len(prof) - 1 - nb - 3) + [2, 2, 2]
    seg[len(prof) - 4] = 2
    lathe('nacelle', prof, [M_WHITE, M_COL, M_DARK], seg, eng)
    # spinner
    sp = [(0.05, 0.062), (0.08, 0.056), (0.11, 0.040), (0.13, 0.022), (0.14, 0.008), (0.142, 0.0005)]
    lathe('spinner', sp, [M_STEEL], None, eng)
    # exhaust cone
    ex = [(-0.40, 0.0005), (-0.395, 0.012), (-0.36, 0.035), (-0.30, 0.060), (-0.26, 0.062)]
    lathe('cone', ex, [M_STEEL], None, eng)
    # pylon
    py = [(Vector((0.50 - 0.10 * i / 8, side * 0.62, -0.19 + 0.10 * i / 8)), Vector((0, 1, 0))) for i in range(9)]
    surface('pylon', py, lambda u: 0.44, 0.16, [M_WHITE, M_WHITE])

# ---- pose
h = math.radians(HEADING)
N = Vector((math.cos(h), 0, math.sin(h)))            # nose direction on screen
U = Vector((0, -1, 0))                                # aircraft top -> camera
W0 = U.cross(N).normalized()
N = (Matrix.Rotation(math.radians(-PITCH), 3, W0) @ N).normalized(); U = (Matrix.Rotation(math.radians(-PITCH), 3, W0) @ U).normalized()
U = Matrix.Rotation(math.radians(BANK), 3, N) @ U
W = U.cross(N).normalized()
rot = Matrix((N, W, U)).transposed().to_4x4()
root.matrix_world = Matrix.Translation(POS) @ rot @ Matrix.Scale(SCALE, 4)


# ---- clouds: a bank of soft puffs across the lower part of the frame, behind the aircraft
def puff(x, z, r, y=None):
    y = (1.45 - r * 0.55) if y is None else y
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=64, ring_count=32)
    bpy.ops.object.shade_smooth(); o = bpy.context.object; o.data.materials.append(M_CLOUD)
    d = o.modifiers.new('fluff', 'DISPLACE'); d.texture = CLTEX; d.strength = r * 0.38; d.texture_coords = 'GLOBAL'


CLTEX = bpy.data.textures.new('fluff', 'CLOUDS'); CLTEX.noise_scale = 0.42; CLTEX.noise_depth = 1
for x, z, r in ((-1.55, -1.30, 0.62), (-1.05, -1.02, 0.42), (-0.62, -1.42, 0.52), (-0.20, -1.52, 0.50), (0.22, -1.62, 0.48),
                (0.62, -1.40, 0.46), (1.02, -1.15, 0.50), (1.50, -1.05, 0.56), (1.30, -1.60, 0.60), (-1.75, -0.92, 0.30),
                (0.72, -1.02, 0.26), (-0.72, -0.98, 0.24), (1.80, -0.72, 0.26), (-1.30, -0.62, 0.22), (1.22, -0.70, 0.22), (0.05, -1.22, 0.22), (-1.15, -1.75, 0.50), (-0.25, -1.05, 0.20)):
    puff(x, z + 0.22, r)

# thin high streaks, upper left
M_STREAK = st.mat('streak', (0.20, 0.62, 0.70, 1), rough=1.0)
for x, z, w, hgt in ((-0.75, 1.27, 0.55, 0.022), (-1.05, 1.06, 0.38, 0.018)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, 1.5, z), segments=48, ring_count=16)
    o = bpy.context.object; o.scale = (w, 0.02, hgt); bpy.ops.object.shade_smooth(); o.data.materials.append(M_STREAK)

# soft sun glow, top right (emission fading to transparent)
bpy.ops.mesh.primitive_plane_add(size=2.6, location=(1.25, 1.52, 1.32), rotation=(math.radians(90), 0, 0))
g = bpy.context.object; mg = bpy.data.materials.new('glow'); mg.use_nodes = True; nt = mg.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
out = nt.nodes.new('ShaderNodeOutputMaterial'); mixs = nt.nodes.new('ShaderNodeMixShader')
tr = nt.nodes.new('ShaderNodeBsdfTransparent'); em = nt.nodes.new('ShaderNodeEmission')
em.inputs['Color'].default_value = (1.0, 0.97, 0.80, 1); em.inputs['Strength'].default_value = 1.0
tcg = nt.nodes.new('ShaderNodeTexCoord'); gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'
mpg = nt.nodes.new('ShaderNodeMapping'); mpg.inputs['Scale'].default_value = (2, 2, 2)
pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.2
nt.links.new(tcg.outputs['Object'], mpg.inputs['Vector']); nt.links.new(mpg.outputs['Vector'], gr.inputs['Vector'])
nt.links.new(gr.outputs['Fac'], pw.inputs[0]); nt.links.new(pw.outputs[0], mixs.inputs['Fac'])
nt.links.new(tr.outputs[0], mixs.inputs[1]); nt.links.new(em.outputs[0], mixs.inputs[2]); nt.links.new(mixs.outputs[0], out.inputs['Surface'])
g.data.materials.append(mg); g.visible_shadow = False

st.render(OUT)
