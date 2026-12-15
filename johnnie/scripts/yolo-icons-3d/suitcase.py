"""YOLO27 suitcase icon v2 (simple, front-on). Usage: python3 suitcase.py <colour t|r|g|p> <res> <samples> <out.png>"""
import sys, math
sys.path.insert(0, '/tmp/claude-0/s/370418149795/scratchpad/b3d')
import studio2 as st, bpy, bmesh
from mathutils import Vector

CK = sys.argv[1] if len(sys.argv) > 1 else 'r'
RES = int(sys.argv[2]) if len(sys.argv) > 2 else 256
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 40
OUT = sys.argv[4] if len(sys.argv) > 4 else '/tmp/claude-0/s/370418149795/scratchpad/b3d/v2a/out.png'

st.studio(RES, SAMPLES)

# ---------------------------------------------------------------- dimensions
W, D, H = 2.76, 0.70, 1.96      # body width (x), depth (y), height (z)
R = 0.24                        # body corner radius
ZC = -0.15                      # body centre height (handle on top balances the frame)
FRONT = -D / 2
PANEL = 0.045
FACE = FRONT - PANEL
TOP = ZC + H / 2
SX = 0.74                       # strap x positions (+-)
TILT = math.radians(4)          # top leans toward the camera a touch, so the top edge catches light
TEXT = True

parts = []
def add(o):
    parts.append(o); return o


