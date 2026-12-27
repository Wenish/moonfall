"""Shapes as distance fields: functions from points (n, 3) to how far each is from the surface, below 0 inside.

y is up, a character faces +z, its left hand is at +x, and it's 1 tall without hair (kit/rig.py scales it for the game).
Join shapes with `fuse` (soft, `k` is how far they flow into each other), cut with `cut`, keep the overlap with `both`.
"""
import math
import numpy as np

F = np.float32
v = lambda *a: np.array(a, dtype=F)


def dots(a, b):
    """Row by row. Much faster than a sum along rows."""
    return a[:, 0] * b[:, 0] + a[:, 1] * b[:, 1] + a[:, 2] * b[:, 2]


class Field:
    """`box` is (low, high): outside of it the shape can't be."""
    def __init__(self, f, low, high):
        self.f, self.low, self.high = f, np.asarray(low, F), np.asarray(high, F)

    def __call__(self, p):
        return self.f(p)


def _bounded(field, p, margin):
    """The distance, worked out only near the shape's box. Further off it's the distance to the box, which is less."""
    low, high = p.min(0), p.max(0)
    if (low >= field.low - margin * 0.57).all() and (high <= field.high + margin * 0.57).all():
        return field.f(p)
    away = np.maximum(np.maximum(field.low - p, p - field.high), 0)
    far = np.sqrt(dots(away, away))
    near = far < margin
    out = far + margin * F(0.5)
    if near.all():
        return field.f(p)
    if near.any():
        out[near] = field.f(p[near])
    return out


# ---------------------------------------------------------------- joining

def _smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * h * k * F(1 / 6)


def fuse(*fields, k=0.0):
    fields = [f for f in fields if f is not None]
    low, high = np.min([f.low for f in fields], 0), np.max([f.high for f in fields], 0)
    margin = max(0.05, k * 1.5)

    def f(p):
        d = _bounded(fields[0], p, margin)
        for other in fields[1:]:
            d = _smin(d, _bounded(other, p, margin), F(k))
        return d
    return Field(f, low - k * 0.2, high + k * 0.2)


def cut(field, *tools, k=0.0):
    """Takes the tools out of it."""
    def f(p):
        d = field(p)
        for tool in tools:
            d = -_smin(-d, _bounded(tool, p, max(0.05, k * 1.5)) if tool.low is not None else tool(p), F(k))
        return d
    return Field(f, field.low, field.high)


def both(a, b, k=0.0):
    return Field(lambda p: -_smin(-a(p), -b(p), F(k)), np.maximum(a.low, b.low), np.minimum(a.high, b.high))


def grow(field, by):
    return Field(lambda p: field(p) - F(by), field.low - max(by, 0), field.high + max(by, 0))


def shell(field, thick):
    """Only its skin, this thick, to the inside."""
    return Field(lambda p: np.maximum(field(p), -field(p) - F(thick)), field.low, field.high)


BIG = 10.0


def half(point, normal):
    """Everything behind a plane: its normal points out of it."""
    q, n = v(*point), v(*normal)
    n = n / np.linalg.norm(n)
    return Field(lambda p: (p - q) @ n, v(-BIG, -BIG, -BIG), v(BIG, BIG, BIG))


below = lambda y: half((0, y, 0), (0, 1, 0))
above = lambda y: half((0, y, 0), (0, -1, 0))


def free(f, low, high):
    """Your own function of (x, y, z)."""
    return Field(lambda p: f(p[:, 0], p[:, 1], p[:, 2]).astype(F), low, high)


# ---------------------------------------------------------------- moving

def turn(x=0.0, y=0.0, z=0.0):
    """Degrees, first around z, then x, then y."""
    a, b, c = (math.radians(t) for t in (x, y, z))
    rx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return (ry @ rx @ rz).astype(F)


def frame(y, z):
    """A turn that takes +y to `y` and +z towards `z`."""
    y = np.asarray(y, float); y = y / np.linalg.norm(y)
    z = np.asarray(z, float); z = z - y * (z @ y); z = z / np.linalg.norm(z)
    return np.stack([np.cross(y, z), y, z], 1).astype(F)


