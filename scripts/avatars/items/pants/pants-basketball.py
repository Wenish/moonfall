"""Basketball shorts: long and loose past the knee, with one broad stripe down each side that runs into the hem."""
from _shared import *


def build():
    leg = leg_tube([(0.154, 0.099, 0.106, 0.002, 0.018), (0.195, 0.093, 0.102, 0.002, 0.012), (0.245, 0.083, 0.098, 0, 0.002), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.6, 0.012)
    stripe = free(lambda x, y, z: np.maximum(np.maximum(np.abs(z - 0.002) - 0.020, 0.10 - x), 0.150 - y), v(0.09, 0.14, -BIG), v(BIG, 0.34, BIG))
    hem = free(lambda x, y, z: y - 0.174, v(-BIG, 0.14, -BIG), v(BIG, 0.19, BIG))
    # only the edge of the hem is trimmed, so its underside stays the shorts' color
    under = leg_tube([(0.13, 0.090, 0.097, 0.002, 0.018), (0.17, 0.090, 0.097, 0.002, 0.018)], 2.6, 0.004)
    trim = cut(lying(leg, fuse(stripe, hem, k=0.006), 0.005, 0.004), under)
    return Item({"full": [*shorts(leg, tris=400), *sides(trim, "secondary", tris=340, weights=thigh_only, voxel=0.0032)]}, hides=SHORT_HIDES, around=[everything])
