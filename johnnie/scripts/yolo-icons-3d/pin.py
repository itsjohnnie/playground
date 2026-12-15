"""YOLO27 pin icon v2: the original painted composition in 3D (glossy pin standing on a map that fills the frame).
Usage: python3 pin.py <colour t|r|g|p> <res> <samples> <out.png>"""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, '/tmp/claude-0/s/370418149795/scratchpad/b3d'); sys.path.insert(0, HERE)
import studio2 as st, bpy, bmesh
from mathutils import Vector
import maptex2

CK = sys.argv[1] if len(sys.argv) > 1 else 'r'
RES = int(sys.argv[2]) if len(sys.argv) > 2 else 256
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 40
OUT = sys.argv[4] if len(sys.argv) > 4 else os.path.join(HERE, 'pin_out.png')

st.studio(RES, SAMPLES)

# ---------------------------------------------------------------- layout (screen x, z as in the painted icon)
TIP = Vector((0.0, -0.75, -1.14))      # where the pin touches the map
R_HEAD, H_HEAD, R_HOLE = 0.82, 1.47, 0.33
T_HEAD = 0.30                          # half thickness
EDGE_OUT, EDGE_IN, PUFF = 0.42, 0.15, 2.2
SLOPE = math.radians(58)               # the map leans back by this much from horizontal
HALF = 1.95                            # map half-size on screen


def map_y(z):
    return TIP.y + (z - TIP.z) / math.tan(SLOPE)


# ---------------------------------------------------------------- map: a leaning sheet, texture laid out in screen space
def build_map():
    me = bpy.data.meshes.new('map'); bm = bmesh.new(); uvl = bm.loops.layers.uv.new('uv')
    co = [(-HALF, -HALF), (HALF, -HALF), (HALF, HALF), (-HALF, HALF)]
    vs = [bm.verts.new((x, map_y(z), z)) for x, z in co]
    f = bm.faces.new(vs)
    for l, (x, z) in zip(f.loops, co):
        l[uvl].uv = ((x + 1.7) / 3.4, (z + 1.7) / 3.4)     # uv 0..1 = the visible square
    bm.normal_update()
    if f.normal.y > 0: f.normal_flip()
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('map', me); bpy.context.collection.objects.link(ob)
    tex = maptex2.make(os.path.join(HERE, 'map2.png'), tip=((TIP.x + 1.7) / 3.4, (TIP.z + 1.7) / 3.4))
    m = bpy.data.materials.new('mapmat'); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(tex); img.extension = 'EXTEND'
    nt.links.new(img.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.6
    me.materials.append(m)
    return ob


# ---------------------------------------------------------------- pin: plump teardrop with a round hole cut through
def outline_r(off):
    """Distance from the head centre to the outline, 'off' = angle from straight down."""
    al = math.acos(R_HEAD / H_HEAD)
    if off >= al: return R_HEAD, 1.0
    r = R_HEAD / math.cos(al - off)
    cap = H_HEAD - 0.035; k = 0.12                       # round the very tip
    h = max(k - abs(r - cap), 0) / k
    return min(r, cap) - h * h * k * 0.25, math.cos(al - off)


def prof(q):
    q = min(max(q, 0.0), 1.0)
    return (1 - (1 - q) ** PUFF) ** (1 / PUFF)


def build_pin(colour):
    NA, NS = 144, 40
    me = bpy.data.meshes.new('pin'); bm = bmesh.new()
    rings = []
    for i in range(NA):
        th = -math.pi / 2 + 2 * math.pi * i / NA
        d = Vector((math.cos(th), math.sin(th)))
        off = abs((th + math.pi / 2 + math.pi) % (2 * math.pi) - math.pi)
        r, k = outline_r(off)
        ring = []
        for j in range(NS):
            ph = 2 * math.pi * j / NS
            w = (1 - math.cos(ph)) / 2
            w = w ** 0.75                                   # more loops near the hole rim
            side = 1 if ph <= math.pi else -1
            rr = R_HOLE + (r - R_HOLE) * w
            hgt = T_HEAD * min(prof((r - rr) * k / EDGE_OUT), prof((rr - R_HOLE) / EDGE_IN))
            ring.append(bm.verts.new((d.x * rr, -side * hgt, H_HEAD + d.y * rr)))
        rings.append(ring)
    for i in range(NA):
        for j in range(NS):
            f = bm.faces.new((rings[i][j], rings[(i + 1) % NA][j], rings[(i + 1) % NA][(j + 1) % NS], rings[i][(j + 1) % NS]))
            f.smooth = True
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('pin', me); bpy.context.collection.objects.link(ob)
    sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = sub.render_levels = 2
    m = st.mat('pinbody', colour, rough=0.22, coat=1.0)
    b = m.node_tree.nodes['Principled BSDF']
    if 'Coat Roughness' in b.inputs: b.inputs['Coat Roughness'].default_value = 0.09
    me.materials.append(m)
    return ob


build_map()
pin = build_pin(st.COLOURS[CK])
pin.location = TIP
pin.rotation_euler = (math.radians(-5), 0, 0)     # head leans back a touch: seen from slightly above

st.render(OUT)
