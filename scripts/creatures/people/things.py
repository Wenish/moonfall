"""
For the pictures of Tricks and Gear: things without anyone who holds them, or people as a part of a scene. They're made about as large as a person,
1.2 high and 1.2 wide, and only seen from the front.
"""
import dataclasses
import math
import numpy as np
from kit.field import *
from kit.field import F
from .part import Part, rgb, step, mix, noise, draw, line
from .figure import unit


class Spot:
    """Where a thing is and how it's turned: its +y goes along `up`, its +z along `out`. Guns, blades and hands of the kit are placed by calling it, `on()` gives a point in their own sizes."""
    def __init__(self, at, up=(0, 1, 0), out=(0, 0, 1)): self.at, self.m = v(*at), frame(up, out)
    def __call__(self, thing, at=(0, 0, 0), up=None, out=None, size=1.0): return move(thing, self.at + self.m @ v(*at), self.m, size)
    def on(self, x, y, z): return (self.at + self.m @ v(x, y, z)).astype(float)


def shifted(parts, at=(0, 0, 0), by=None, size=1.0, tag=""):
    """Finished parts somewhere else, turned and larger or smaller. Their paint goes along. Not for hair."""
    at, m = v(*at), np.eye(3, dtype=F) if by is None else by; out = []
    def along(paint):
        def f(t):
            p, n = t.p, t.n; t.p, t.n = (((p - at) @ m) / size).astype(p.dtype), n @ m
            try: paint(t)
            finally: t.p, t.n = p, n
        return f
    for q in parts:
        out += shifted(q, at, by, size, tag) if isinstance(q, (list, tuple)) else [dataclasses.replace(q, field=move(q.field, at, m, size), voxel=q.voxel * max(size, 0.8), thin=q.thin * size, paint=along(q.paint) if q.paint else None, name=q.name + tag, guide=None)]
    return out


def glow_line(points, r, color, name, tris=120, core=0xFFFFFF, ends=0.25, voxel=0.0045, **more):
    """A track of light, thickest in its middle, or at the end with `ends` as (from, to)."""
    a, b = ends if isinstance(ends, tuple) else (ends, ends); u = np.linspace(0, 1, len(points)); w = r * np.minimum(1, np.minimum(a + u * 4, b + (1 - u) * 4)) if not isinstance(ends, tuple) else r * (a + (b - a) * u)
    f = strand(points, w, steps=max(10, 5 * len(points)), tip=0.8)
    return Part(f, "neon", color, tris, name, voxel, glow=0.9, ink=0, line=0.5, hidden=False, **more)


def burst(at, r, color, name="burst", n=9, thin=0.055, seed=1, flat=0.5, tris=220):
    """Where something hits: spikes of light in all directions."""
    rng = np.random.default_rng(seed); at = np.asarray(at, float); spikes = []
    for i in range(n):
        a = 2 * math.pi * (i + 0.3 * rng.random()) / n; long = r * (0.55 + 0.45 * rng.random() if i % 2 else 1); d = np.array([math.cos(a), math.sin(a), flat * (rng.random() - 0.3)]); spikes.append(rod(at + d * r * 0.06, at + d * long, r * thin * 1.5, r * 0.004))
    return Part(fuse(ball(at, r * 0.17), *spikes, k=r * 0.05), "neon", color, tris, name, 0.0045, glow=1, ink=0, line=0.5, hidden=False, paint=lambda t: draw(t, step(r * 0.42, r * 0.12, np.linalg.norm(t.p - at, axis=1)), 0xFFFFFF, 1))


def bits(places, size, mat, color, name, seed=1, tris=160, **more):
    """Splinters: a few hard pieces, each turned its own way."""
    rng = np.random.default_rng(seed)
    return Part(fuse(*[move(plate(outline([(-1, -0.7), (0.3, -1), (1, 0.1), (0.1, 0.9)]), 0.7, 0.05), p, turn(*rng.uniform(-60, 60, 3)), size * (0.6 + 0.8 * rng.random())) for p in places]), mat, color, tris, name, 0.0036, **more)


def disc(at, r, color, name, tilt=(0, 0, 0), thick=0.012, mat="neon", glow=0.9, paint=None, tris=160, **more):
    """A flat round thing that looks to the front, like a sun far away. `paint(t, x, y)` gets places on it from -1 to 1."""
    m = turn(*tilt); at_ = v(*at)
    def f(t): q = ((t.p - at_) @ m) / r; paint(t, q[:, 0], q[:, 1])
    return Part(move(rod((0, 0, -thick / 2), (0, 0, thick / 2), r), at, m), mat, color, tris, name, 0.0055, glow=glow, paint=f if paint else None, **more)


