"""Hair: locks, each a flat strand along a curve. The painter draws single hairs along them."""
import numpy as np
from kit.field import *
from kit.field import F, _curve
from .part import Part, noise, step


def bundle(curves, k=0.006, near=10, wider=1.0, flatter=1.0):
    """Many flat strands as one shape, much faster than fusing them: only the closest places of the closest locks count. Each is (points, half widths, half thicknesses, ways out)."""
    from scipy.spatial import cKDTree
    P, W, T, O, D = [], [], [], [], []
    for pts, wide, thick, outs in curves:
        long = np.linalg.norm(np.diff(pts, axis=0), axis=1).sum(); steps = int(np.clip(long / 0.0048, 12, 160)); line = _curve(np.hstack([pts, np.array(wide)[:, None], np.array(thick)[:, None], outs]), steps); c = line[:, :3]; d = np.gradient(c, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
        o = line[:, 5:]; o = o - d * (o * d).sum(1, keepdims=True); o /= np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-9); P.append(c); W.append(np.maximum(line[:, 3], 1e-3) * wider); T.append(np.maximum(line[:, 4], 1e-3) * flatter); O.append(o); D.append(d)
    lock = np.concatenate([np.full(len(c), i) for i, c in enumerate(P)]); P, W, T, O, D = (np.concatenate(x).astype(F) for x in (P, W, T, O, D)); S = np.cross(D, O); tree = cKDTree(P); near = min(near, len(P))
    def f(p):
        dist, i = tree.query(p, k=near); q = p[:, None] - P[i]; w, t = W[i], T[i]; x, y, z = (q * S[i]).sum(-1), (q * O[i]).sum(-1), (q * D[i]).sum(-1); e = np.maximum(np.minimum(w, t), 0.0048); r = np.sqrt((x / w) ** 2 + (y / t) ** 2 + (z / e) ** 2 * 0.25); g = np.sqrt((x / w ** 2) ** 2 + (y / t ** 2) ** 2 + (z / e ** 2) ** 2 * 0.0625); d = np.where(g < 1e-5, -np.minimum(w, t), r * (r - 1) / np.maximum(g, 1e-5)) + F(0.0016) * (np.abs(x / w) - 0.5).astype(F) * np.minimum(1, t / F(0.008)); d = np.sort(d, 1)[:, :4]; out = d[:, 0]
        for c in range(1, d.shape[1]): h = np.maximum(k - np.abs(out - d[:, c]), 0) / k; out = np.minimum(out, d[:, c]) - h ** 3 * k / 12
        return np.where(dist[:, 0] > 0.10, dist[:, 0] - 0.06, out).astype(F)
    m = float(max(W.max(), T.max())); return Field(f, P.min(0) - m, P.max(0) + m)


class Locks:
    """The middle lines of the locks, so the painter knows which way the hair runs."""
    def __init__(self, curves):
        self.at = np.concatenate(curves); self.along = np.concatenate([np.linspace(0, 1, len(c)) for c in curves]); self.which = np.concatenate([np.full(len(c), i) for i, c in enumerate(curves)])
        self.long = np.concatenate([np.full(len(c), np.linalg.norm(np.diff(c, axis=0), axis=1).sum()) for c in curves])
        self.way = np.concatenate([np.gradient(c, axis=0) for c in curves]); self.way /= np.maximum(np.linalg.norm(self.way, axis=1, keepdims=True), 1e-9)


def flow(rng, start, end, out=0.10, wave=0.05, turns=1.5, n=7, wide=(0.10, 0.17, 0.15, 0.02), thick=(0.04, 0.07, 0.06, 0.02), drop=None):
    """One long lock from the crown to `end`: over the skull, then down in a wave. `drop` is a point it passes at the side of the head."""
    a, c = np.array(start, float), np.array(end, float); b = np.array(drop if drop is not None else (c[0] * 0.75, 0.62, c[2] * 0.85)); t = np.linspace(0, 1, n); phase = rng.uniform(0, 6.28); pts = []
    for u in t:
        p = (1 - u) ** 2 * a + 2 * u * (1 - u) * b * 1.0 + u * u * c if u > 0.999 else (a * (1 - u / 0.3) + b * (u / 0.3) + np.array([0, 0.10 * np.sin(np.pi * u / 0.3), 0]) if u < 0.3 else b + (c - b) * ((u - 0.3) / 0.7)); side = np.array([-(b[2]), 0, b[0]]); side = side / max(np.linalg.norm(side), 1e-6); k = max(0, (u - 0.25) / 0.75); pts.append(p + side * np.sin(phase + u * turns * 6.28) * wave * k + np.array([b[0], 0, b[2]]) / max(np.hypot(b[0], b[2]), 1e-6) * out * np.sin(np.pi * k) * 0.6)
    return pts, list(wide), list(thick)


