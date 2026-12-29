"""Moon slippers: soft plush, puffed up all around, with a fat roll at the ankle and a crescent moon on top of each."""
from _shared import *


def build():
    toe = pillow((SX, 0.044, 0.078), (0.071, 0.044, 0.086), 2.4)
    back = leg_tube([(0.024, 0.060, 0.066, -0.006, 0.006), (0.058, 0.055, 0.059, -0.004, 0.003), (0.090, 0.052, 0.055, -0.002, 0.001)], 2.2, 0.010)
    whole = both(fuse(toe, back, k=0.024), above(0.012), k=0.004)
    roll = collar_ring(0.090, 0.045, 0.013)
    moon = outline(crescent(0.026), 0.0035)
    cz, cy, tilt = 0.118, 0.084, np.radians(30)

    def f(x, y, z):
        u = (z - cz) * np.cos(tilt) - (y - cy) * np.sin(tilt)
        d = moon(x - SX, -u)
        return np.maximum(d, np.maximum(0.045 - y, 0.07 - z))
    where = free(f, v(SX - 0.04, 0.04, 0.06), v(SX + 0.04, 0.13, 0.18))
    patch = both(grow(whole, 0.007), where, k=0.004)
    return both_feet((whole, "primary", "cloth", 380, {"name": "upper"}), (roll, "primary", "cloth", 140),
                     (slab(footprint(0.073, 0.066, 0.124), 0.0, 0.026, 0.010), "secondary", "rubber", 200), (patch, "accent", "cloth", 200, {"voxel": 0.0026}))
