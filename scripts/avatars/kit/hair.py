"""What hair is made from: a cap that ends at the hairline, and thick locks that flow into it and into each other."""
import numpy as np
from .body import *
from .field import *
from .mesh import Item, Piece
from .fit import CLIP
from .rig import HEAD, hair_weights, head_only


def cap(thick=0.028, front=33, side=-2, nape=-34, temple=62, soft=0.012):
    """The scalp: hair this thick, ending at the hairline. Heights are degrees up the head: over the face, at the ears and at the nape."""
    def f(p):
        q = p - HEAD
        turned = np.degrees(np.arctan2(np.abs(q[:, 0]), q[:, 2]))
        up = np.degrees(np.arctan2(q[:, 1], np.hypot(q[:, 0], q[:, 2])))
        line = side + (front - side) * smooth(temple + 14, temple - 14, turned) + (nape - side) * smooth(100, 128, turned)
        edge = (line - up) * F(np.pi / 180 * 0.21)
        return -_soft(-(head(p) - F(thick)), -edge, F(soft))
    return Field(f, head.low - thick, head.high + thick)


def _soft(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * h * k * F(1 / 6)


def lock(keys, wide, thick, steps=18, tip=0.6):
    """A lock over the head: keys of (turned, up, out) as in `on_head`, `wide` and `thick` half its size at each."""
    return strand([on_head(*k) for k in keys], wide, thick, out=HEAD, steps=steps, tip=tip)


def locks(*all, k=0.008):
    """Locks side by side: they touch, with a crease between them."""
    return fuse(*all, k=k)


def bell(levels, square=2.2, front=0.0):
    """One mass of long hair, in the shape of a bell: (height, half width, half depth) from the tips to the top. Grooves make the locks."""
    from .cloth import loft
    return loft([(y, w, d, front) for y, w, d in levels], square, 0.022)


def grooves(field, at, deep=0.012, wide=5.0, top=0.97, full=0.78, tips=0.0):
    """Cuts creases into a mass of hair, along the way it hangs: degrees around the head. `tips` makes each lock end round."""
    turns = np.sort(np.asarray(at, float))

    def f(x, y, z):
        a = np.degrees(np.arctan2(x, z))
        off = np.min([np.abs((a - t + 180) % 360 - 180) for t in turns], 0)
        return -deep * np.exp(-(off / wide) ** 2) * smooth(top, full, y)
    out = rough(field, f, deep)
    if not tips:
        return out

    def lift(x, y, z):
        a = np.degrees(np.arctan2(x, z))
        off = np.min([np.abs((a - t + 180) % 360 - 180) for t in turns], 0)
        return x, y - tips * np.exp(-(off / (wide * 1.6)) ** 2) * smooth(0.72, 0.58, y), z
    return bent(out, lift, 0.01)


def hair_item(pieces, hat=None, hides=(), **about):
    """`pieces` as worn, `hat` what's left under a closed hat: by itself it's cut from the pieces that have hair's own paint."""
    if hat is None:
        hat = [Piece(under_hat(pressed(p.field)), p.paint, p.finish, max(160, int(p.tris * 0.8)), p.weights, p.shade, voxel=p.voxel, name=p.name) for p in pieces]
    for p in pieces + hat:
        p.voxel = max(p.voxel, 0.005)
    return Item({"full": pieces, "hat": hat}, hides=list(hides), around=[head], about=about)
