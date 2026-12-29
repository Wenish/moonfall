"""Corduroy: broad soft wales running down a rounded leg, ending in a flat turned hem."""
from _shared import *

COUNT, DEEP = 12, 0.0055


def wale(x, y, z):
    a = np.arctan2(np.abs(x) - (LEG_X + 0.004), z - 0.002)
    return np.cos(a * COUNT)


def build():
    plain = leg_tube([(0.104, 0.088, 0.097, 0.002, 0.010), (0.150, 0.092, 0.101, 0.002, 0.012), (0.205, 0.089, 0.100, 0.001, 0.008), (0.255, 0.082, 0.098, 0, 0.001), (0.300, 0.068, 0.091, 0, -0.011), (0.340, 0.060, 0.083, 0, -0.018)], 2.3, 0.013)
    only = lambda y: smooth(0.305, 0.265, y)
    leg = rough(plain, lambda x, y, z: DEEP * (wale(x, y, z) * 0.5 - 0.5) * only(y), DEEP)
    shade = lambda x, y, z: np.clip(-wale(x, y, z), 0, 1) ** 2 * 0.8 * only(y)
    hem = leg_tube([(0.090, 0.092, 0.101, 0.002, 0.013), (0.108, 0.094, 0.103, 0.002, 0.014), (0.126, 0.092, 0.101, 0.002, 0.013)], 2.4, 0.009)
    return Item({"full": [*trousers(leg, tris=560, shade=shade), *sides(hem, "secondary", tris=200, weights=leg_weights)]}, hides=PANTS_HIDE, around=[everything])
