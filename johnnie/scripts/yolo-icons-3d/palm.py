"""PALM icon v3: the original painted beach-at-sunset composition rebuilt in 3D.
Usage: python3 palm.py <colour t|r|g|p> <res> <samples> <out.png>
Camera = studio2's orthographic front camera, untouched. The sea is a real glossy plane sloping up to the horizon,
the sky/sun is a plane just in front of the studio wall, everything else is geometry in between."""
import sys, math, random
sys.path.insert(0, '/tmp/claude-0/s/370418149795/scratchpad/b3d')
import studio2 as st, bpy
from mathutils import Vector

CK = sys.argv[1] if len(sys.argv) > 1 else 'r'
RES = int(sys.argv[2]) if len(sys.argv) > 2 else 256
SMP = int(sys.argv[3]) if len(sys.argv) > 3 else 40
OUT = sys.argv[4] if len(sys.argv) > 4 else '/tmp/claude-0/s/370418149795/scratchpad/b3d/v2b/palm.png'

st.studio(RES, SMP)
COL = st.COLOURS[CK]
random.seed(3)

ZH = -0.62                    # horizon height on screen
SUN = (-0.27, ZH)             # sun centre (half hidden by the sea)
SUN_R = 0.66
Y_SKY, Y_HOR = 1.55, 1.50
SLOPE = math.radians(16)      # the sea plane rises toward the horizon by this angle


def sea_z(y): return ZH - (Y_HOR - y) * math.tan(SLOPE)
def sea_y(z): return Y_HOR - (ZH - z) / math.tan(SLOPE)


def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
    return o


def sphere(loc, r, m, scale=(1, 1, 1), seg=48, rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(m)
    if rot: o.rotation_euler = rot
    return smooth(o)


def mesh_obj(name, verts, faces, mats):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    return o


def emit_mat(name, color, strength=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = 1.0
    b.inputs['Specular IOR Level'].default_value = 0.0
    b.inputs['Emission Color'].default_value = color; b.inputs['Emission Strength'].default_value = strength
    return m


# ---------- sky: vertical gradient (deep teal -> paradise teal -> warm yellow) with the sun disc and its glow ----------
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, Y_SKY, 0), rotation=(math.radians(90), 0, 0))
sky = bpy.context.object; sky.scale = (6, 6, 1)
M_SKY = emit_mat('sky', (1, 1, 1, 1)); nt = M_SKY.node_tree; b = nt.nodes['Principled BSDF']
geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
nt.links.new(geo.outputs['Position'], sep.inputs[0])
mp = nt.nodes.new('ShaderNodeMapRange'); mp.inputs['From Min'].default_value = ZH; mp.inputs['From Max'].default_value = 1.7
nt.links.new(sep.outputs['Z'], mp.inputs['Value'])
ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.interpolation = 'EASE'
els = ramp.color_ramp.elements
els[0].position = 0.0; els[0].color = (1.00, 0.55, 0.20, 1)
els[1].position = 1.0; els[1].color = (0.012, 0.19, 0.26, 1)
for pos, col in ((0.14, (0.90, 0.72, 0.36, 1)), (0.30, (0.42, 0.66, 0.52, 1)), (0.50, (0.11, 0.50, 0.58, 1)), (0.75, (0.035, 0.30, 0.39, 1))):
    e = els.new(pos); e.color = col
