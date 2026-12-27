"""Too long: heavy cotton that piles up in two fat rolls over the shoes, with two stripes down each side."""
from _shared import *


def build():
    leg = leg_tube([(0.088, 0.084, 0.092, 0.002, 0.006), (0.104, 0.092, 0.101, 0.002, 0.012), (0.120, 0.089, 0.098, 0.002, 0.009), (0.132, 0.080, 0.089, 0.002, 0.002), (0.145, 0.092, 0.101, 0.002, 0.012), (0.164, 0.095, 0.104, 0.002, 0.014), (0.186, 0.081, 0.093, 0.001, 0.003), (0.230, 0.083, 0.099, 0, 0.002), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.4, 0.013)
    fold = lambda x, y, z: y - 0.132
    outer = free(lambda x, y, z: np.maximum(np.maximum(np.abs(np.abs(z - 0.002) - 0.019) - 0.0100, 0.10 - x), 0.092 - y), v(0.09, 0.05, -BIG), v(BIG, 0.33, BIG))
    return Item({"full": [*trousers(leg, tris=440, shade=seam(fold)), *sides(lying(leg, outer, 0.0045, 0.004), "secondary", tris=260, weights=leg_weights, voxel=0.0034)]}, hides=PANTS_HIDE, around=[everything])