def hair(head, locks, color, cap=True, tris=900, k=0.010, name="hair", tips=None, sway=None, phase=0.0, cap_cut=None, voxel=0.0036, glow_tips=0.0, line=0.0, paint=None, braided=False):
    """
    `locks` are (points, half width, half thickness[, curl]) in heads, see face.py. `cap` covers the skull under them, down to the hairline. `tips` is
    the color at the ends. `line` is a height of the hairline: more is a higher forehead.
    """
    put = lambda p: head.at(*p); strands, shapes, curves = [], [], []; mid = head.at(0, 0.45, -0.05)
    for lock in locks:
        pts, wide, thick = lock[:3]; world = np.array([put(p) for p in pts]); s = head.fig.size; n = len(pts)
        w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(np.atleast_1d(wide))), np.atleast_1d(wide)) * s; t = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(np.atleast_1d(thick))), np.atleast_1d(thick)) * s
        steps = max(9, n * 4); outs = [p - mid if lock[3:] == () else np.asarray(lock[3], float) for p in world]
        strands.append((world, w, t, np.array(outs))); curves.append(_curve(world, steps * 2))
    if cap:
        w = head.look["wide"]; local = ball((0, 0.625, -0.085), (0.382 * w, 0.412, 0.462))
        # the forehead, the face and the ears stay free
        face = fuse(ball((0, 0.40 + line, 0.47), (0.315 * w, 0.420, 0.380)), pair(ball((0.400 * w, 0.36, 0.06), (0.14, 0.17, 0.16))), k=0.05); local = cut(cut(local, face, k=0.02), below(0.30), k=0.02); local = both(local, half((0, 0.30, 0), (0, -1, 0)))
        if cap_cut is not None: local = cut(local, cap_cut, k=0.02)
        shapes.append(head.put(local)); curves += [_curve(np.array([put((0.06 * i, 1.03, 0.10)), put((0.20 * i, 0.97, -0.10)), put((0.36 * i, 0.70, -0.25)), put((0.34 * i, 0.38, -0.34))]), 24) for i in (-1.05, -0.6, -0.2, 0.2, 0.6, 1.05)]
    guide = Locks(curves); guide.tips, guide.glow_tips = tips, glow_tips
    return Part(fuse(bundle(strands, k, wider=1.0 if braided else 1.35, flatter=1.0 if braided else 0.55), *shapes, k=k), "hair", color, tris, name, voxel, guide=guide, sway=sway, phase=phase, paint=paint)


