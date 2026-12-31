"""One thing a character is made of, and what it's made of."""
from dataclasses import dataclass, field as dc
from typing import Callable
import numpy as np
from kit.field import Field, F


def rgb(h):
    """0xRRGGBB as the painter's numbers."""
    return np.array([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]) if isinstance(h, (int, np.integer)) else np.asarray(h, float)


def step(a, b, x):
    t = np.clip((x - a) / np.where(np.asarray(b) == a, 1e-9, np.asarray(b) - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, k):
    """From a to b. One `k` for each row, if they're colors."""
    k = np.asarray(k); colors = any(np.ndim(x) and np.shape(x)[-1] == 3 for x in (a, b))
    return a + (b - a) * (k[:, None] if k.ndim == 1 and colors else k)


CORNERS = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], F)


def way_out(f, p, e=0.0016):
    """Which way out of the surface is, from four places around each point."""
    g = sum(c * f(p + c * F(e))[:, None] for c in CORNERS); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def settle(f, p, reach, turns=2):
    """Puts points that are close to the surface on it. Returns them, and the way out."""
    n = way_out(f, p)
    for _ in range(turns): p = p - n * np.clip(f(p), -reach, reach)[:, None]
    return p, way_out(f, p)


def noise(p, seed=0):
    """Smooth noise in space, 0 to 1."""
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); out = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2]); q = i + o
        h = (q[:, 0] * 73856093 ^ q[:, 1] * 19349663 ^ q[:, 2] * 83492791 ^ seed * 2654435761) & 0xFFFFFFFF
        h = (h ^ h >> 13) * 1274126177 & 0xFFFFFFFF; h = (h ^ h >> 16) / 4294967295
        out = out + h * np.prod(np.where(o, f, 1 - f), axis=1)
    return out


"""
What light does on each material. `shadow` tints the dark side and `deep` is how dark it gets, `soft` how gradual the change is. `shine` is how
strong a highlight is, `tight` how small, `tint` how much of the material's own color is in it. `edge` is how much of the pink and cyan light
from behind it catches. `grain` is how much the brush shows. `rough` and `metal` are for the lamps of the game and the card painter.
`plane` is how large the flat strokes are the painter breaks it into, and `cut` how flat: 0 leaves it smooth, 1 makes every stroke one tone.
"""
MATERIALS = {
    "skin": dict(shadow=(0.78, 0.44, 0.52), deep=0.62, soft=0.07, shine=0.22, tight=18, tint=0.35, edge=0.50, grain=0.03, rough=0.7, metal=0, warm=0.22, plane=0.030, cut=0.35),
    "hair": dict(shadow=(0.46, 0.34, 0.66), deep=0.34, soft=0.05, shine=0.55, tight=14, tint=0.75, edge=0.75, grain=0.05, rough=0.6, metal=0, plane=0.024, cut=0.7),
    "leather": dict(shadow=(0.44, 0.36, 0.72), deep=0.34, soft=0.035, shine=0.34, tight=22, tint=0.45, edge=0.80, grain=0.10, rough=0.45, metal=0, plane=0.050, cut=0.88),
    "cloth": dict(shadow=(0.50, 0.42, 0.78), deep=0.4, soft=0.035, shine=0.05, tight=6, tint=0.8, edge=0.55, grain=0.09, rough=0.9, metal=0, plane=0.056, cut=0.92),
    "denim": dict(shadow=(0.46, 0.40, 0.74), deep=0.38, soft=0.04, shine=0.04, tight=6, tint=0.8, edge=0.5, grain=0.16, rough=0.95, metal=0, plane=0.052, cut=0.92),
    "silk": dict(shadow=(0.50, 0.36, 0.74), deep=0.36, soft=0.05, shine=0.50, tight=9, tint=0.7, edge=0.85, grain=0.03, rough=0.35, metal=0, plane=0.060, cut=0.8),
    "suit": dict(shadow=(0.44, 0.36, 0.76), deep=0.3, soft=0.035, shine=0.55, tight=30, tint=0.4, edge=0.95, grain=0.03, rough=0.35, metal=0, plane=0.056, cut=0.85),
    "metal": dict(shadow=(0.36, 0.34, 0.66), deep=0.26, soft=0.03, shine=0.60, tight=26, tint=0.35, edge=1.0, grain=0.05, rough=0.3, metal=0.9, plane=0.034, cut=0.7),
    "gold": dict(shadow=(0.62, 0.30, 0.36), deep=0.34, soft=0.04, shine=1.0, tight=22, tint=0.5, edge=0.7, grain=0.04, rough=0.3, metal=0.9, plane=0.030, cut=0.65),
    "bone": dict(shadow=(0.58, 0.44, 0.70), deep=0.42, soft=0.05, shine=0.12, tight=12, tint=0.4, edge=0.6, grain=0.10, rough=0.8, metal=0, plane=0.040, cut=0.85),
    "neon": dict(shadow=(1, 1, 1), deep=1, soft=1, shine=0, tight=6, tint=1, edge=0, grain=0, rough=0.9, metal=0),
    "holo": dict(shadow=(0.7, 0.7, 1), deep=0.8, soft=0.3, shine=0, tight=6, tint=1, edge=0.5, grain=0, rough=0.9, metal=0),
}