def move(field, at=(0, 0, 0), by=None, size=1.0):
    """Turns with the matrix `by`, scales, then moves."""
    at, m = v(*at), np.eye(3, dtype=F) if by is None else by
    corners = np.array([[x, y, z] for x in (field.low[0], field.high[0]) for y in (field.low[1], field.high[1]) for z in (field.low[2], field.high[2])])
    placed = corners @ m.T * size + at
    return Field(lambda p: field(((p - at) @ m) / F(size)) * F(size), placed.min(0), placed.max(0))


def mirror(field):
    """The same on the other side."""
    return Field(lambda p: field(p * v(-1, 1, 1)), field.low * v(0, 1, 1) + v(-field.high[0], 0, 0), field.high * v(0, 1, 1) + v(-field.low[0], 0, 0))


def pair(field, k=0.0):
    return fuse(field, mirror(field), k=k)


def bent(field, warp, margin=0.05):
    """`warp` moves the points before they're measured: (x, y, z) to (x, y, z). Keep it gentle."""
    return Field(lambda p: field(np.stack(warp(p[:, 0], p[:, 1], p[:, 2]), 1).astype(F)), field.low - margin, field.high + margin)


def rough(field, f, depth):
    """Raises the surface by `f(x, y, z)`, at most `depth`: ribs, folds, stitches."""
    def g(p):
        d = field(p)
        near = np.abs(d) < depth * 4 + 0.02
        if near.any():
            q = p[near]
            d = d.copy()
            d[near] -= f(q[:, 0], q[:, 1], q[:, 2]).astype(F)
        return d
    return Field(g, field.low - depth, field.high + depth)


# ---------------------------------------------------------------- solids

def ball(at, r):
    """`r` is one radius or three."""
    r = v(*r) if np.ndim(r) else v(r, r, r)
    at = v(*at)

    def f(p):
        q = (p - at) / r
        k = np.sqrt(dots(q, q))
        g = q / r
        g = np.sqrt(dots(g, g))
        return np.where(g < 1e-6, -r.min(), k * (k - 1) / np.maximum(g, F(1e-6)))
    return Field(f, at - r, at + r)


def pillow(at, r, square=3.0):
    """Between a ball (2) and a box (8): what heads, toes and pockets are."""
    r, at, n = v(*r), v(*at), F(square)

    def f(p):
        q = np.abs((p - at) / r) + F(1e-5)
        e = q ** (n - 1)
        s = dots(e, q)
        k = s ** (1 / n)
        e = e / r
        g = np.sqrt(dots(e, e)) * s ** (1 / n - 1)
        return (k - 1) / np.maximum(g, F(1e-4)) * np.where(k < 1, np.minimum(1, k + F(0.35)), 1)
    return Field(f, at - r, at + r)


def box(at, size, r=0.01):
    """`size` is all of it, `r` how round its edges are."""
    h, at = v(*size) / 2, v(*at)

    def f(p):
        q = np.abs(p - at) - h + F(r)
        o = np.maximum(q, 0)
        return np.sqrt(dots(o, o)) + np.minimum(np.maximum(np.maximum(q[:, 0], q[:, 1]), q[:, 2]), 0) - F(r)
    return Field(f, at - h, at + h)


def rod(a, b, ra, rb=None):
    """A capsule from one point to another, thicker on one end if you like."""
    a, b, rb = v(*a), v(*b), ra if rb is None else rb
    ab = b - a
    long = F(max(ab @ ab, 1e-9))

    def f(p):
        t = np.clip(((p - a) @ ab) / long, 0, 1)
        t = t * t * (3 - 2 * t) if ra != rb else t
        q = p - a - np.outer(((p - a) @ ab).clip(0, long) / long, ab)
        return np.sqrt(dots(q, q)) - (F(ra) + F(rb - ra) * t)
    m = max(ra, rb)
    return Field(f, np.minimum(a, b) - m, np.maximum(a, b) + m)