def short(head, color, top=0.10, front=0.10, side=0.045, back=0.07, flow="back", line=0.0, nape=0.22, wild=0.4, groove=0.020, many=7, tris=520, tips=None, name="hair", locks=(), paint=None, temples=0.5, seed=1, **more):
    """
    Short hair as one shape with grooves: `top`, `front`, `side` and `back` are how thick it lies there, in heads. `flow` is "back" (combed back), "left" or
    "right" (parted, falling to that side) or "up" (spiky). `wild` disturbs the grooves, `many` is how many there are. `line` lifts the hairline, `nape` is how
    low it goes behind. `locks` are added as in `hair`.
    """
    w = head.look["wide"]; mid = np.array([0, 0.60, -0.085]); R = np.array([0.366 * w, 0.392, 0.445]); k = {"left": 1, "right": -1}.get(flow, 0)
    face = fuse(ball((0, 0.415 + line, 0.47), (0.325 * w, 0.420, 0.385)), pair(ball((0.405 * w, 0.40, -0.015), (0.10, 0.125, 0.105))), pair(ball((0.36 * w, 0.18, 0.10), (0.16, 0.26, 0.19))), k=0.04)
    def lanes(q, o):
        """A number that stays the same along the way the hair runs."""
        if k: return np.arctan2(o[:, 2] * 0.9, 0.35 + np.abs(o[:, 0] + k * 0.12)) * 1.5 + 6 * (o[:, 0] * k < -0.12)
        if flow == "up": return np.arctan2(o[:, 0], o[:, 2]) * 1.2
        return np.arctan2(o[:, 0], 0.10 + np.maximum(o[:, 1], -0.2) + 0.30) * 1.9
    def f(p):
        q = p.astype(float); o = q - mid; u = o / R; r = np.linalg.norm(u, axis=1); g = np.linalg.norm(u / R, axis=1); d = r * (r - 1) / np.maximum(g, 1e-5); n = u / np.maximum(r, 1e-6)[:, None]
        up, fore, aft, wide = np.maximum(n[:, 1], 0), np.maximum(n[:, 2], 0), np.maximum(-n[:, 2], 0), np.abs(n[:, 0]); T = top * up ** 1.5 + front * step(0.25, 0.75, fore) * step(0.1, 0.5, up) + side * wide ** 2 + back * aft ** 1.5
        edge = np.minimum(face(p).astype(float), q[:, 1] - nape - 0.03 * n[:, 2]); soft = 0.30 + 0.70 * step(0.0, 0.13, edge); a = lanes(q, o) * many / 3.14 + (noise(q * 5.0, seed) - 0.5) * 2 * wild; h = a * 1.0; tri = np.abs(h - np.floor(h) - 0.5) * 2; hh = a * 2.7 + 0.3; tri2 = np.abs(hh - np.floor(hh) - 0.5) * 2; which = noise(np.stack([np.floor(h) * 3.3, h * 0, h * 0], 1), seed + 5)
        T = T * (0.72 + 0.56 * which) * soft + 0.012 - groove * soft * (tri ** 3 + 0.35 * tri2 ** 3)
        if flow == "up": T = T + 0.05 * wild * up * (1 - tri)
        return np.maximum((d - T) * 0.80, -edge * 0.9).astype(F)
    from kit.field import Field
    local = Field(f, v(-0.75, 0.0, -0.80), v(0.75, 1.40, 0.70)); curves = []; rng = np.random.default_rng(seed)
    for s in np.linspace(-1, 1, 15):
        if k:
            z = s * 0.42 - 0.08; tall = np.sqrt(max(0.05, 1 - ((z + 0.085) / 0.50) ** 2)); curves += [_curve(np.array([(-k * 0.12, 0.62 + 0.42 * tall, z), (side_ * 0.24 * w, 0.62 + 0.36 * tall, z), (side_ * 0.40 * w, 0.62 + 0.10 * tall, z), (side_ * 0.38 * w, 0.32, z)]), 24) for side_ in (k, -k)]
        else: a = s * 1.45; curves.append(_curve(np.array([(np.sin(a) * 0.30 * w, 0.62 + np.cos(a) * 0.32, 0.30), (np.sin(a) * 0.40 * w, 0.62 + np.cos(a) * 0.45, 0.02), (np.sin(a) * 0.40 * w, 0.62 + np.cos(a) * 0.36, -0.36), (np.sin(a) * 0.32 * w, 0.34, -0.48)]), 24))
    curves = [np.array([head.at(*p) for p in c]) for c in curves]; shape = head.put(local); strands = []; s = head.fig.size; middle = head.at(0, 0.45, -0.05)
    for pts, wide, thick in locks:
        world = np.array([head.at(*p) for p in pts]); n = len(pts); at = np.linspace(0, 1, n); strands.append((world, np.interp(at, np.linspace(0, 1, len(wide)), wide) * s, np.interp(at, np.linspace(0, 1, len(thick)), thick) * s, world - middle)); curves.append(_curve(world, 30))
    if strands: 
        # braids stay round, all else falls in broad flat pieces that lie on the head: thick round ones look like tentacles
        plaits = [l for l, (pts, *_) in zip(strands, locks) if len(pts) > 8]; flat = [l for l, (pts, *_) in zip(strands, locks) if len(pts) <= 8]
        shape = fuse(shape, bundle(flat, 0.005, wider=1.45, flatter=0.52) if flat else None, bundle(plaits, 0.006) if plaits else None, k=0.008)
    g = Locks(curves); g.tips, g.glow_tips = tips, 0; return Part(shape, "hair", color, tris, name, 0.0034, guide=g, paint=paint, **more)