nt.links.new(mp.outputs['Result'], ramp.inputs['Fac'])
# radial sun
comb = nt.nodes.new('ShaderNodeCombineXYZ'); comb.inputs['X'].default_value = SUN[0]; comb.inputs['Y'].default_value = Y_SKY; comb.inputs['Z'].default_value = SUN[1]
dist = nt.nodes.new('ShaderNodeVectorMath'); dist.operation = 'DISTANCE'
nt.links.new(geo.outputs['Position'], dist.inputs[0]); nt.links.new(comb.outputs[0], dist.inputs[1])
mp2 = nt.nodes.new('ShaderNodeMapRange'); mp2.inputs['From Min'].default_value = 0; mp2.inputs['From Max'].default_value = 2.0
nt.links.new(dist.outputs['Value'], mp2.inputs['Value'])
r2 = nt.nodes.new('ShaderNodeValToRGB'); e2 = r2.color_ramp.elements
e2[0].position = 0.0; e2[0].color = (1, 1, 1, 1); e2[1].position = 1.0; e2[1].color = (0, 0, 0, 1)
for pos, v in ((SUN_R / 2 - 0.012, 1.0), (SUN_R / 2 + 0.012, 0.38), (0.55, 0.12)):
    e = e2.new(pos); e.color = (v, v, v, 1)
nt.links.new(mp2.outputs['Result'], r2.inputs['Fac'])
mix = nt.nodes.new('ShaderNodeMixRGB'); mix.inputs['Color2'].default_value = (1.0, 0.95, 0.66, 1)
nt.links.new(r2.outputs['Color'], mix.inputs['Fac']); nt.links.new(ramp.outputs['Color'], mix.inputs['Color1'])
nt.links.new(mix.outputs['Color'], b.inputs['Emission Color'])
r3 = nt.nodes.new('ShaderNodeValToRGB'); e3 = r3.color_ramp.elements
e3[0].position = SUN_R / 2 - 0.012; e3[0].color = (1, 1, 1, 1); e3[1].position = SUN_R / 2 + 0.012; e3[1].color = (0, 0, 0, 1)
nt.links.new(mp2.outputs['Result'], r3.inputs['Fac'])
ma = nt.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = 0.3; ma.inputs[2].default_value = 1.0
nt.links.new(r3.outputs['Color'], ma.inputs[0]); nt.links.new(ma.outputs[0], b.inputs['Emission Strength'])
sky.data.materials.append(M_SKY)

