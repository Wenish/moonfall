"""Short and wide like a bell, with a high, thick, turned-up hem that stands out all around."""
from _shared import *


def build():
    leg = leg_tube([(0.196, 0.089, 0.099, 0.002, 0.008), (0.240, 0.084, 0.098, 0.001, 0.003), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.5, 0.012)
    hem = leg_tube([(0.172, 0.097, 0.107, 0.002, 0.016), (0.194, 0.097, 0.107, 0.002, 0.016), (0.216, 0.095, 0.105, 0.002, 0.014)], 2.7, 0.009)
    front = lambda x, y, z: np.where(z > 0, np.hypot(np.abs(x) - 0.160, y - 0.312) - 0.066, 9)
    return Item({"full": [*trousers(groove(leg, front, 0.0045), tris=470), *sides(hem, "secondary", tris=280, weights=leg_weights)]}, hides=SHORT_HIDES, around=[everything])
