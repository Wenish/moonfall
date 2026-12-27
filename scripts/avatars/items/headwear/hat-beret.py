"""A beret: a soft, wide disc that hangs down over one ear, with its little stalk."""
from _shared import *


def build():
    slip = turn(z=-14, x=-3)
    disc = move(pillow((0, 0, 0), (0.318, 0.122, 0.300), 2.3), (0.026, 0.066, -0.012), slip)
    under = loft([(-0.012, 0.262, 0.243), (0.02, 0.266, 0.247), (0.05, 0.256, 0.238)], 2.6, 0.012)
    felt = fuse(disc, under, k=0.030)
    holds(felt)
    edge = loft([(-0.018, 0.264, 0.245), (0.004, 0.274, 0.255), (0.026, 0.266, 0.247)], 2.6, 0.015)
    at = v(0.026, 0.066, -0.012)
    stalk = strand([at + slip @ v(0, y, 0) + v(x, 0, 0) for x, y in ((0, 0.108), (0.002, 0.142), (0.012, 0.170))], [0.017, 0.014, 0.016], steps=8, tip=0.9)
    return closed(part(felt, "primary", 1000, name="felt"), part(edge, "primary", 420, name="edge"), part(stalk, "primary", 90, voxel=0.003, name="stalk"), ear=0)
