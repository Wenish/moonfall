"""Faces: eyes, mouths and brows laid onto the head, all from the same few shapes."""
import numpy as np
from .body import head
from .cloth import on_surface
from .field import *
from .mesh import Item, Piece
from .rig import EYE, all_on, head_only

EYE_X, EYE_Y, MOUTH_Y = float(EYE[0]), float(EYE[1]), 0.645


def _oval(w, h, n=2.5):
    t = np.linspace(0, 2 * np.pi, 32, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    return outline(np.stack([np.sign(c) * np.abs(c) ** (2 / n) * w, np.sign(s) * np.abs(s) ** (2 / n) * h], 1))


def _line(points, wide):
    """A drawn line with round ends, as a flat shape."""
    from .field import _curve
    c = _curve(np.asarray(points, float), 18)
    a, ab = c[:-1].astype(F), np.diff(c, axis=0).astype(F)

    def f(x, y):
        best = np.full(len(x), np.inf, F)
        for i in range(len(a)):
            qx, qy = x - a[i, 0], y - a[i, 1]
            u = np.clip((qx * ab[i, 0] + qy * ab[i, 1]) / max(float(ab[i] @ ab[i]), 1e-12), 0, 1)
            best = np.minimum(best, np.hypot(qx - u * ab[i, 0], qy - u * ab[i, 1]))
        return best - F(wide)
    f.low, f.high = c.min(0) - wide, c.max(0) + wide
    return f


def _on(flat, at, paint, finish, tris, raised, bone, name, voxel=0.0022):
    return Piece(on_surface(head, flat, at, raised, deep=0.004), paint, finish, tris, all_on(bone), voxel=voxel, name=name)


def eye(side, w=0.0225, h=0.0470, x=EYE_X, y=EYE_Y, shine=True, look=(0, 0)):
    """An open eye. `look` moves its light."""
    bone, out = "eyeL" if side > 0 else "eyeR", [_on(_oval(w, h), (side * x, y), "ink", "eye", 90, 0.0060, "eyeL" if side > 0 else "eyeR", "eye")]
    if shine:
        out.append(_on(_oval(w * 0.36, w * 0.42, 2), (side * x + w * 0.26 + look[0], y + h * 0.50 + look[1]), "white", "glow", 24, 0.0085, bone, "shine", 0.0016))
    return out


def shut(side, bow=0.016, wide=0.034, x=EYE_X, y=EYE_Y, line=0.0062):
    """A closed eye: a curved line. `bow` above 0 is a happy arch, below 0 one that sleeps."""
    return [_on(_line([(-wide, -bow * 0.5), (0, bow * 0.5), (wide, -bow * 0.5)], line), (side * x, y - 0.004), "ink", "eye", 70, 0.0055, "head", "shut")]


def smile(wide=0.023, deep=0.013, x=0.0, y=MOUTH_Y, line=0.0050, lean=0.0):
    return [_on(_line([(-wide, deep * 0.5 + lean), (-wide * 0.55, -deep * 0.24), (0, -deep * 0.5), (wide * 0.55, -deep * 0.24), (wide, deep * 0.5 - lean)], line), (x, y), "ink", "eye", 130, 0.0045, "head", "mouth", 0.0018)]


def laugh(wide=0.034, high=0.036, y=MOUTH_Y, x=0.0):
    """An open, laughing mouth with a tongue."""
    shape = smooth_line([(-wide, high * 0.42), (0, high * 0.36), (wide, high * 0.42), (wide * 0.66, -high * 0.30), (0, -high * 0.56), (-wide * 0.66, -high * 0.30)], 36)
    tongue = smooth_line([(-wide * 0.46, -high * 0.24), (0, -high * 0.06), (wide * 0.46, -high * 0.24), (0, -high * 0.50)], 24)
    return [_on(outline(shape), (x, y), "mouth", "eye", 90, 0.0045, "head", "mouth"), _on(outline(tongue), (x, y), "tongue", "skin", 40, 0.0062, "head", "tongue", 0.0018)]


def small_o(r=0.0125, y=MOUTH_Y, tall=1.2):
    return [_on(_oval(r, r * tall, 2), (0, y), "mouth", "eye", 50, 0.0045, "head", "mouth", 0.0018)]


def brow(side, lift=0.0, lean=0.0, wide=0.026, bow=0.006, thick=0.0052, x=EYE_X):
    """`lean` above 0 is worried, below 0 stern."""
    inner, outer = lean, -lean
    return [_on(_line([(-side * wide, inner), (0, bow), (side * wide, outer)], thick), (side * x, EYE_Y + 0.070 + lift), "brow", "hair", 50, 0.0048, "head", "brow")]


def both_sides(make, **how):
    return make(1, **how) + make(-1, **how)


def face_item(*parts):
    return Item({"full": [piece for part in parts for piece in part]}, around=[])