def leather_grain(m, scale=55.0, strength=0.35, dist=0.006):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = scale
    v.feature = 'DISTANCE_TO_EDGE'
    cl = nt.nodes.new('ShaderNodeMapRange'); cl.inputs['From Max'].default_value = 0.12
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength
    bp.inputs['Distance'].default_value = dist
    nt.links.new(tc.outputs['Object'], v.inputs['Vector'])
    nt.links.new(v.outputs['Distance'], cl.inputs['Value'])
    nt.links.new(cl.outputs['Result'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


M_BODY = leather_grain(st.mat('body', st.COLOURS[CK], rough=0.28, coat=0.7), scale=42, strength=0.32)
M_BODY.node_tree.nodes['Principled BSDF'].inputs['Coat Roughness'].default_value = 0.12
M_LEATHER = leather_grain(st.mat('leather', (0.30, 0.095, 0.025, 1), rough=0.40, coat=0.3), scale=90, strength=0.3)
M_LEATHER_D = st.mat('leather_dark', (0.08, 0.028, 0.010, 1), rough=0.5)
M_BRASS = st.mat('brass', (1.0, 0.58, 0.14, 1), rough=0.32, metal=0.7, coat=0.3)
M_DARK = st.mat('dark', (0.015, 0.012, 0.010, 1), rough=0.6)
M_WHITE = st.mat('white', (0.93, 0.90, 0.82, 1), rough=0.45, coat=0.3)
M_NAVY = st.mat('navy', (0.02, 0.06, 0.16, 1), rough=0.4, coat=0.4)
M_SUN = st.mat('sun', (0.98, 0.50, 0.05, 1), rough=0.4, coat=0.4)
M_BLACK = st.mat('black', (0.012, 0.012, 0.014, 1), rough=0.25, coat=0.8)
M_LEAF = st.mat('leaf', (0.10, 0.62, 0.12, 1), rough=0.4, coat=0.3)
M_YELLOW = st.mat('yellow', (1.0, 0.62, 0.10, 1), rough=0.45, coat=0.3)
M_ORANGE = st.mat('orange', (0.90, 0.20, 0.04, 1), rough=0.45, coat=0.3)
M_TEAL = st.mat('teal', (0.02, 0.30, 0.34, 1), rough=0.4, coat=0.4)
M_PAPER = st.mat('paper', (0.92, 0.84, 0.66, 1), rough=0.7)
M_TAGRED = st.mat('tagred', (0.80, 0.16, 0.10, 1), rough=0.6)
M_STRING = st.mat('string', (0.50, 0.30, 0.14, 1), rough=0.8)
M_SEAM = st.mat('seam', tuple(c * 0.13 for c in st.COLOURS[CK][:3]) + (1,), rough=0.6)
M_STITCH = st.mat('stitch', (0.88, 0.76, 0.55, 1), rough=0.7)


def rrect(w, h, r, n=10):
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def prism(name, pts, depth, material, bevel=0.01, segs=3, hole=None, smooth=True):
    bm = bmesh.new()
    if hole is None:
        vs = [bm.verts.new((x, y, -depth / 2)) for x, y in pts]
        f = bm.faces.new(vs)
        r = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, depth))
    else:
        n = len(pts)
        assert len(hole) == n
        ob = [bm.verts.new((x, y, -depth / 2)) for x, y in pts]; ib = [bm.verts.new((x, y, -depth / 2)) for x, y in hole]
        ot = [bm.verts.new((x, y, depth / 2)) for x, y in pts]; it = [bm.verts.new((x, y, depth / 2)) for x, y in hole]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((ob[i], ob[j], ot[j], ot[i])); bm.faces.new((ib[j], ib[i], it[i], it[j]))
            bm.faces.new((ot[i], ot[j], it[j], it[i])); bm.faces.new((ob[j], ob[i], ib[i], ib[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if bevel > 0:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = segs
        b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50); b.harden_normals = True
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o.data.materials.append(material)
    return add(o)


def rbox(name, size, radius, material, loc=(0, 0, 0), segs=10):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('bevel', 'BEVEL'); b.width = radius; b.segments = segs
    bpy.ops.object.shade_smooth()
    o.data.materials.append(material)
    return add(o)


def cyl(name, radius, depth, material, loc, rot=(0, 0, 0), bevel=0.006, verts=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name
    if bevel > 0:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = 3
        b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(material)
    return add(o)


def sphere(name, radius, material, loc, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=24, ring_count=12)
    o = bpy.context.object; o.name = name; o.scale = scale; bpy.ops.object.shade_smooth()
    o.data.materials.append(material)
    return add(o)


ROT_YZ = (math.radians(90), 0, math.radians(90))
ROT_XZ = (math.radians(90), 0, 0)

# ---------------------------------------------------------------- body
body = rbox('body', (W, D, H), R, M_BODY, loc=(0, 0, ZC), segs=14)
PW, PH, PR = W - 0.26, H - 0.26, 0.30
pn = prism('panel', rrect(PW, PH, PR, 14), 2 * PANEL, M_BODY, bevel=PANEL * 0.9, segs=6)
pn.rotation_euler = ROT_XZ; pn.location = (0, FRONT, ZC)
# lid seam: a fine groove across the front, as in the painted icon
SEAM_Z = TOP - 0.47
rbox('seam', (PW - 0.10, 0.02, 0.024), 0.004, M_SEAM, loc=(0, FACE + 0.006, SEAM_Z), segs=2)

# stitching around the panel
def stitches():
    pts = rrect(PW - 0.20, PH - 0.20, PR - 0.10, 10)
    step, acc, n = 0.11, 0.0, len(pts)
    for i in range(n):
        a = Vector(pts[i]); b_ = Vector(pts[(i + 1) % n]); seg = (b_ - a).length
        if seg < 1e-6: continue
        d = (b_ - a) / seg
        while acc < seg:
            q = a + d * acc
            if abs(abs(q.x) - SX) > 0.19:      # skip under the straps
                o = rbox('stitch', (0.064, 0.012, 0.018), 0.005, M_STITCH, loc=(q.x, FACE - 0.003, ZC + q.y), segs=2)
                o.rotation_euler = (0, -math.atan2(d.y, d.x), 0)
            acc += step
        acc -= seg
stitches()

# ---------------------------------------------------------------- brass corner caps
CAP_R = 0.44
for sx in (-1, 1):
    for sz in (-1, 1):
        sy = -1
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, ZC)); cap = bpy.context.object; cap.name = 'cap'
        cap.scale = (W + 0.06, D + 0.06, H + 0.06); bpy.ops.object.transform_apply(scale=True)
        bv = cap.modifiers.new('bevel', 'BEVEL'); bv.width = R + 0.03; bv.segments = 14
        bpy.ops.object.modifier_apply(modifier='bevel')
        bpy.ops.mesh.primitive_uv_sphere_add(radius=CAP_R, segments=64, ring_count=32,
                                             location=(sx * (W / 2 - 0.02), sy * D / 2, ZC + sz * (H / 2 - 0.02)))
        cutter = bpy.context.object
        bpy.ops.object.select_all(action='DESELECT'); cap.select_set(True)
        bpy.context.view_layer.objects.active = cap
        bo = cap.modifiers.new('bool', 'BOOLEAN'); bo.operation = 'INTERSECT'; bo.object = cutter; bo.solver = 'EXACT'
        bpy.ops.object.modifier_apply(modifier='bool')
        bpy.data.objects.remove(cutter)
        bv = cap.modifiers.new('bevel2', 'BEVEL'); bv.width = 0.014; bv.segments = 2
        bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
        bpy.ops.object.shade_smooth()
        cap.data.materials.clear(); cap.data.materials.append(M_BRASS)
        for pl in cap.data.polygons: pl.material_index = 0
        add(cap)
        for dx, dz in ((0.12, 0.28), (0.28, 0.12)):
            sphere('rivet', 0.036, M_BRASS, (sx * (W / 2 - dx), FRONT - 0.035, ZC + sz * (H / 2 - dz)), scale=(1, 0.55, 1))

# ---------------------------------------------------------------- leather straps with buckles
ST_W, ST_T = 0.25, 0.055
BUCK_Z = SEAM_Z - 0.20
for sx in (-1, 1):
    x = sx * SX
    outer = rrect(D + 2 * ST_T + 0.05, H + 2 * ST_T + 0.05, R + ST_T + 0.025, 12)
    inner = rrect(D - 0.02, H - 0.02, R - 0.01, 12)
    s_ = prism('strap', outer, ST_W, M_LEATHER, bevel=0.014, segs=3, hole=inner)
    s_.rotation_euler = ROT_YZ; s_.location = (x, 0, ZC)
    yb = FRONT - ST_T - 0.025
    zb = BUCK_Z
    fr = prism('buckle', rrect(0.42, 0.32, 0.06, 6), 0.06, M_BRASS, bevel=0.016, hole=rrect(0.26, 0.165, 0.022, 6))
    fr.rotation_euler = ROT_XZ; fr.location = (x, yb - 0.025, zb)
    rbox('prong', (0.046, 0.035, 0.25), 0.014, M_BRASS, loc=(x, yb - 0.04, zb), segs=3)
    rbox('keeper', (ST_W + 0.06, 0.04, 0.07), 0.014, M_LEATHER_D, loc=(x, yb - 0.008, zb - 0.31), segs=3)
    tip = prism('tip', rrect(ST_W - 0.02, 0.58, 0.09, 6), 0.03, M_LEATHER, bevel=0.01)
    tip.rotation_euler = ROT_XZ; tip.location = (x, yb - 0.004, zb - 0.26)
    for ex in (-1, 1):
        zz = ZC - H / 2 + 0.10
        while zz < TOP - 0.08:
            if not (zb - 0.58 < zz < zb + 0.20):
                rbox('sstitch', (0.014, 0.012, 0.05), 0.004, M_STITCH, loc=(x + ex * (ST_W / 2 - 0.034), yb + 0.003, zz), segs=2)
            zz += 0.095
    for k in range(2):
        cyl('hole', 0.019, 0.01, M_DARK, (x, yb - 0.02, zb - 0.38 - 0.09 * k), rot=ROT_XZ, bevel=0, verts=16)

# ---------------------------------------------------------------- handle (squared leather arch, seen front-on)
HX, HH = 0.42, 0.42
hz = TOP + 0.02
def curve(name, pts, material, depth, extrude=0.0, res=5):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = depth; cu.bevel_resolution = res; cu.extrude = extrude; cu.resolution_u = 32; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for p, co in zip(sp.bezier_points, pts):
        p.co = co; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    o.data.materials.append(material); return add(o)
curve('handle', [(-HX, 0, hz - 0.02), (-HX, 0, hz + HH - 0.20), (-HX + 0.07, 0, hz + HH - 0.06), (-HX + 0.20, 0, hz + HH),
                 (HX - 0.20, 0, hz + HH), (HX - 0.07, 0, hz + HH - 0.06), (HX, 0, hz + HH - 0.20), (HX, 0, hz - 0.02)],
      M_LEATHER, 0.08, extrude=0.085, res=6)
for sx in (-1, 1):
    rbox('mount', (0.30, 0.32, 0.14), 0.035, M_BRASS, loc=(sx * HX, 0, TOP + 0.06), segs=4)
    rbox('mount2', (0.21, 0.24, 0.10), 0.035, M_BRASS, loc=(sx * HX, 0, TOP + 0.15), segs=4)

# ---------------------------------------------------------------- centre badge: brass ring, dark disc, green leaf
BZ, BR = ZC - 0.14, 0.35
y = FACE - 0.004
cyl('bd_rim', BR, 0.05, M_BRASS, (0, y - 0.01, BZ), rot=ROT_XZ, bevel=0.02, verts=64)
cyl('bd_in', BR * 0.80, 0.06, M_BLACK, (0, y - 0.012, BZ), rot=ROT_XZ, bevel=0.006, verts=64)
def leaflet(length, width, ang, n=7):
    pts = []
    for i in range(n + 1):
        t = i / n; w = width * math.sin(math.pi * t ** 0.8) * (1 - 0.25 * t); pts.append((w, t * length))
    for i in range(n - 1, 0, -1):
        t = i / n; w = width * math.sin(math.pi * t ** 0.8) * (1 - 0.25 * t); pts.append((-w, t * length))
    o = prism('leaf', pts, 0.016, M_LEAF, bevel=0.004, segs=2)
    o.rotation_euler = (math.radians(90), ang, 0); o.location = (0, y - 0.046, BZ - 0.07)
for ang, ln, wd in ((0, 0.30, 0.042), (38, 0.25, 0.038), (-38, 0.25, 0.038), (76, 0.19, 0.032), (-76, 0.19, 0.032), (112, 0.11, 0.024), (-112, 0.11, 0.024)):
    leaflet(ln, wd, math.radians(ang))
rbox('stem', (0.018, 0.014, 0.10), 0.004, M_LEAF, loc=(0, y - 0.046, BZ - 0.12), segs=2)

# ---------------------------------------------------------------- sticker bottom-left: yellow card with a little palm
def card(x, z, w, h, tilt):
    rot = (math.radians(90), tilt, 0)
    o = prism('sr_rim', rrect(w, h, 0.07, 6), 0.012, M_WHITE, bevel=0.004); o.rotation_euler = rot; o.location = (x, y, z)
    o = prism('sr_in', rrect(w - 0.08, h - 0.08, 0.04, 6), 0.016, M_YELLOW, bevel=0.004); o.rotation_euler = rot; o.location = (x, y - 0.001, z)
    # palm: trunk + five fronds, in the card's own frame
    ca, sa = math.cos(-tilt), math.sin(-tilt)
    def loc(dx, dz): return (x + dx * ca - dz * sa, y - 0.004, z + dx * sa + dz * ca)
    t = prism('trunk', [(-0.026, -0.15), (0.026, -0.15), (0.016, 0.05), (-0.016, 0.05)], 0.014, M_ORANGE, bevel=0)
    t.rotation_euler = rot; t.location = loc(0.0, -0.01)
    for a in (-118, -78, -38, 38, 78, 118):
        f = prism('frond', [(0, 0), (0.034, 0.05), (0.022, 0.12), (0, 0.155), (-0.022, 0.12), (-0.034, 0.05)], 0.014, M_ORANGE, bevel=0)
        f.rotation_euler = (math.radians(90), tilt + math.radians(a), 0); f.location = loc(0.0, 0.04)
card(-W / 2 + 0.32, ZC - 0.52, 0.58, 0.46, math.radians(8))

# ---------------------------------------------------------------- sticker bottom-right: round "27"
RX, RZ, RR = W / 2 - 0.30, ZC - 0.48, 0.30
cyl('st_rim', RR, 0.012, M_WHITE, (RX, y, RZ), rot=ROT_XZ, bevel=0.004, verts=64)
cyl('st_in', RR * 0.84, 0.016, M_TEAL, (RX, y - 0.001, RZ), rot=ROT_XZ, bevel=0.004, verts=64)
if TEXT:
    tc = bpy.data.curves.new('t27', 'FONT'); tc.body = '27'; tc.align_x = 'CENTER'; tc.align_y = 'CENTER'
    tc.size = 0.32; tc.extrude = 0.005; tc.offset = 0.012; tc.space_character = 1.05
    t = bpy.data.objects.new('t27', tc); bpy.context.collection.objects.link(t)
    t.rotation_euler = ROT_XZ; t.location = (RX, y - 0.012, RZ - 0.005)
    t.data.materials.append(M_WHITE); add(t)

# ---------------------------------------------------------------- luggage tag top-right, on a string from the handle
tx, tz = SX - 0.05, TOP - 0.30
ttilt = math.radians(-18)
ty = FRONT - ST_T - 0.075
trot = (math.radians(90), ttilt, 0)
tag = prism('tag', [(-0.15, -0.20), (0.15, -0.20), (0.15, 0.10), (0.07, 0.20), (-0.07, 0.20), (-0.15, 0.10)], 0.024, M_PAPER, bevel=0.008)
tag.rotation_euler = trot; tag.location = (tx, ty, tz)
def onb(dz_): return (tx - dz_ * math.sin(ttilt) * -1 * -1, ty - 0.002, tz + dz_ * math.cos(ttilt))
band = prism('tagband', rrect(0.30, 0.075, 0.002, 2), 0.028, M_TAGRED, bevel=0)
band.rotation_euler = trot; band.location = (tx + 0.10 * math.sin(ttilt), ty - 0.001, tz - 0.10 * math.cos(ttilt))
ex_, ez_ = tx - 0.14 * math.sin(ttilt), tz + 0.14 * math.cos(ttilt)
cyl('eyelet', 0.036, 0.032, M_BRASS, (ex_, ty - 0.002, ez_), rot=ROT_XZ, bevel=0.005, verts=24)
cyl('eyehole', 0.017, 0.036, M_DARK, (ex_, ty - 0.003, ez_), rot=ROT_XZ, bevel=0, verts=16)
curve('string', [(ex_, ty - 0.02, ez_), (ex_ - 0.03, ty - 0.02, ez_ + 0.14), (HX + 0.10, FRONT - 0.06, TOP + 0.02),
                 (HX + 0.02, FRONT + 0.10, TOP + 0.17), (HX, 0.0, TOP + 0.19)], M_STRING, 0.012, res=2)

# ---------------------------------------------------------------- group + tilt
bpy.ops.object.empty_add(location=(0, 0, 0)); root = bpy.context.object; root.name = 'suitcase'
for o in parts: o.parent = root
root.rotation_euler = (TILT, 0, 0)

st.render(OUT)
