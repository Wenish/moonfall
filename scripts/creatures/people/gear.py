"""
What fighters wear over their clothes: armor, pouches, combat boots, masks, helmets, hoods. Cut out of what grows from the body, so it fits every pose. Edges
are straight and corners sharp on purpose: soft round pieces make a doll of anyone.
"""
import math
import numpy as np
from kit.field import *
from kit.field import F, Field
from .part import Part, rgb, step, mix, draw, line
from .figure import unit
from .clothes import folds, trousers, sheet, near_line

_grown = lambda f, by, g: Field(g, f.low - by, f.high + by)


def _edged(edge, trim, glow, paint, inset=0.0055, wide=0.0016):
    """A worn light border, and inside it a line of `trim` if there is one."""
    def f(t):
        e = edge(t.p); k = step(-0.0034, -0.0010, e) * 0.60 * t.open; t.color[:] = mix(t.color, np.clip(t.color * 1.5 + 0.06, 0, 1), k)
        if trim is not None: draw(t, line(e + inset, wide), trim, glow)
        if paint: paint(t)
    return f


def guard(fig, limb, i, t0, t1, color, face=90, span=70, taper=(0.75, 0.55), point=(0.0, 0.0), loose=0.013, thick=0.008, ridge=0.008, mat="suit", tris=90, name=None, trim=None, glow=1, paint=None, **more):
    """
    A piece of armor on an arm or leg from `t0` to `t1` along it (0.5 is elbow or knee). `face` is the way it looks: 0 out, 90 to the front. It reaches
    `span` degrees to both sides, times `taper` at its two ends. `point` makes its ends run to a point, `ridge` gives it an edge down the middle.
    """
    body = (fig.arm if limb == "arm" else fig.leg)[i]; r, long = (0.040, 0.40) if limb == "arm" else (0.060, 0.62)
    def edge(p):
        t, a = fig.limb_of(limb, i, p); d = np.abs((a - face + 180) % 360 - 180); u = np.clip((t - t0) / (t1 - t0), 0, 1); k = d / span; e = (d - span * np.interp(u, [0, 0.5, 1], [taper[0], 1, taper[1]])) * math.pi / 180 * r
        return np.maximum(e, np.maximum(t0 + point[0] * k - t, t - t1 + point[1] * k) * long)
    def f(p):
        t, a = fig.limb_of(limb, i, p); d = np.abs((a - face + 180) % 360 - 180); e = edge(p); s = body(p) - loose - thick - ridge * np.clip(1 - d / span, 0, 1)
        return (np.maximum(np.maximum(s, e), (s + e + 0.005) * 0.72) * 0.9).astype(F)
    return Part(_grown(body, loose + thick + ridge + 0.01, f), mat, color, tris, name or f"guard-{limb}{i}-{int(t0 * 100)}-{face}", 0.0034, paint=_edged(edge, trim, glow, paint), stroke=1.2, **more)


def pauldron(fig, i, color, size=1.0, layers=1, drop=0.34, deep=0.105, out=0.0, trim=None, glow=1, mat="suit", tris=110, paint=None, name="pauldron", up=1.0, **more):
    """
    A hard plate over a shoulder, or `layers` of them down the arm. `drop` is how far it follows the arm (0 stays with the chest), `up` how high its outer edge
    rises, 1.6 for a horn.
    """
    k = 1 if i == 0 else -1; a, d = fig.spot("arm", i, 0.2); up_ = unit(fig.chest @ v(0, 1, 0)); y = unit(up_ * (1 - drop) - d * drop); m = frame(y, fig.chest @ v(0, 0, 1)); big = size * (1.30 if fig.sex == "m" else 1.0) * (0.7 + 0.3 * fig.muscle); parts = []
    for n in range(layers):
        g = big * (1 - 0.13 * n); h = [(-0.030, 0.034), (0.012, 0.052), (0.054, 0.058 * up), (0.078, 0.020), (0.070, -0.052), (0.056, -0.062), (0.050, -0.010), (-0.020, 0.008)]; flat = outline([(x * k, y_) for x, y_ in h]); at = fig.shoulder[i] + (m @ v(k * (out + 0.004 - 0.006 * n), 0.006 - 0.052 * n * size, 0)); w = deep * (1 - 0.10 * n)
        body = plate(flat, w, 0.007); trimmed = both(both(body, half((0, 0, w * 0.40), (-0.35 * k, -0.15, 1))), half((0, 0, -w * 0.40), (-0.35 * k, -0.15, -1))); inv = lambda q, at=at, g=g: ((np.asarray(q, float) - at) @ m) / g
        def painted(t, inv=inv, flat=flat, w=w):
            x, y_, z = inv(t.p).T; e = flat(x.astype(F), y_.astype(F)); face_ = np.abs(z) < w * 0.33; t.color[:] = mix(t.color, np.clip(t.color * 1.5 + 0.06, 0, 1), np.clip(step(-0.0040, -0.0015, e) * (~face_) + line(np.abs(z) - w * 0.40, 0.002), 0, 1) * 0.5)
            if trim is not None: draw(t, line(np.abs(z) - w * 0.27, 0.0022) * (x * k > 0.0), trim, glow)
            if paint: paint(t, x * k, y_, z)
        parts.append(Part(move(trimmed, at, m, g), mat, color, tris, f"{name}{i}{n}", 0.0034, paint=painted, stroke=1.2, **more))
    return parts