def beard(head, color, full=1.0, long=0.0, mustache=True, tris=260, tips=None):
    """`full` is how thick it is, `long` how far it hangs below the chin, in heads."""
    w = head.look["wide"] * (0.72 + 0.28 * head.look["jaw"]); shapes, curves = [], []; f = full; put = lambda ps: np.array([head.at(*p) for p in ps]); s = head.fig.size
    def add(ps, wide, thick): shapes.append(strand(put(ps), np.array(wide) * s, np.array(thick) * s, out=[p - head.at(0, 0.3, 0) for p in put(ps)], steps=14, tip=0.8)); curves.append(_curve(put(ps), 20))
    for k in (1, -1):
        add([(k * 0.300 * w, 0.41, 0.0), (k * 0.285 * w, 0.25, 0.06), (k * 0.190 * w, 0.110, 0.205), (k * 0.06, 0.035 - long * 0.35, 0.300)], [0.028, 0.052, 0.070, 0.060], [0.012 * f, 0.030 * f, 0.040 * f, 0.044 * f])
        if mustache: add([(k * 0.004, 0.222, 0.424), (k * 0.055, 0.212, 0.400), (k * 0.108, 0.165, 0.325), (k * 0.122, 0.100, 0.290)], [0.018, 0.022, 0.018, 0.012], [0.014, 0.016, 0.014, 0.010])
    add([(0, 0.112, 0.350), (0, 0.045, 0.345), (0, -0.02 - long * 0.5, 0.320), (0, -0.05 - long, 0.285)], [0.045, 0.085, 0.080, 0.030], [0.016, 0.036 * f, 0.042 * f, 0.020])
    g = Locks(curves); g.tips, g.glow_tips = tips, 0
    return Part(fuse(*shapes, k=0.008), "hair", color, tris, "beard", 0.0030, guide=g, fine=1.6)


# ---------------------------------------------------------------- hairstyles: lists of locks for `hair(head, locks, ...)` or `short(..., locks=...)`
def loose(low=-0.30, count=17, span=118, wave=0.06, turns=1.3, out=0.10, spread=1.25, seed=1, uneven=0.10, wide=1.0):
    """Long hair that hangs around the head down to `low` (0 is the chin, -1 the lower ribs). `span` is how far it comes round to the front, in degrees from behind."""
    rng = np.random.default_rng(seed); L = []
    for n in range(count):
        a = np.radians(-span + 2 * span * n / (count - 1)); x, z = 0.41 * np.sin(a + np.pi), 0.47 * np.cos(a + np.pi) - 0.02
        L.append(flow(rng, (x * 0.25, 1.03, z * 0.35 + 0.08), (x * spread + rng.uniform(-0.05, 0.05), low + rng.uniform(-uneven, uneven), z * 1.15), drop=(x, 0.68, z), wave=wave, turns=turns, out=out, n=7, wide=tuple(np.array((0.07, 0.120, 0.110, 0.070, 0.012)) * wide), thick=(0.04, 0.070, 0.060, 0.045, 0.012)))
    return L


def fringe(kind="left", low=0.55, wide=1.0):
    """What falls over the forehead: "left" or "right" (parted, swept to the figure's left or right), "middle" (curtains), "bangs" (cut straight above the eyes), "messy"."""
    w = [0.05 * wide, 0.085 * wide, 0.075 * wide, 0.012]; t = [0.03, 0.045, 0.038, 0.010]; k = -1 if kind == "right" else 1
    if kind == "middle": return [([(0.02 * s, 1.03, 0.20), (0.13 * s, 1.00, 0.36), (0.27 * s, 0.82, 0.38), (0.350 * s, low + 0.05, 0.30), (0.365 * s, low - 0.18, 0.22)], w + [0.012], t + [0.01]) for s in (1, -1)] + [([(0.03 * s, 1.04, 0.10), (0.21 * s, 0.98, 0.26), (0.36 * s, 0.76, 0.22), (0.40 * s, low - 0.05, 0.14)], w, t) for s in (1, -1)]
    if kind == "bangs": return [([(x * 0.4, 1.05, 0.16), (x * 0.8, 1.00, 0.36), (x * 1.06, 0.80, 0.41 - x * x * 0.9), (x * 1.12, 0.615 + 0.03 * np.sin(n * 2.6), 0.405 - x * x * 1.1)], [0.05, 0.066, 0.064, 0.044], [0.03, 0.036, 0.028, 0.014]) for n, x in enumerate(np.linspace(-0.29, 0.29, 7))]
    if kind == "messy": return [([(x0, 1.03, 0.20), (x1, 1.06, 0.36), (x2, 0.93, 0.44), (x3, y3, 0.41)], [0.05, 0.062, 0.050, 0.010], [0.035, 0.048, 0.038, 0.010]) for x0, x1, x2, x3, y3 in ((0.04, -0.04, -0.10, -0.15, 0.74), (0.02, -0.12, -0.22, -0.28, 0.68), (0.0, -0.20, -0.32, -0.37, 0.56), (0.08, 0.08, 0.10, 0.07, 0.77), (0.08, 0.17, 0.24, 0.27, 0.70), (0.10, 0.25, 0.34, 0.37, 0.58))]
    return [([(-0.14 * k, 1.02, 0.20), (0.02 * k, 1.05, 0.36), (0.19 * k, 0.92, 0.42), (0.315 * k, 0.72, 0.37), (0.350 * k, low, 0.29)], w + [0.012], t + [0.01]), ([(-0.12 * k, 1.03, 0.12), (0.12 * k, 1.05, 0.28), (0.30 * k, 0.86, 0.32), (0.385 * k, low + 0.03, 0.20)], w, t), ([(-0.14 * k, 1.02, 0.20), (-0.22 * k, 0.95, 0.34), (-0.325 * k, 0.76, 0.30), (-0.365 * k, low - 0.02, 0.20)], w, t)]


