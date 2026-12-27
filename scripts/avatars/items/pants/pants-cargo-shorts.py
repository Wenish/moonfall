"""Long, square shorts with a pocket that stands out at each side."""
from _shared import *


def build():
    leg = leg_tube([(0.166, 0.092, 0.103, 0.002, 0.010), (0.200, 0.091, 0.102, 0.002, 0.009), (0.250, 0.083, 0.099, 0, 0.001), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.9, 0.014)
    bag, flap = side_pocket(leg, 0.012, 0.226, 0.044, 0.034, 0.021)
    hem = lambda x, y, z: y - 0.190
    return Item({"full": [*trousers(groove(leg, hem, 0.004), tris=400, shade=seam(hem)), *sides(bag, tris=130, weights=thigh_only), *sides(flap, "secondary", tris=120, weights=thigh_only, voxel=0.0036)]}, hides=SHORT_HIDES, around=[everything])