def plating(fig, points, color, front=True, loose=0.014, thick=0.009, ridge=0.0, on=None, mirrored=True, hips=False, mat="suit", tris=150, name="plating", trim=None, glow=1, paint=None, **more):
    """
    A flat outline laid on the trunk: chest and back plates, vests, lapels. `points` are (x, y) on a chest that stands straight, y as in TRUNK: 0.735 is the waist, 0.96
    the shoulders. With `mirrored` only the half at x >= 0, from the top down.
    """
    pts = [tuple(p) for p in points]; pts = pts + [(-x, y) for x, y in reversed(pts) if x > 1e-6] if mirrored else pts; flat = outline(pts); body = on or fig.trunk; way = 1 if front else -1; w = max(abs(x) for x, _ in pts); inner = fig.hips_of if hips else fig.chest_of
    def edge(p): q = inner(p).astype(F); return flat(q[:, 0], q[:, 1])
    def f(p):
        q = inner(p).astype(F); e = np.maximum(flat(q[:, 0], q[:, 1]), 0.012 - q[:, 2] * way); s = body(p) - loose - thick - ridge * np.clip(1 - np.abs(q[:, 0]) / w, 0, 1); return (np.maximum(np.maximum(s, e), (s + e + 0.005) * 0.72) * 0.92).astype(F)
    return Part(_grown(body, loose + thick + ridge + 0.01, f), mat, color, tris, name, 0.0036, paint=_edged(edge, trim, glow, paint), stroke=1.3, **more)


def pouch(fig, angle, y, color, size=(0.036, 0.044, 0.022), on=None, chest=False, mat="leather", tris=46, name=None, trim=None, sink=0.004, turned=0, **more):
    """A box with a flap at a height on hips or chest: `angle` 0 is in front, 90 on its left."""
    a = math.radians(angle); at, m0 = (fig.at_chest, fig.chest) if chest else (fig.at_hip, fig.pelvis); body = on or fig.body; out = m0 @ v(math.sin(a), 0, math.cos(a)); p = at(v(math.sin(a) * 0.22, y, math.cos(a) * 0.20)).astype(float); middle = at(v(0, y, 0)); d = unit(middle - p)
    for _ in range(40): p = p + d * float(body(p[None].astype(F))[0]) * 0.8
    m = frame(m0 @ v(0, 1, 0), out) @ turn(0, 0, turned); w, h, t = size; f = fuse(box((0, 0, t / 2 - sink), (w, h, t), 0.003), box((0, h * 0.26, t / 2 - sink + 0.002), (w + 0.004, h * 0.46, t + 0.003), 0.003), k=0); inv = lambda q: (np.asarray(q, float) - p) @ m
    def paint(t_): q = inv(t_.p); draw(t_, line(q[:, 1] - h * 0.02, 0.0016), 0x08070C); draw(t_, step(0.004, 0.003, np.abs(q[:, 0])) * step(0.0065, 0.0055, np.abs(q[:, 1])) * (q[:, 2] > 0.004), trim if trim is not None else 0x8088A0, 1 if trim is not None else 0)
    return Part(move(f, p, m), mat, color, tris, name or f"pouch{int(angle)}-{int(y * 100)}", 0.0032, paint=paint, stroke=0.8, **more)