# ---------- sea: a glossy plane sloping up to the horizon; real reflection of the sky and sun, broken by ripples ----------
Y_FRONT = -4.2
LEN = (Y_HOR - Y_FRONT) / math.cos(SLOPE)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, (Y_HOR + Y_FRONT) / 2, (ZH + sea_z(Y_FRONT)) / 2), rotation=(SLOPE, 0, 0))
sea = bpy.context.object; sea.scale = (6, LEN, 1)
M_SEA = st.mat('sea', (0.010, 0.20, 0.25, 1), rough=0.08, coat=0.0, IOR=1.6)
nt = M_SEA.node_tree; b = nt.nodes['Principled BSDF']
tc = nt.nodes.new('ShaderNodeTexCoord'); mapn = nt.nodes.new('ShaderNodeMapping')
mapn.inputs['Scale'].default_value = (6 * 2.2, LEN * 15, 1)
noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 1.0; noise.inputs['Detail'].default_value = 2.0
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.45; bump.inputs['Distance'].default_value = 0.05
nt.links.new(tc.outputs['Object'], mapn.inputs['Vector']); nt.links.new(mapn.outputs['Vector'], noise.inputs['Vector'])
nt.links.new(noise.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
# body colour: lighter toward the horizon (emission so the studio lights do not decide it)
sx = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sx.inputs[0])
rs = nt.nodes.new('ShaderNodeValToRGB'); es = rs.color_ramp.elements
es[0].position = 0.0; es[0].color = (0.002, 0.10, 0.13, 1); es[1].position = 1.0; es[1].color = (0.02, 0.36, 0.38, 1)
mp3 = nt.nodes.new('ShaderNodeMapRange'); mp3.inputs['From Min'].default_value = 0.15; mp3.inputs['From Max'].default_value = 0.5
nt.links.new(sx.outputs['Y'], mp3.inputs['Value']); nt.links.new(mp3.outputs['Result'], rs.inputs['Fac'])
nt.links.new(rs.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0.45
nt.links.new(rs.outputs['Color'], b.inputs['Base Color'])
sea.data.materials.append(M_SEA)

# ---------- materials ----------
M_SAND = st.mat('sand', (0.86, 0.46, 0.17, 1), rough=0.75)
M_FOAM = st.mat('foam', (0.92, 0.95, 0.93, 1), rough=0.5)
M_SHAL = st.mat('shallow', (0.10, 0.55, 0.55, 1), rough=0.15, coat=0.5)
M_TR1 = st.mat('trunk1', (0.36, 0.17, 0.07, 1), rough=0.6, coat=0.15)
M_TR2 = st.mat('trunk2', (0.22, 0.095, 0.04, 1), rough=0.6, coat=0.15)
M_L1 = st.mat('leaf1', (0.035, 0.36, 0.085, 1), rough=0.40, coat=0.4)
M_L2 = st.mat('leaf2', (0.10, 0.50, 0.10, 1), rough=0.40, coat=0.4)
M_L3 = st.mat('leaf3', (0.012, 0.20, 0.07, 1), rough=0.45, coat=0.3)
M_RIB = st.mat('rib', (0.30, 0.48, 0.10, 1), rough=0.4, coat=0.3)
M_COCO = st.mat('coco', (0.27, 0.12, 0.04, 1), rough=0.35, coat=0.7)
M_COCOG = st.mat('cocog', (0.22, 0.30, 0.05, 1), rough=0.35, coat=0.7)
M_WHITE = st.mat('white', (0.90, 0.88, 0.82, 1), rough=0.35, coat=0.5)
M_WOOD = st.mat('wood', (0.25, 0.11, 0.04, 1), rough=0.4, coat=0.5)
M_SAIL = st.mat('sail', COL, rough=0.40, coat=0.5)
M_ISLE = st.mat('isle', (0.010, 0.12, 0.13, 1), rough=0.8)
M_CLOUD = emit_mat('cloud', (0.80, 0.86, 0.80, 1), 0.85)
M_CLOUDW = emit_mat('cloudw', (1.0, 0.70, 0.46, 1), 0.95)

# ---------- sand spit in the lower right corner (+ foam line and a band of shallow water) ----------
SC = Vector((1.72, -1.55, -2.03))
SR = (2.62, 1.75, 1.00)
sphere(SC, 1.0, M_SAND, SR, seg=96)
sphere(SC + Vector((0, 0.3, 0)), 1.0, M_FOAM, (SR[0] * 1.012, SR[1], SR[2] * 1.022), seg=96)
sphere(SC + Vector((0, 0.6, 0)), 1.0, M_SHAL, (SR[0] * 1.05, SR[1], SR[2] * 1.07), seg=96)


def sand_z(x, y):
    return SC.z + SR[2] * math.sqrt(max(1 - ((x - SC.x) / SR[0]) ** 2 - ((y - SC.y) / SR[1]) ** 2, 0))


# little mound at the foot of the trunk and the fallen coconut
BASE = Vector((0.80, -1.65, 0)); BASE.z = sand_z(BASE.x, BASE.y) - 0.03
sphere(BASE + Vector((0.02, -0.05, -0.10)), 1.0, M_SAND, (0.40, 0.30, 0.18))
sphere((1.22, -2.0, sand_z(1.22, -2.0) + 0.07), 0.10, M_COCO, (1.12, 1, 0.92), rot=(0, 0.4, 0))

# ---------- trunk: many chunky rings along a leaning curve ----------
CROWN = Vector((0.11, -1.65, 0.62))
P0, P1, P2 = BASE, Vector((0.60, -1.65, -0.35)), CROWN


def bez(t): return (1 - t) ** 2 * P0 + 2 * t * (1 - t) * P1 + t * t * P2
def bez_d(t): return (2 * (1 - t) * (P1 - P0) + 2 * t * (P2 - P1)).normalized()


NSEG = 24
for i in range(NSEG):
    t0, t1 = i / NSEG, (i + 1) / NSEG
    tm = (t0 + t1) / 2
    p = bez(tm); d = bez_d(tm)
    r = 0.165 - 0.080 * tm ** 0.8 + 0.05 * max(0, 1 - tm * 7) ** 2
    h = (bez(t1) - bez(t0)).length * 1.12
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=r * 0.90, radius2=r * 1.08, depth=h, location=p)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(M_TR1 if i % 2 == 0 else M_TR2)
    bv = o.modifiers.new('bev', 'BEVEL'); bv.width = 0.018; bv.segments = 3; bv.limit_method = 'ANGLE'
    smooth(o)

