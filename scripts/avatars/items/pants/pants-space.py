"""An astronaut's legs: blown up in segments between hard rings, with a large pad on each knee."""
from _shared import *


def build():
    leg = leg_tube([(0.106, 0.070, 0.076, 0.002, 0.006), (0.122, 0.086, 0.094, 0.002, 0.010), (0.144, 0.090, 0.099, 0.002, 0.011), (0.166, 0.078, 0.088, 0.002, 0.006), (0.186, 0.090, 0.101, 0.002, 0.011), (0.214, 0.092, 0.104, 0.001, 0.011), (0.238, 0.080, 0.094, 0, 0.004), (0.262, 0.084, 0.102, 0, 0.003), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.3, 0.012)
    rings = fuse(leg_tube([(0.090, 0.073, 0.080, 0.002, 0.008), (0.102, 0.076, 0.083, 0.002, 0.008), (0.114, 0.073, 0.080, 0.002, 0.008)], 2.2, 0.009), leg_tube([(0.228, 0.086, 0.100, 0, 0.004), (0.238, 0.090, 0.104, 0, 0.004), (0.248, 0.086, 0.101, 0, 0.004)], 2.3, 0.009))
    smooth_leg = leg_tube([(0.12, 0.090, 0.102, 0.002, 0.011), (0.25, 0.090, 0.102, 0.002, 0.011)], 2.2)
    ribs_ = lambda x, y, z: np.abs(y - 0.190) - 0.0125  # they also keep the pad on the knee when it bends
    pad = groove(on_surface(smooth_leg, square(0.088, 0.070, 0.022), (0.094, 0.190), 0.016, deep=0.025), ribs_, 0.0035, 0.004)
    return Item({"full": [*trousers(leg, tris=340), *sides(rings, "accent", "vinyl", tris=210, weights=leg_weights, voxel=0.0036), *sides(pad, "secondary", "rubber", tris=210, weights=leg_weights, voxel=0.003, shade=seam(ribs_))]}, hides=PANTS_HIDE, around=[everything])