def cargo(fig, color, mat="cloth", loose=0.013, to=0.80, top=0.735, pockets=True, pocket=None, tris=640, crease=0.0085, paint=None, knees=None, trim=None, **more):
    """Loose combat trousers with hard folds and a pocket on each thigh. `knees` is the color of knee plates, if it wears some."""
    parts = [trousers(fig, color, mat, loose=loose, top=top, to=to, tris=tris, crease=crease, paint=paint, **more)]
    if pockets: parts += [guard(fig, "leg", i, 0.20, 0.35, color if pocket is None else pocket, face=8, span=44, taper=(1, 1), loose=loose + 0.002, thick=0.011, ridge=0, mat=mat, tris=50, name=f"pocket{i}") for i in (0, 1)]
    if knees is not None: parts += [guard(fig, "leg", i, 0.425, 0.565, knees, span=62, taper=(0.55, 0.45), loose=loose + 0.001, thick=0.008, ridge=0.012, tris=70, name=f"knee{i}", trim=trim) for i in (0, 1)]
    return parts


def combat(fig, i, color, mat="leather", t=0.74, loose=0.011, sole=0x0C0A10, accent=None, laces=0x6A6878, chunky=1.0, tris=420, plate=None, paint=None, name="boot", **more):
    """A heavy boot up to `t` along the leg, or a high sneaker with t=0.88 and `chunky` 1.3. `accent` lights a line in its sole, `plate` puts a shin guard on it."""
    m = fig.foot[i]; an = fig.ankle[i]; k = {"f": 1.0, "m": 1.18}[fig.sex]; base = an[1] - 0.066 - fig.heel * 0.75; s = 0.026 * chunky; at = (an[0], base, an[2]); put = lambda f: move(f, at, m, k); inv = lambda q: ((np.asarray(q, float) - np.array(at)) @ m) / k
    slab = _slab(chunky); shoe = strand([(0, 0.062, -0.016), (0, 0.060, 0.016), (0, 0.046, 0.066), (0, 0.036, 0.112)], [0.032, 0.033, 0.0355, 0.027], [0.042, 0.038, 0.027, 0.019], out=[(0, 1, 0)] * 4, steps=16, tip=0.8); shoe = both(shoe, half((0, s * 0.6, 0), (0, -1, 0)))
    a, d = fig.spot("leg", i, t); shaft = both(grow(fig.leg[i], loose), fig.slice("leg", i, t, 1.0)); collar = both(grow(fig.leg[i], loose + 0.006), near_line([a, a + v(*d) * 0.026], 0.12, d, d)); f = fuse(fuse(shaft, put(shoe), strand([an, an + v(0, -0.02, 0)], [0.033 * k] * 2, steps=3), k=0.012), collar, k=0.002); f = both(f, half((0, base + 0.004, 0), (0, -1, 0)))
    def painted(q):
        x, y, z = inv(q.p).T; u, _ = fig.limb_of("leg", i, q.p); way = z * 0.8 + np.maximum(0.10 - y, 0) * 0.9; front = np.abs(x) < 0.0165; high = y > 0.052 - np.maximum(z - 0.03, 0) * 0.3
        zig = line(((y + z * 0.9) / 0.017) % 1 - 0.5, 0.17) * step(0.0165, 0.0145, np.abs(x)) * (z > 0.012) * (z < 0.078) * (u < 0.99) * (y < 0.17); draw(q, zig, laces); draw(q, line(np.abs(x) - 0.0185, 0.0020) * (z > 0.01) * (y > 0.03) * (z < 0.085), 0x08070C); draw(q, step(0.088, 0.090, z) * step(0.034, 0.030, y) , sole)
        if paint: paint(q)
    def under(q):
        x, y, z = inv(q.p).T; draw(q, line((z / 0.016) % 1 - 0.5, 0.16) * (y < s * 0.45), 0x000004)
        if accent is not None: draw(q, line(y - s * 0.72, 0.0030) * (z > -0.02), accent, 1)
    parts = [Part(rough(f, folds(0.003, 20, 13 + i), 0.003), mat, color, tris - 110, f"{name}{i}", paint=painted, **more), Part(put(slab), "leather", sole, 110, f"{name}{i}-sole", 0.0036, paint=under)]
    if plate is not None: parts.append(guard(fig, "leg", i, 0.58, 0.86, plate, span=60, taper=(0.8, 0.5), point=(0.03, 0.03), loose=loose + 0.002, thick=0.007, ridge=0.012, tris=80, name=f"shin{i}", trim=accent))
    return parts