# ---------- fronds: arching midrib with two rows of hanging leaflets ----------
Z = Vector((0, 0, 1))


def frond(az, el, L, droop, m, LL=0.34, NL=24, wl=0.034):
    az, el, droop = math.radians(az), math.radians(el), math.radians(droop)
    h = Vector((math.cos(az), -math.sin(az), 0))
    N = 40; pts = []; tans = []
    p = CROWN.copy()
    for i in range(N + 1):
        t = i / N
        phi = el - droop * t ** 1.25
        tg = h * math.cos(phi) + Z * math.sin(phi)
        if i: p = p + tg * (L / N)
        pts.append(p.copy()); tans.append(tg)
    # midrib tube
    cu = bpy.data.curves.new('rib', 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(N)
    for i, q in enumerate(pts):
        sp.points[i].co = (q.x, q.y, q.z, 1); sp.points[i].radius = 1.0 - 0.75 * i / N
    cu.bevel_depth = 0.022; cu.bevel_resolution = 3
    o = bpy.data.objects.new('rib', cu); bpy.context.collection.objects.link(o); cu.materials.append(M_RIB)
    # leaflets
    verts, faces = [], []
    for k in range(NL):
        t = 0.10 + 0.90 * (k + 0.5) / NL
        f = t * N; i = min(int(f), N - 1); q = pts[i].lerp(pts[i + 1], f - i); tg = tans[i]
        side0 = tg.cross(Z)
        if side0.length < 1e-3: side0 = Vector((0, -1, 0))
        side0.normalize()
        ll = LL * (math.sin(math.pi * (0.10 + 0.84 * t))) ** 0.55 * (0.9 + 0.2 * random.random())
        for sgn in (-1, 1):
            d = (side0 * sgn * 0.75 + tg * 0.45 - Z * 0.25).normalized()
            wv = tg * wl * (1.0 if t < 0.9 else 0.7)
            c = q.copy(); base = len(verts); S = 5
            for j in range(S + 1):
                u = j / S
                w = (1 - u) ** 0.6 * 1.0 if j < S else 0.06
                verts += [c - wv * w, c + wv * w]
                d = (d - Z * 0.33).normalized()       # gravity: each step hangs a bit more
                c = c + d * (ll / S)
            for j in range(S):
                a = base + 2 * j
                faces.append((a, a + 1, a + 3, a + 2))
    lo = mesh_obj('leaflets', verts, faces, [m])
    so = lo.modifiers.new('sol', 'SOLIDIFY'); so.thickness = 0.014; so.offset = 0
    smooth(lo)


# back layer first (darker), then sides, then front
frond(250, 55, 1.25, 85, M_L3)
frond(290, 50, 1.25, 85, M_L3)
frond(205, 30, 1.50, 95, M_L3)
frond(-25, 30, 1.50, 95, M_L3)

frond(178, 42, 1.62, 100, M_L1)
frond(4, 40, 1.62, 100, M_L1)
frond(165, 14, 1.70, 100, M_L2)
frond(12, 12, 1.50, 100, M_L2)
frond(150, 66, 1.35, 95, M_L2)
frond(30, 66, 1.35, 95, M_L2)
frond(108, 62, 1.30, 92, M_L1)
frond(68, 64, 1.25, 95, M_L1)
frond(140, -8, 1.45, 75, M_L1)
frond(40, -10, 1.20, 75, M_L1)

# crown knot + coconuts
sphere(CROWN + Vector((0, -0.02, -0.02)), 0.10, M_TR2)
for dx, dy, dz, r, m in ((-0.10, -0.10, -0.13, 0.085, M_COCO), (0.08, -0.12, -0.12, 0.085, M_COCO),
                         (-0.02, -0.16, -0.22, 0.082, M_COCOG), (0.15, -0.06, -0.23, 0.075, M_COCOG)):
    sphere(CROWN + Vector((dx, dy, dz)), r, m, (1, 1, 1.1))

# ---------- sailboat on the horizon (coloured main sail) ----------
BZ = -0.74; BY = sea_y(BZ); BX = -0.17; K = 1.25
def bp(x, z, dy=0.0): return Vector((BX + x * K, BY + dy, BZ + z * K))
sphere(bp(0, 0.02), 1.0, M_WHITE, (0.19 * K, 0.06 * K, 0.045 * K))
bpy.ops.mesh.primitive_cylinder_add(radius=0.009 * K, depth=0.50 * K, location=bp(0.01, 0.28))
bpy.context.object.data.materials.append(M_WOOD)


def tri(pts, m, th=0.03):
    o = mesh_obj('sail', pts, [(0, 1, 2)], [m])
    so = o.modifiers.new('sol', 'SOLIDIFY'); so.thickness = th; so.offset = 0
    bv = o.modifiers.new('bev', 'BEVEL'); bv.width = 0.008; bv.segments = 2
    return o


tri([bp(0.035, 0.08, -0.02), bp(0.26, 0.08, -0.02), bp(0.035, 0.54, -0.02)], M_SAIL)
tri([bp(-0.015, 0.08, -0.02), bp(-0.16, 0.08, -0.02), bp(-0.015, 0.40, -0.02)], M_WHITE)

# ---------- island silhouette with two tiny palms, far right on the horizon ----------
IY = 1.36; IZ = sea_z(IY)
sphere((1.42, IY, IZ - 0.005), 1.0, M_ISLE, (0.36, 0.05, 0.055))
for px, hh in ((1.30, 0.13), (1.47, 0.09)):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.008, depth=hh, location=(px, IY, IZ + 0.04 + hh / 2))
    bpy.context.object.data.materials.append(M_ISLE)
    for a in (-55, -20, 20, 55):
        ar = math.radians(a)
        sphere((px + 0.035 * math.sin(ar), IY, IZ + 0.04 + hh + 0.012 * math.cos(ar) - 0.008), 1.0, M_ISLE,
               (0.042, 0.01, 0.011), seg=16, rot=(0, math.radians(a * 0.55), 0))

# ---------- thin clouds ----------
def cloud(cx, cz, w, hgt, m, n=7):
    for i in range(n):
        u = (i + 0.5) / n * 2 - 1
        r = hgt * (1 - 0.75 * u * u) * (0.8 + 0.4 * random.random())
        sphere((cx + u * w * 0.8, 1.46, cz + 0.02 * math.sin(i * 2.1)), 1.0, m, (w * 0.34, 0.02, r), seg=32)


cloud(1.05, 1.20, 0.62, 0.055, M_CLOUD)
cloud(-1.42, 0.86, 0.42, 0.045, M_CLOUD, n=5)
cloud(-0.30, -0.30, 0.55, 0.022, M_CLOUDW, n=5)
cloud(-0.75, -0.42, 0.40, 0.016, M_CLOUDW, n=4)

# ---------- two distant birds ----------
for bx, bz, k in ((-1.45, 0.20, 1.0), (-1.27, 0.31, 0.75)):
    for sgn in (-1, 1):
        sphere((bx + sgn * 0.05 * k, 1.44, bz + 0.012 * k), 1.0, M_ISLE, (0.058 * k, 0.01, 0.011 * k), seg=16, rot=(0, sgn * 0.42, 0))

st.render(OUT)
