"""Headphones and earrings, on the bare head. The game moves them out over the hair, and a band up."""
import numpy as np
from kit.body import *
from kit.field import *
from kit.mesh import Item, Piece
from kit.rig import HEAD, head_only

UP = -9
EAR = on_head(90, UP)


def across(field, out=0.0, size=1.0, y=0.0):
    """Puts something made around y (a lathe) on the left ear, its +y pointing out."""
    return move(field, EAR + v(out, y, 0), frame((1, 0.0, 0), (0, 0, 1)), size)


def puck(r, low, high, edge=0.010, square=False):
    """A round disc between two distances from the head."""
    return across(lathe([(0, low + edge), (r - edge, low + edge), (r - edge, high - edge), (0, high - edge)], edge))


def headband(wide, thick, off=0.012, start=22):
    """Over the top from ear to ear. It ends in the cups' yokes."""
    half_ = [on_head(90, up, off + thick) for up in (start, 40, 58, 74)]
    line = [*half_, HEAD + v(0, float(on_head(90, 89.9)[1] - HEAD[1]) + off + 0.006 + thick, 0), *[p * v(-1, 1, 1) for p in half_[::-1]]]
    return strand(line, wide, thick, out=HEAD, steps=40, tip=0.7)
