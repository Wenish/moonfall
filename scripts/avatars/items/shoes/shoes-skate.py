"""Wide and flat, with a puffy tongue, a broad seam over the toes and one fat slanted stripe on each side."""
from _shared import *


def build():
    whole = fuse(pillow((SX, 0.040, 0.076), (0.064, 0.043, 0.076), 2.9), last(0.100), k=0.03)
    toe = lambda x, y, z: z - 0.116 - (y - 0.05) * 0.3 + ((np.abs(x) - SX) / 0.06) ** 2 * 0.012
    tongue = move(pillow((0, 0, 0), (0.034, 0.022, 0.012), 2.8), (SX - 0.002, 0.097, 0.054), turn(x=-35))
    line = [(-0.030, 0.020), (-0.004, 0.020), (0.052, 0.092), (0.026, 0.092)]
    return both_feet((groove(whole, toe, 0.004), "primary", "cloth", 400, {"shade": seam(toe), "name": "upper"}), (tongue, "primary", "cloth", 80),
                     (slab(footprint(0.077, 0.068, 0.118), 0, 0.032, 0.008), "secondary", "rubber", 180),
                     (fuse(strap(whole, 0.080, 0.090, 15, 0.0085, 0.009), strap(whole, 0.106, 0.082, 15, 0.0085, 0.009), panel(whole, line, 0.0055, 0.004, 0.004)), "accent", "rubber", 230, {"voxel": 0.003}))
