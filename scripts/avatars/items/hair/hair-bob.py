"""A classic bob: a smooth helmet with a parting on the left, swept off the forehead to both sides, longer at the cheeks than at the nape."""
from kit.hair import *

PART = 0.062  # how far left the parting is


def build():
    mass = bell([(0.552, 0.232, 0.196), (0.580, 0.284, 0.244), (0.640, 0.300, 0.264), (0.720, 0.292, 0.268), (0.810, 0.270, 0.262), (0.900, 0.236, 0.238), (0.985, 0.168, 0.172), (1.040, 0.064, 0.068)], square=2.15, front=-0.004)
    # shorter behind: the lower edge rises to the nape
    mass = bent(mass, lambda x, y, z: (x, y - 0.052 * smooth(0.10, -0.22, z) * smooth(0.80, 0.60, y), z), 0.06)
    mass = grooves(mass, (108, 146, -146, -108), deep=0.009, wide=6, top=0.92, full=0.70, tips=0.010)
    window = pillow((0.010, 0.60, 0.25), (0.190, 0.325, 0.235), 2.8)
    mass = cut(mass, window, k=0.030)
    sweep = [
        strand([on_head(26, 78, 0.024), on_head(0, 56, 0.036), on_head(-32, 34, 0.044), on_head(-58, 14, 0.046), on_head(-68, -14, 0.040), (-0.226, 0.590, 0.092)],
               [0.056, 0.078, 0.076, 0.066, 0.054, 0.036], [0.020, 0.030, 0.032, 0.030, 0.028, 0.022], out=HEAD, steps=24, tip=0.7),
        strand([on_head(32, 76, 0.024), on_head(40, 54, 0.036), on_head(54, 32, 0.042), on_head(66, 8, 0.042), on_head(71, -18, 0.038), (0.226, 0.590, 0.092)],
               [0.046, 0.060, 0.060, 0.056, 0.050, 0.036], [0.020, 0.028, 0.030, 0.030, 0.028, 0.022], out=HEAD, steps=24, tip=0.7),
    ]
    whole = fuse(mass, locks(*sweep, k=0.004), k=0.028)
    line = lambda x, y, z: -0.016 * np.exp(-((x - PART - 0.10 * np.maximum(0, -z)) / 0.010) ** 2) * smooth(0.90, 0.95, y) * smooth(-0.14, -0.04, z)
    whole = cut(rough(whole, line, 0.016), grow(head, 0.0015), k=0.004)
    return hair_item([Piece(whole, "primary", "hair", 2500, head_only, name="hair", hidden=False)])