def ring(at, big, small, by=None, flat=1.0):
    """Lies flat around y. `flat` below 1 squeezes it from above."""
    def f(p):
        x = np.hypot(p[:, 0], p[:, 2]) - F(big)
        y = p[:, 1] / F(flat)
        return (np.hypot(x, y) - F(small)) * F(min(flat, 1))
    s = small * flat
    return move(Field(f, v(-big - small, -s, -big - small), v(big + small, s, big + small)), at, by)


def _curve(points, steps):
    """A smooth line through the points (Catmull-Rom), with whatever else each has."""
    pts = np.asarray(points, float)
    if len(pts) == 2:
        t = np.linspace(0, 1, steps)[:, None]
        return pts[0] * (1 - t) + pts[1] * t
    ends = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    for t in np.linspace(0, len(pts) - 1 - 1e-9, steps):
        i = int(t); u = t - i
        a, b, c, d = ends[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


def strand(points, wide, thick=None, out=None, steps=20, tip=0.5, closed=False):
    """A lock of hair, a strap or a cord: sweeps an oval along a smooth line.

    `wide` and `thick` are half its size: numbers, or one for each point. `out` says for each point which way its flat side looks
    (or one point it looks away from). `tip` is how round the ends are.
    """
    pts = np.asarray(points, float)
    n = len(pts)
    wide = np.broadcast_to(np.asarray(wide, float), (n,)) if np.ndim(wide) == 0 else np.asarray(wide, float)
    thick = wide if thick is None else np.broadcast_to(np.asarray(thick, float), (n,)) if np.ndim(thick) == 0 else np.asarray(thick, float)
    if closed:
        pts, wide, thick = (np.concatenate([a, a[:1]]) for a in (pts, wide, thick))
    if out is None:
        outs = np.tile([0.0, 0.0, 1.0], (len(pts), 1))
    elif np.ndim(out) == 1:
        outs = pts - np.asarray(out, float)
    else:
        outs = np.asarray(out, float)
        outs = np.concatenate([outs, outs[:1]]) if closed else outs
    line = _curve(np.hstack([pts, wide[:, None], thick[:, None], outs]), steps)
    c, w, t, o = line[:, :3], np.maximum(line[:, 3], 1e-3), np.maximum(line[:, 4], 1e-3), line[:, 5:]
    a, ab = c[:-1].astype(F), np.diff(c, axis=0).astype(F)
    long = np.maximum((ab * ab).sum(1), 1e-10).astype(F)
    tangent = np.gradient(c, axis=0); tangent /= np.maximum(np.linalg.norm(tangent, axis=1, keepdims=True), 1e-9)
    o = o - tangent * (o * tangent).sum(1, keepdims=True); o /= np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-9)
    o, w, t, tangent = o.astype(F), w.astype(F), t.astype(F), tangent.astype(F)

    def f(p):
        best, seg, at = np.full(len(p), np.inf, F), np.zeros(len(p), np.int32), np.zeros(len(p), F)
        # points come in small blocks: only pieces that can be the nearest to one of them count
        low, high = p.min(0), p.max(0)
        middle, reach = (low + high) / 2, np.linalg.norm(high - low) / 2
        q = middle - a
        far = np.linalg.norm(q - np.clip((q * ab).sum(1) / long, 0, 1)[:, None] * ab, axis=1)
        for i in np.flatnonzero(far <= far.min() + 2 * reach + 1e-6):
            q = p - a[i]
            u = np.clip((q @ ab[i]) / long[i], 0, 1)
            d = (q[:, 0] - u * ab[i, 0]) ** 2 + (q[:, 1] - u * ab[i, 1]) ** 2 + (q[:, 2] - u * ab[i, 2]) ** 2
            closer = d < best
            best[closer], seg[closer], at[closer] = d[closer], i, u[closer]
        mix = lambda x: x[seg] + (x[seg + 1] - x[seg]) * (at if x.ndim == 1 else at[:, None])
        q = p - a[seg] - at[:, None] * ab[seg]
        n, tw, tt, tg = mix(o), mix(w), mix(t), mix(tangent)
        along = dots(q, tg)
        side = np.stack([tg[:, 1] * n[:, 2] - tg[:, 2] * n[:, 1], tg[:, 2] * n[:, 0] - tg[:, 0] * n[:, 2], tg[:, 0] * n[:, 1] - tg[:, 1] * n[:, 0]], 1)
        x, y = dots(q, side), dots(q, n)
        e = np.maximum(np.minimum(tw, tt) * F(2 * tip), F(1e-3))
        k = np.sqrt((x / tw) ** 2 + (y / tt) ** 2 + (along / e) ** 2)
        g = np.sqrt((x / tw ** 2) ** 2 + (y / tt ** 2) ** 2 + (along / e ** 2) ** 2)
        return np.where(g < 1e-5, -np.minimum(tw, tt), k * (k - 1) / np.maximum(g, F(1e-5)))
    m = float(max(w.max(), t.max()))
    return Field(f, c.min(0) - m, c.max(0) + m)