def sheet_of(points, at, tilt, color, name, thick=0.014, mat="holo", glow=0.0, paint=None, tris=140, size=1.0, voxel=0.0042, **more):
    """A flat outline that looks to the front: cards, posters, screens. `paint(t, x, y, d)` gets places on it and how far inside its edge, below 0."""
    flat = outline([(x * size, y * size) for x, y in points]); m = turn(*tilt); at_ = v(*at)
    def f(t): q = (t.p - at_) @ m; paint(t, q[:, 0] / size, q[:, 1] / size, flat(q[:, 0].astype(F), q[:, 1].astype(F)) / size)
    return Part(move(plate(flat, thick, min(0.004, thick * 0.3)), at, m), mat, color, tris, name, voxel, glow=glow, paint=f if paint else None, **more)


def skull_on(x, y, r):
    """How much of a painted skull is at each place, 1 inside, 0 in its eyes, nose and teeth. `r` is how wide its half is."""
    x, y = np.abs(x) / r, y / r; head = np.minimum(np.hypot(x, (y - 0.25) * 1.05) - 0.95, np.maximum(x - 0.62, np.abs(y + 0.62) - 0.52)); eyes = np.hypot((x - 0.42) * 1.0, (y - 0.12) * 1.15) - 0.29; nose = np.maximum(np.abs(x) - 0.10 + (y + 0.22) * 0.3, np.abs(y + 0.28) - 0.14)
    teeth = np.maximum(np.abs(((x / 0.26) % 1) - 0.5) * -1 + 0.40, np.abs(y + 0.92) - 0.22); return step(0.05, -0.05, head) * step(-0.05, 0.05, eyes) * step(-0.05, 0.05, nose) * step(-0.02, 0.06, teeth)


def shadow_of(fig, color=0x14121C, eyes=0xFFFFFF, coat=True, seed=1, gun_=None, hood_=True):
    """Somebody far away or against the light: hardly more than an outline with two lit eyes. `gun_` are the parts of what they hold."""
    from .clothes import suit, skirts, jacket
    from .gear import hood, pauldron, combat
    from .face import Head
    head = Head(fig, skin=color, eyes=eyes, brows=color, lip=color, glow_eyes=1.0, marks=lambda t, q: draw(t, step(0.020, 0.008, np.abs(q[:, 1] - 0.445 - (np.abs(q[:, 0]) - 0.15) * 0.25)) * step(0.090, 0.075, np.abs(np.abs(q[:, 0]) - 0.150)) * (q[:, 2] > 0.1), eyes, 1))
    parts = [head.part(tris=240), Part(fuse(fig.throat, k=0), "skin", color, 60, "neck"), suit(fig, color, "cloth", low=0.0, tris=500, neck=True), pauldron(fig, 0, color, size=1.1, tris=60), pauldron(fig, 1, color, size=1.0, tris=60), *[combat(fig, i, color, tris=240) for i in (0, 1)]]
    if hood_: parts.append(hood(head, color, tris=260))
    if coat: parts += [jacket(fig, color, "cloth", low=0.745, open=0.05, collar=0.03, tris=300, loose=0.02), skirts(fig, color, "cloth", length=0.50, spread=0.12, back=0.16, gap=40, ragged=0.4, tris=300, seed=seed)]
    return parts + (gun_ or [])


def hull(points, both=False):
    """A hard-edged body around points: armor, machines. With `both` each point is there on both sides."""
    from scipy.spatial import ConvexHull
    q = np.array([(k * x, y, z) for x, y, z in points for k in ((1, -1) if both else (1,))], float); e = np.unique(np.round(ConvexHull(q).equations, 5), axis=0).astype(F)
    return Field(lambda a: (a @ e[:, :3].T + e[:, 3]).max(1).astype(F), v(*q.min(0)) - 0.002, v(*q.max(0)) + 0.002)


def beam(a, b, one, two, side=(1, 0, 0), bevel=0.55):
    """A plate-like piece from one place to another: (half width, half depth) at both ends, with cut corners."""
    a, b = np.array(a, float), np.array(b, float); d = unit(b - a); s = unit(np.array(side) - d * (np.array(side) @ d)); t = np.cross(d, s); c = bevel
    return hull([e + s * x * w + t * y * h for e, (w, h) in ((a, one), (b, two)) for x, y in ((1, c), (1, -c), (-1, c), (-1, -c), (c, 1), (-c, 1), (c, -1), (-c, -1))])