def _slab(chunky):
    s = 0.026 * chunky; w = 1 + (chunky - 1) * 0.35; foot = [(-0.030, -0.050), (0.030, -0.050), (0.034, -0.010), (0.034, 0.030), (0.041, 0.070), (0.036, 0.116), (0.018, 0.140), (-0.018, 0.140), (-0.038, 0.116), (-0.041, 0.070), (-0.033, 0.030), (-0.034, -0.010)]
    return cut(move(plate(outline([(x * w, z * (1 + (chunky - 1) * 0.12)) for x, z in foot]), s, 0.003), (0, s / 2, 0), turn(90, 0, 0)), box((0, 0, 0.014), (0.2, s * 0.62, 0.030), 0.002))


def collar(fig, color, mat="leather", high=0.062, flare=0.030, gap=32, y=0.978, wide=1.0, thick=0.009, tris=150, trim=None, glow=1, name="collar", dip=0.030, paint=None, **more):
    """Stands up around the neck, open in front by `gap` degrees to each side, with sharp corners."""
    big = (1.28 if fig.sex == "m" else 1) * wide; turns = np.radians(np.linspace(gap, 360 - gap, 13)); rows = []
    for u in (0, 0.5, 1):
        rows.append([fig.at_chest(v(math.sin(a) * (0.054 + flare * u) * big, y - dip * max(0, math.cos(a)) + high * u * (1 + 0.30 * max(0, math.cos(a))), math.cos(a) * (0.050 + flare * 0.8 * u) * big - 0.010)) for a in turns])
    f = sheet(np.array(rows), thick)
    def painted(t):
        a, b = f.uv(t.p).T; e = np.maximum(step(0.88, 0.93, a), step(0.045, 0.030, np.minimum(b, 1 - b)))
        if trim is not None: draw(t, e, trim, glow)
        if paint: paint(t)
    return Part(f, mat, color, tris, name, 0.0040, thin=thick * 0.68, paint=painted, **more)


def cowl(fig, color, mat="cloth", y=0.992, high=0.050, wide=1.0, thick=0.020, back=0.02, tris=330, name="cowl", **more):
    """A heavy scarf or a hood that lies around the neck, up to the chin."""
    big = (1.26 if fig.sex == "m" else 1) * wide; ring_ = lambda r, h, drop: [fig.at_chest(v(math.sin(a) * r * big, h - drop * math.cos(a) + 0.006 * math.sin(3 * a + 1), math.cos(a) * r * 0.94 * big - 0.008 - (back if math.cos(a) < 0 else 0) * -math.cos(a))) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)]
    f = fuse(strand(ring_(0.062, y, 0.024), thick * 0.95, thick * 1.05, steps=30, closed=True), strand(ring_(0.052, y + high * 0.55, 0.014), thick * 0.8, thick * 0.95, steps=30, closed=True), strand(ring_(0.080, y - 0.018, 0.030), thick * 0.55, thick, steps=30, closed=True), k=0.007); return Part(rough(f, folds(0.007, 17, 21), 0.007), mat, color, tris, name, **more)


# ---------------------------------------------------------------- heads. Sizes in heads, see face.py
def _face_region(top, low, back):
    return lambda q: np.maximum(np.maximum(q[:, 1] - top(np.abs(q[:, 0])), low - q[:, 1]), back - q[:, 2])


