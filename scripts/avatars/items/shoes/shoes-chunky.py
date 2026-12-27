"""Mostly sole: a huge wavy one that swells out under heel and toe, with layered panels above."""
from _shared import *


def build():
    whole = both(move(last(0.100, 0.054), (0, 0.008, 0)), above(0.022), k=0.004)
    wave = lambda x, z: 0.054 + 0.010 * np.cos((z + 0.085) * 2 * np.pi / 0.118)
    base = lambda x, z: smooth(0.076, 0.125, z) * 0.012
    huge = slab(footprint(0.073, 0.070, 0.122), base, wave, 0.013, lambda y: 0.008 * np.maximum(np.sin(np.clip(y / 0.055, 0, 1) * np.pi), 0) - 0.004)
    cleft = lambda x, y, z: y - 0.026 - 0.007 * np.cos((z + 0.045) * 2 * np.pi / 0.118)
    toe = panel(whole, [(0.106, 0.0), (0.112, 0.080), (0.128, 0.100), (0.170, 0.090), (0.170, 0.0)], 0.006)
    heel = panel(whole, [(-0.100, 0.0), (-0.100, 0.090), (-0.050, 0.090), (-0.030, 0.074), (0.026, 0.080), (0.040, 0.050), (0.040, 0.0)], 0.006)
    return both_feet((whole, "primary", "cloth", 260, {"name": "upper"}), (groove(huge, cleft, 0.005, 0.005), "secondary", "rubber", 330, {"shade": seam(cleft)}), (fuse(toe, heel), "accent", "cloth", 220),
                     (fuse(strap(whole, 0.080, 0.100, 15, 0.0085, 0.010), strap(whole, 0.103, 0.092, 15, 0.0085, 0.010)), "primary", "rubber", 100, {"voxel": 0.003}))
