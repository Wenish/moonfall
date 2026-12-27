"""Narrower below the knee, then a very high, fat cuff, turned up twice."""
from _shared import *


def build():
    leg = leg_tube([(0.140, 0.074, 0.082, 0.001, 0.002), (0.190, 0.084, 0.095, 0.001, 0.005), (0.240, 0.082, 0.099, 0, 0.001), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.4, 0.013)
    cuff_ = leg_tube([(0.096, 0.086, 0.094, 0.002, 0.008), (0.120, 0.090, 0.098, 0.002, 0.011), (0.142, 0.089, 0.097, 0.002, 0.010), (0.160, 0.085, 0.093, 0.002, 0.007)], 2.5, 0.014)
    fold = lambda x, y, z: y - 0.122
    out = lambda x, y, z: np.where(z > 0.02, np.abs(x) - 0.118, 9)
    return Item({"full": [*trousers(groove(leg, out, 0.003), shade=seam(out)), *sides(groove(cuff_, fold, 0.005, 0.005), "secondary", tris=300, weights=leg_weights, shade=seam(fold))]}, hides=PANTS_HIDE, around=[everything])