# ---------------------------------------------------------------- from a flat outline

def outline(points, r=0.0):
    """The distance to a closed line of (x, y), `r` rounds its corners."""
    a = np.asarray(points, F)
    b = np.roll(a, -1, 0)

    def f(x, y):
        best, sign = np.full(len(x), np.inf, F), np.ones(len(x), F)
        for (ax, ay), (bx, by) in zip(a, b):
            ex, ey, wx, wy = bx - ax, by - ay, x - ax, y - ay
            u = np.clip((wx * ex + wy * ey) / max(ex * ex + ey * ey, 1e-12), 0, 1)
            best = np.minimum(best, (wx - ex * u) ** 2 + (wy - ey * u) ** 2)
            one, two, three = y >= ay, y < by, ex * wy > ey * wx
            sign = np.where((one & two & three) | (~one & ~two & ~three), -sign, sign)
        return sign * np.sqrt(best) - F(r)
    f.low, f.high = a.min(0) - r, a.max(0) + r
    return f


def smooth_line(points, steps=48):
    """More points on a soft closed line through these."""
    p = np.asarray(points, float)
    n = len(p)
    ext = np.vstack([p[-1:], p, p[:2]])
    out = []
    for t in np.linspace(0, n, steps, endpoint=False):
        i = int(t); u = t - i
        a, b, c, d = ext[i], ext[i + 1], ext[i + 2], ext[i + 3]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


def plate(flat, thick, r=0.004):
    """An outline with a thickness, facing +z, `r` rounds its edge."""
    def f(p):
        d, z = flat(p[:, 0], p[:, 1]) + F(r), np.abs(p[:, 2]) - F(thick / 2 - r)
        return np.minimum(np.maximum(d, z), 0) + np.hypot(np.maximum(d, 0), np.maximum(z, 0)) - F(r)
    return Field(f, v(flat.low[0], flat.low[1], -thick / 2), v(flat.high[0], flat.high[1], thick / 2))


def lathe(points, r=0.004, deep=1.0):
    """An outline of (distance from the middle, height), turned around y. `deep` stretches it front to back."""
    flat = outline(points, r)

    def f(p):
        return flat(np.hypot(p[:, 0], p[:, 2] / F(deep)), p[:, 1]) * F(min(1, deep))
    m = flat.high[0]
    return Field(f, v(-m, flat.low[1], -m * deep), v(m, flat.high[1], m * deep))


def star(big, small, count=5):
    a = [math.pi / 2 + i * math.pi / count for i in range(count * 2)]
    return [(math.cos(t) * (small if i % 2 else big), math.sin(t) * (small if i % 2 else big)) for i, t in enumerate(a)]


def crescent(r, steps=18):
    """Moonfall's moon, like `drawMoon` in theme.ts: open to the right."""
    outer = [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(0.864, 2 * math.pi - 0.864, steps)]
    inner = [(r * 0.46 + r * 0.784 * math.cos(t), r * 0.784 * math.sin(t)) for t in np.linspace(2 * math.pi - 1.326, 1.326, steps)]
    return outer + inner[1:-1]


def smooth(a, b, x):
    """0 at a, 1 at b, soft in between. Also goes down, with a > b."""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
