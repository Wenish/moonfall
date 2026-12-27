from kit.cloth import *


def build():
    leg = leg_tube([(0.108, 0.092, 0.100, 0.002, 0.014), (0.180, 0.087, 0.098, 0.002, 0.010), (0.250, 0.080, 0.098, 0, 0.000), (0.300, 0.074, 0.096, 0, -0.006), (0.340, 0.064, 0.088, 0, -0.014)], 2.6, 0.012)
    hem = leg_tube([(0.090, 0.096, 0.104, 0.002, 0.015), (0.111, 0.098, 0.106, 0.002, 0.015), (0.132, 0.095, 0.103, 0.002, 0.014)], 2.6, 0.011)
    line = lambda x, y, z: np.where(z > 0.02, np.abs(x) - 0.118, 9)
    return Item({"full": [*trousers(groove(leg, line, 0.003), shade=seam(line)), *sides(hem, "secondary", tris=260, weights=leg_weights)]}, hides=PANTS_HIDE, around=[everything])