def tail(at=(0, 0.80, -0.48), end=(0.10, -0.35, -0.62), wide=0.13, count=6, wave=0.07, up=0.14, seed=1):
    """A ponytail from `at` to `end`: it rises by `up`, then falls. For twin tails take two."""
    rng = np.random.default_rng(seed); a, b = np.array(at, float), np.array(end, float); away = np.array([a[0], 0, a[2]]); away = away / max(np.linalg.norm(away), 1e-6); cross = np.array([away[2], 0, -away[0]]); L = []
    for n in range(count):
        g = 2 * np.pi * n / count; o = cross * np.cos(g) + away * np.sin(g) * 0.7; ph = rng.uniform(0, 6.28); pts = [a, a + away * 0.10 + np.array([0, up, 0]) + o * wide * 0.45]
        for u in (0.25, 0.5, 0.75, 1.0): pts.append(a + (b - a) * u + away * 0.17 * np.sin(np.pi * u) ** 0.7 + np.array([0, up * (1 - u), 0]) + o * wide * (0.85 - 0.75 * u ** 2) + cross * np.sin(ph * 0.3 + u * 7) * wave * u + np.array([0, rng.uniform(-0.06, 0.06) * u, 0]))
        L.append((pts, [0.030, wide * 0.55, wide * 0.62, wide * 0.56, wide * 0.40, 0.012], [0.030, wide * 0.45, wide * 0.50, wide * 0.44, wide * 0.30, 0.012]))
    return L


def braid(points, wide=0.075, turns=None, taper=0.6):
    """Three strands around each other along `points` (heads), and a tuft at the end."""
    p = _curve(np.array(points, float), 60); d = np.gradient(p, axis=0); long = np.linalg.norm(np.diff(p, axis=0), axis=1).sum(); d /= np.linalg.norm(d, axis=1, keepdims=True); turns = turns or long / (wide * 4.2); L = []; face = p - np.array([0, 0.3, -0.05]); face[:, 1] *= 0.2; face -= d * (face * d).sum(1, keepdims=True); face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-6); side = np.cross(d, face); u = np.linspace(0, 1, len(p)); k = wide * (1 - (1 - taper) * u)
    for n in range(3):
        g = 2 * np.pi * (u * turns + n / 3); q = p + side * (np.sin(g) * k * 0.62)[:, None] + face * (np.sin(2 * g) * k * 0.34)[:, None]; pick = np.linspace(0, len(p) - 1, int(max(10, turns * 9))).astype(int); L.append((list(q[pick]), [wide * 0.62, wide * 0.62 * taper], [wide * 0.42, wide * 0.42 * taper]))
    e = p[-1]; return L + [([e, e + d[-1] * wide * 1.2, e + d[-1] * wide * 2.8], [wide * 0.45, wide * 0.62, 0.010], [wide * 0.40, wide * 0.50, 0.010])]


def pulled(head, color, locks=(), **more):
    """Hair combed tight to the back, for ponytails and braids: `pulled(head, color, locks=tail(...))`."""
    return short(head, color, **{**dict(top=0.045, front=0.055, side=0.028, back=0.05, wild=0.18, many=11, groove=0.014, nape=0.24, locks=locks, tris=620), **more})