def mask(head, color, mat="suit", trim=None, muzzle=True, filters=True, loose=0.030, tris=240, name="mask", glow=1, paint=None, top=0.375, **more):
    """Covers nose and mouth. `muzzle` gives it a hard edge in front and `filters` one on each side. Without them it's a cloth over the face."""
    region = _face_region(lambda x: top - 0.55 * np.clip(x, 0, 0.17) + 0.45 * np.clip(x - 0.17, 0, 0.3), -0.045, -0.10); s = head.local
    body = Field(lambda p: np.maximum(s(p) - F(loose), region(p)).astype(F) * F(0.9), s.low - loose, s.high + loose); parts = [body]
    if muzzle: parts.append(move(plate(outline([(0.24, 0.345), (0.425, 0.365), (0.525, 0.255), (0.500, 0.105), (0.390, 0.000), (0.200, -0.030)]), 0.190, 0.022), by=turn(0, -90, 0)))
    out = [Part(head.put(fuse(*parts, k=0.012)), mat, color, tris, name, 0.0032, fine=1.5, line=0.6, stroke=0.8)]
    def painted(t):
        x, y, z = head.inside(t.p).T; ax = np.abs(x)
        if muzzle: draw(t, line(((y - 0.06) / 0.042) % 1 - 0.5, 0.20) * (ax < 0.060) * (y > 0.07) * (y < 0.23) * (z > 0.36), 0x05040A if trim is None else trim, 0 if trim is None else glow); draw(t, line(ax - 0.098, 0.0065) * (z > 0.20) * (y > -0.01), 0x05040A)
        else: draw(t, line(y - 0.300 + 0.5 * ax, 0.005) * (z > 0.2) * 0.6, 0x05040A)
        if paint: paint(t, head.inside(t.p))
    out[0].paint = painted
    if filters:
        for k in (1, -1): out.append(Part(head.put(fuse(rod((k * 0.150, 0.130, 0.330), (k * 0.245, 0.085, 0.435), 0.066), rod((k * 0.222, 0.096, 0.410), (k * 0.262, 0.077, 0.452), 0.076), k=0.004)), "metal", 0x4A5064, 60, f"filter{k}", 0.0030, line=0.6, paint=(lambda t, k=k: draw(t, step(0.050, 0.040, np.linalg.norm(head.inside(t.p) - np.array([k * 0.285, 0.066, 0.476]), axis=1)), trim, glow)) if trim is not None else None))
    return out


def visor(head, color, glass=0x0A0C16, y=0.455, high=0.080, slope=0.10, loose=0.050, tris=110, back=0.02, name="visor", kind="line", mat="suit", **more):
    """A band of dark glass over the eyes. `kind` of light on it: "line" along the middle, "full", or "lens" for one round eye on its right."""
    s = head.local; region = lambda q: np.maximum(np.maximum(np.abs(q[:, 1] - y + slope * np.abs(q[:, 0]) * -0.4) - high * (1 - 0.5 * np.clip(np.abs(q[:, 0]) * 2.4, 0, 1)), back - q[:, 2]), -0.02)
    smooth_ = fuse(s, *[ball((k * 0.12, y - 0.01, 0.30), (0.17, 0.10, 0.13)) for k in (1, -1)], k=0.06); body = Field(lambda p: (np.maximum(smooth_(p) - F(loose), region(p)) * 0.9).astype(F), s.low - loose, s.high + loose)
    def painted(t):
        q = head.inside(t.p); x, h = q[:, 0], q[:, 1] - y; f = q[:, 2] > 0.12
        if kind == "line": draw(t, line(h, 0.016) * f, color, 1)
        elif kind == "full": draw(t, step(-0.004, -0.014, region(q)) * f, color, 1)
        else: r = np.hypot(x + 0.13, h); draw(t, np.maximum(step(0.040, 0.030, r), line(r - 0.062, 0.008)) * f, color, 1)
    return Part(head.put(body), mat, glass, tris, name, 0.0032, paint=painted, fine=1.4, line=0.6, **more)


