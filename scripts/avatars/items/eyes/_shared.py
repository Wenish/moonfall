"""Frames around the eyes. Everything is a thick tube: two rims, a bridge and arms straight back over the temples."""
import numpy as np
from kit.body import *
from kit.field import *
from kit.mesh import Item, Piece
from kit.rig import EYE, head_only

X, Y = float(EYE[0]) + 0.001, float(EYE[1]) + 0.001
Z, WRAP = 0.2140, 7
"""How high the arms are."""
ARM_Y = Y + 0.022


def place(field, x=X, y=Y, z=Z):
    """Puts something flat, facing +z, in front of the left eye, a little turned around the face."""
    return move(field, (x, y, z), turn(y=WRAP))


def rim(points, tube=0.0070):
    """A tube along a closed line of (x, y)."""
    flat = outline(points)
    low, high = np.append(flat.low, 0) - tube, np.append(flat.high, 0) + tube
    return Field(lambda p: np.hypot(flat(p[:, 0], p[:, 1]), p[:, 2]) - F(tube), low, high)


def beside(turned, y, out):
    """A point next to the left side of the head at this height."""
    up = 0.0
    for _ in range(12):
        at = on_head(turned, up, out)
        up += float(np.degrees((y - at[1]) / 0.22))
    return at


def temple(start, tube=0.0070):
    """The arm on the left side, from `start` on the rim, close along the head."""
    x, y, z = start
    way = [(x, y, z), beside(52, y, 0.011), beside(64, y, 0.010), beside(80, y, 0.008), beside(104, y, 0.004)]
    return strand(way, tube, tube * 1.3, steps=24, out=[(0, 1, 0)] * 5)


def bridge(x, y, tube=0.0070, z=Z):
    return strand([(-x, y, z + 0.004), (0, y + 0.008, z + 0.009), (x, y, z + 0.004)], tube, steps=12)


def oblong(w, h, n):
    t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    return np.stack([np.sign(c) * np.abs(c) ** (2 / n) * w, np.sign(s) * np.abs(s) ** (2 / n) * h], 1)


def glasses(frame_field, tris, finish, *more):
    return Item({"full": [Piece(frame_field, "primary", finish, tris, head_only, voxel=0.0028, name="frame"), *more]}, around=[])