def draw(t, on, color, glow=0.0):
    """Lays a color over some of a Paint. With `glow` it's a light, without it takes the light the part has."""
    c = np.tile(rgb(color), (len(t.p), 1)) if np.ndim(rgb(color)) == 1 else rgb(color); on = np.clip(on, 0, 1)
    t.color[:] = mix(t.color, c if glow else np.clip(c * (0.42 + 0.72 * t.light[:, None]), 0, 1), on); t.glow[:] = np.maximum(t.glow * (1 - on * (glow == 0)), on * glow)


line = lambda d, w: step(w * 1.25, w * 0.75, np.abs(d))


@dataclass
class Part:
    field: Field
    mat: str = "cloth"
    color: object = 0x808080
    tris: int = 200
    name: str = ""
    voxel: float = 0.0042
    """Changes the paint: (paint: Paint) -> None. See painter.py for what a Paint has."""
    paint: Callable | None = None
    """How much light it gives off, 0 to 1."""
    glow: float = 0
    """(x, y, z) -> how far it trails behind, 0 to 1. `phase` tells parts apart, `mode` is 0 to trail, 0.5 to circle, 1 to hover."""
    sway: Callable | None = None
    phase: float = 0
    mode: float = 0
    """Curves of the locks it's made of, for hair: see hair.py."""
    guide: object = None
    """How much more of the texture it gets than others of its size."""
    fine: float = 1
    """Leave out triangles that lie inside other parts."""
    hidden: bool = True
    """How dark the line is where it touches other parts, 0 for none."""
    ink: float = 1
    clear: float = 0
    """How thick the ink around it is. Faces have a thin one, or nose and lips would look drawn on."""
    line: float = 1
    """How large the painter's flat strokes are here, times those of its material."""
    stroke: float = 1
    """The most a voxel may be, for cloth: larger than its thickness tears holes."""
    thin: float = 9


class Person:
    """
    Everything a character is. `add` parts, then build.py does the rest. `rim` is the one hard light from behind it, a planet's color (see RIMS in
    painter.py) or your own, on its right, or on its left with `side=1`. The other side only gets a little of the cool `fill`.
    """
    def __init__(self, figure=None, ground=True, rim="cindra", side=-1, fill=0x5A78C8):
        self.figure, self.parts, self.ground, self.rim, self.side, self.fill = figure, [], ground, rim, side, fill

    def add(self, *parts):
        for part in parts:
            if isinstance(part, (list, tuple)): self.add(*part)
            elif part is not None: self.parts.append(part)
        return self
