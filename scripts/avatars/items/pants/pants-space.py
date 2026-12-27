"""An astronaut's legs: blown up in segments between hard rings, with a large pad on each knee."""
from _shared import *


def build():
    leg = leg_tube([(0.106, 0.070, 0.076, 0.002, 0.006), (0.122, 0.086, 0.094, 0.002, 0.010), (0.144, 0.090, 0.099, 0.002, 0.011), (0.166, 0.078, 0.088, 0.002, 0.006), (0.186, 0.090, 0.101, 0.002, 0.011), (0.214, 0.092, 0.104, 0.001, 0.011), (0.238, 0.080, 0.094, 0, 0.004), (0.262, 0.084, 0.102, 0, 0.003), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.3, 0.012)
    rings = fuse(leg_tube([(0.090, 0.073, 0.080, 0.002, 0.008), (0.102, 0.076, 0.083, 0.002, 0.008), (0.114, 0.073, 0.080, 0.002, 0.008)], 2.2, 0.009), leg_tube([(0.228, 0.086, 0.100, 0, 0.004), (0.238, 0.090, 0.104, 0, 0.004), (0.248, 0.086, 0.101, 0, 0.004)], 2.3, 0.009))
    smooth_leg = leg_tube([(0.12, 0.090, 0.102, 0.002, 0.011), (0.25, 0.090, 0.102, 0.002, 0.011)], 2.2)
    pad = fuse(on_surface(smooth_leg, square(0.090, 0.070, 0.022), (0.094, 0.188), 0.010, deep=0.02), on_surface(smooth_leg, square(0.056, 0.038, 0.014), (0.094, 0.188), 0.0165, deep=0.02))
    return Item({"full": [*trousers(leg, tris=380), *sides(rings, "accent", "vinyl", tris=220, weights=leg_weights, voxel=0.0036), *sides(pad, "secondary", "rubber", tris=180, weights=leg_weights, voxel=0.0034)]}, hides=PANTS_HIDE, around=[everything])
