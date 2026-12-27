"""A runner from long ago: long and low on a wedge that turns up at the toe and flares at the heel, with suede over toe and heel."""
from _shared import *


def build():
    whole = both(last(0.096, 0.053, z=0.075), above(0.022), k=0.004)
    base = lambda x, z: smooth(0.062, 0.125, z) * 0.018 + smooth(-0.070, -0.105, z) * 0.010
    top = lambda x, z: 0.040 - smooth(-0.06, 0.05, z) * 0.010 + smooth(0.062, 0.120, z) * 0.026
    wedge = slab(footprint(0.070, 0.066, 0.120), base, top, 0.009, lambda y: smooth(0.036, 0.008, y) * 0.004)
    toe = panel(whole, [(0.084, 0.000), (0.092, 0.046), (0.114, 0.066), (0.124, 0.100), (0.170, 0.100), (0.170, 0.0)], 0.005)
    heel = panel(whole, [(-0.100, 0.0), (-0.100, 0.094), (-0.056, 0.094), (-0.034, 0.066), (-0.030, 0.0)], 0.005)
    side = panel(whole, [(0.014, 0.020), (0.030, 0.082), (0.052, 0.082), (0.038, 0.020)], 0.005, 0.004)
    return both_feet((whole, "primary", "cloth", 260, {"name": "upper"}), (wedge, "secondary", "rubber", 220), (fuse(toe, heel, side), "accent", "cloth", 300, {"voxel": 0.0034}),
                     (fuse(strap(whole, 0.076, 0.090, 15, 0.0080, 0.0095), strap(whole, 0.100, 0.084, 15, 0.0080, 0.0095)), "primary", "rubber", 100, {"voxel": 0.0028}))