def goggles(head, color, lens=0xFFB23E, y=0.72, up=22, tris=150, name="goggles", glow=1):
    """Two large lenses with a strap: on the forehead, or on the eyes with y=0.45 and up=0."""
    z = 0.335 if y > 0.6 else 0.375; m = turn(-up, 0, 0); eye = lambda k, r, d: move(rod((0, 0, 0), (0, 0, d), r), (k * 0.130, y, z), m @ turn(0, k * 14, 0)); local = fuse(*[cut(eye(k, 0.108, 0.070), eye(k, 0.078, 0.30)) for k in (1, -1)], k=0.012); s = ball((0, 0.60, -0.075), (0.395 * head.look["wide"], 0.425, 0.475))
    band = Field(lambda p: np.maximum(np.maximum(s(p) - 0.075, -s(p) - 0.0), np.abs(p[:, 1] - y - (p[:, 2] - z) * math.sin(math.radians(up)) * 0.5) - 0.045).astype(F), s.low - 0.09, s.high + 0.09)
    return [Part(head.put(fuse(local, cut(band, *[eye(k, 0.085, 0.30) for k in (1, -1)]), k=0.004)), "leather", color, tris, name, 0.0032, line=0.7), Part(head.put(fuse(*[eye(k, 0.080, 0.028) for k in (1, -1)])), "neon" if glow else "metal", lens, 60, f"{name}-lens", 0.0030, glow=glow * 0.8, line=0.4)]


def hood(head, color, mat="cloth", deep=0.16, tris=460, name="hood", trim=None, glow=1, paint=None, **more):
    """A hood over the head that comes to a point over the forehead, and falls on the shoulders."""
    w = head.look["wide"]; full = fuse(ball((0, 0.625, -0.105), (0.470 * w, 0.500, 0.560)), strand([(0, 1.12, -0.12), (0, 1.09, 0.18), (0, 0.985, 0.32 + deep)], [0.16, 0.13, 0.03], [0.07, 0.06, 0.03], out=[(0, 1, 0)] * 3, steps=9), strand([(0, 0.55, -0.12), (0, 0.10, -0.08), (0, -0.24, -0.06)], [0.44 * w, 0.42, 0.56], [0.48, 0.40, 0.42], out=[(0, 0, 1)] * 3, steps=10, tip=0.25), k=0.10)
    hole = strand([(0, 0.98, 0.62), (0, 0.55, 0.60), (0, 0.02, 0.62)], [0.05, 0.315 * w, 0.150], [0.55, 0.52, 0.40], out=[(0, 0, 1)] * 3, steps=12, tip=0.2); inside = grow(full, -0.045); f = cut(cut(full, both(inside, half((0, 0, -0.02), (0, 0, -1))), k=0.01), hole, k=0.008)
    def painted(t):
        q = head.inside(t.p).astype(F); e = hole(q)
        if trim is not None: draw(t, step(0.040, 0.026, e) * (q[:, 2] > 0), trim, glow)
        if paint: paint(t, q)
    return Part(rough(head.put(f), folds(0.005, 18, 33), 0.005), mat, color, tris, name, 0.0044, paint=painted, **more)


