"""Paints the map for the pin icon in screen space (u right, v up, 0..1 = the visible square), after the painted original.
Pale land, white roads, one yellow road, light blue-teal water with fine contour lines, a dotted route."""
import math
from PIL import Image, ImageDraw, ImageFilter

S = 1536; SS = 2
LAND = (232, 240, 234)
BLOCK = (212, 226, 220)
ROAD = (255, 255, 255)
WATER = (110, 196, 210)       # a lighter tint of the app's field blue-teal
WATER_M = (98, 188, 204)
WATER_D = (86, 180, 198)
SHORE = (236, 244, 240)
CONTOUR = (190, 232, 238)
MAIN = (246, 190, 50)
MAIN_EDGE = (214, 156, 40)
MAIN_DASH = (255, 236, 170)
ROUTE = (226, 70, 60)


def P(u, v):  # original-pixel coords (0..512, y down) -> texture px
    return (u / 512 * S * SS, v / 512 * S * SS)


def bez(p0, p1, p2, p3, n=200):
    out = []
    for i in range(n + 1):
        t = i / n; a = 1 - t
        out.append((a**3 * p0[0] + 3 * a * a * t * p1[0] + 3 * a * t * t * p2[0] + t**3 * p3[0],
                    a**3 * p0[1] + 3 * a * a * t * p1[1] + 3 * a * t * t * p2[1] + t**3 * p3[1]))
    return out


def stroke(d, pts, width, fill):
    """Clean round stroke: densely stamped discs (no joint artefacts)."""
    w = width / 512 * S * SS / 2
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(int(math.hypot(x1 - x0, y1 - y0) / max(width * 0.08, 0.2)), 1)
        for i in range(n + 1):
            x, y = P(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)
            d.ellipse((x - w, y - w, x + w, y + w), fill=fill)


def blob(cx, cy, rx, ry, k=1.0, wob=(0.0, 0.0), n=240):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        r = 1 + wob[0] * math.sin(2 * a + 0.7) + wob[1] * math.sin(3 * a + 2.0)
        pts.append(P(cx + rx * k * r * math.cos(a), cy + ry * k * r * math.sin(a)))
    return pts


def make(path, tip=(0.5, 0.165)):
    im = Image.new('RGB', (S * SS, S * SS), LAND)
    d = ImageDraw.Draw(im)
    # faint blocks
    for (x0, y0, x1, y1) in [(0, 0, 105, 100), (140, 0, 290, 105), (0, 140, 110, 270), (140, 140, 300, 270), (190, 330, 360, 512), (410, 300, 512, 512)]:
        d.rounded_rectangle((*P(x0, y0), *P(x1, y1)), radius=10 * SS, fill=BLOCK)
    # white roads
    stroke(d, [(108, -10), (124, 120), (150, 300)], 22, ROAD)
    stroke(d, [(-10, 128), (124, 120), (300, 112)], 20, ROAD)
    stroke(d, [(440, 190), (410, 300), (365, 530)], 22, ROAD)
    stroke(d, [(150, 300), (190, 420), (210, 530)], 18, ROAD)
    # water: top-right bay and bottom-left bay, with shore line and contour rings
    for (cx, cy, rx, ry, wob) in [(455, 70, 175, 165, (0.06, 0.04)), (10, 470, 170, 150, (0.08, 0.05))]:
        d.polygon(blob(cx, cy, rx, ry, 1.035, wob), fill=SHORE)
        d.polygon(blob(cx, cy, rx, ry, 1.0, wob), fill=WATER)
        d.polygon(blob(cx, cy, rx, ry, 0.66, wob), fill=WATER_M)
        d.polygon(blob(cx, cy, rx, ry, 0.36, wob), fill=WATER_D)
        for k in (0.86, 0.66, 0.36):
            ring = blob(cx, cy, rx, ry, k, wob)
            d.line(ring + ring[:1], fill=CONTOUR, width=int(1.6 / 512 * S * SS))
    # yellow road with a dashed centre line
    main = bez((-10, 296), (150, 300), (330, 296), (530, 250))
    stroke(d, main, 34, MAIN_EDGE); stroke(d, main, 28, MAIN)
    for i in range(4, len(main) - 8, 14):
        stroke(d, main[i:i + 7], 3, MAIN_DASH)
    # target rings under the tip (flattened: seen from slightly above)
    tx, ty = tip[0] * 512, (1 - tip[1]) * 512
    for rx, col in ((74, (130, 176, 184)), (70, LAND), (42, (104, 158, 170)), (37, LAND), (20, (56, 120, 138))):
        d.ellipse((*P(tx - rx, ty - rx * 0.30), *P(tx + rx, ty + rx * 0.30)), fill=col)
    # dotted route from the tip to a marker by the far road
    route = bez((tx + 30, ty + 4), (tx + 130, ty - 5), (430, 340), (455, 240), n=400)
    acc, last, dots = 0.0, route[0], [route[0]]
    for q in route[1:]:
        acc += math.hypot(q[0] - last[0], q[1] - last[1]); last = q
        if acc >= 15: dots.append(q); acc = 0
    for q in dots[:-1]:
        x, y = P(*q); r = 4.6 / 512 * S * SS
        d.ellipse((x - r, y - r, x + r, y + r), fill=ROUTE)
    x, y = P(455, 240)
    for r, col in ((15, ROUTE), (10.5, ROAD), (6, ROUTE)):
        r = r / 512 * S * SS; d.ellipse((x - r, y - r, x + r, y + r), fill=col)
    im = im.resize((S, S), Image.LANCZOS)
    im.save(path)
    return path


if __name__ == '__main__':
    make('/tmp/claude-0/s/370418149795/scratchpad/b3d/v2a/map2.png')
