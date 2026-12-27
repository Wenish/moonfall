"""Golden reference B: the measure for long, soft hair. A round bob, thick bangs in three parts, ends that curl in."""
from kit.hair import *


def build():
    mass = bell([(0.548, 0.236, 0.200), (0.572, 0.284, 0.246), (0.620, 0.306, 0.270), (0.700, 0.296, 0.268), (0.800, 0.276, 0.262), (0.900, 0.246, 0.240), (0.985, 0.176, 0.172), (1.036, 0.070, 0.068)], front=-0.006)
    mass = grooves(mass, (62, 96, 132, 164, -164, -132, -96, -62), deep=0.016, wide=5.5, tips=0.030)
    # the face looks out between the sides and under the bangs
    window = pillow((0, 0.56, 0.25), (0.196, 0.245, 0.235), 5)
    mass = cut(mass, window, k=0.030)
    # three broad plates with straight lower edges, over the forehead
    bangs = [strand([on_head(t * 0.7, 76, 0.018), on_head(t, 50, 0.047), on_head(t * 1.02, 24, 0.053), (np.sin(np.radians(t)) * 0.262, 0.778, np.cos(np.radians(t * 0.95)) * 0.236)], [w * 0.8, w, w, w * 0.98], [0.018, 0.026, 0.027, 0.022], out=HEAD, steps=18, tip=0.22) for t, w in ((-34, 0.076), (3, 0.078), (40, 0.074))]
    whole = fuse(mass, fuse(*bangs, k=0.003), k=0.022)
    whole = cut(whole, grow(head, 0.0015), k=0.004)
    return hair_item([Piece(whole, "primary", "hair", 2500, hair_weights, name="hair", hidden=False)])
