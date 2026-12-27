"""Boots to pull on: smooth leather, a wide stretchy piece at each side, and a low heel."""
from _shared import *


def build():
    whole = last(0.128, 0.054, (0.061, 0.050, 0.078), instep=0.038)
    gore = panel(whole, [(-0.026, 0.150), (-0.022, 0.090), (-0.004, 0.056), (0.016, 0.056), (0.036, 0.090), (0.040, 0.150)], 0.0040, 0.004)
    base = lambda x, z: smooth(-0.032, -0.024, z) * smooth(0.080, 0.050, z) * 0.012 + smooth(0.10, 0.125, z) * 0.006
    return both_feet((whole, "primary", "vinyl", 360, {"name": "upper"}), (both(gore, below(0.122), k=0.004), "accent", "cloth", 200, {"voxel": 0.0032}),
                     (slab(footprint(0.068), base, 0.034, 0.007), "secondary", "rubber", 220))