def helmet(head, color, trim=None, glass=0x0A0C16, slit=0x40E5F0, kind="open", tris=420, fin=True, mat="suit", name="helmet", glow=1, paint=None, **more):
    """`kind` "open" leaves the face free, "closed" has a dark plate with one slanted slit of light on each side."""
    w = head.look["wide"]; full = fuse(ball((0, 0.640, -0.085), (0.440 * w, 0.470, 0.530)), strand([(0, 0.55, -0.02), (0, 0.24, 0.02), (0, 0.02, 0.05)], [0.42 * w, 0.37 * w, 0.27 * w], [0.44, 0.40, 0.36], out=[(0, 0, 1)] * 3, steps=9, tip=0.3), k=0.06); sides = [move(plate(outline([(-0.20, 0.52), (0.02, 0.60), (0.12, 0.44), (0.05, 0.20), (-0.14, 0.24)]), 0.09, 0.02), (k * 0.43 * w, 0, 0), turn(0, -90, 0)) for k in (1, -1)]
    crest = move(plate(outline([(-0.52, 0.98), (-0.20, 1.20), (0.16, 1.17), (0.40, 0.92), (0.10, 0.90), (-0.40, 0.80)]), 0.085, 0.015), by=turn(0, -90, 0)) if fin else None
    face = outline([(0.0, 0.70), (0.22, 0.665), (0.330, 0.54), (0.30, 0.36), (0.200, 0.18), (0.13, -0.10), (-0.13, -0.10), (-0.200, 0.18), (-0.30, 0.36), (-0.330, 0.54), (-0.22, 0.665)]); hole = Field(lambda p: np.maximum(face(p[:, 0] / F(w), p[:, 1]), 0.10 - p[:, 2]).astype(F), v(-0.4, -0.12, 0), v(0.4, 0.75, 0.9)); f = cut(fuse(full, *sides, crest, k=0.006), hole, k=0.006)
    def painted(t):
        q = head.inside(t.p).astype(F); e = hole(q); t.color[:] = mix(t.color, np.clip(t.color * 1.5 + 0.05, 0, 1), step(0.022, 0.010, e) * (q[:, 2] > 0.05) * 0.7)
        if trim is not None: draw(t, line(np.abs(q[:, 0]) - 0.155 * w, 0.010) * (q[:, 1] > 0.72) + line(q[:, 1] - 0.40, 0.011) * (np.abs(q[:, 0]) > 0.45 * w), trim, glow)
        if paint: paint(t, q)
    parts = [Part(head.put(f), mat, color, tris, name, 0.0040, paint=painted, **more)]
    if kind == "closed":
        plate_ = both(both(grow(full, -0.030), half((0, 0, 0.08), (0, 0, -1))), Field(lambda p: hole(p) - 0.02, hole.low, hole.high))
        def lit(t): x, y, z = head.inside(t.p).T; ax = np.abs(x); draw(t, line(y - 0.445 - ax * 0.30, 0.020) * (ax > 0.035) * (ax < 0.25), slit, 1); draw(t, line(ax, 0.006) * (y < 0.40), 0x000002)
        parts.append(Part(head.put(plate_), "metal", glass, 110, f"{name}-face", 0.0036, paint=lit))
    return parts


def pack(fig, color, size=(0.150, 0.190, 0.075), y=0.880, on=None, mat="suit", trim=None, tris=170, name="pack", tubes=0, paint=None):
    """On the back, with cut corners. `tubes` stand out of its top."""
    w, h, d = size; body = on or fig.trunk; p = fig.at_chest(v(0, y, -0.25)).astype(float); way = fig.chest @ v(0, 0, 1)
    for _ in range(40): p = p + way * float(body(p[None].astype(F))[0]) * 0.8
    m = fig.chest @ turn(0, 180, 0); x, c = w / 2, w * 0.17; flat = outline([(-x + c, h / 2), (x - c, h / 2), (x, h / 2 - c), (x * 0.92, -h / 2 + c), (x * 0.7, -h / 2), (-x * 0.7, -h / 2), (-x * 0.92, -h / 2 + c), (-x, h / 2 - c)]); f = move(plate(flat, d, 0.006), (0, 0, d / 2 - 0.008)); f = fuse(f, box((0, -h * 0.12, d - 0.004), (w * 0.62, h * 0.42, 0.024), 0.005), *[rod(((j - (tubes - 1) / 2) * 0.042, h * 0.3, d * 0.4), ((j - (tubes - 1) / 2) * 0.046, h * 0.72, d * 0.4), 0.014) for j in range(tubes)], k=0.002); inv = lambda q: (np.asarray(q, float) - p) @ m
    def painted(t):
        q = inv(t.p)
        if trim is not None: draw(t, (line(q[:, 1] - h * 0.24, 0.0036) * (np.abs(q[:, 0]) < w * 0.33) + (np.abs(q[:, 1] - h * 0.665) < 0.008) * (tubes > 0)) * (q[:, 2] > 0.01), trim, 1)
        draw(t, line(((q[:, 1]) / 0.020) % 1 - 0.5, 0.12) * (np.abs(q[:, 0]) < w * 0.24) * (np.abs(q[:, 1] + h * 0.12) < h * 0.15) * (q[:, 2] > d * 0.9), 0x06050A)
        if paint: paint(t)
    return Part(move(f, p, m), mat, color, tris, name, 0.0040, paint=painted, stroke=1.2)
