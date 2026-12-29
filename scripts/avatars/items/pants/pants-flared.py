"""Bell-bottoms: close around the knee, then opening wide like a bell over the shoes, with stitching at the hem and the pockets."""
from _shared import *


def build():
    leg = leg_tube([(0.080, 0.108, 0.116, 0.006, 0.028), (0.100, 0.104, 0.112, 0.005, 0.025), (0.135, 0.088, 0.097, 0.003, 0.012), (0.175, 0.074, 0.086, 0.001, 0.002), (0.210, 0.076, 0.091, 0, 0.000), (0.255, 0.078, 0.096, 0, -0.002), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.2, 0.016)
    hem = leg_tube([(0.098, 0.110, 0.118, 0.005, 0.025), (0.106, 0.108, 0.116, 0.005, 0.023), (0.114, 0.104, 0.112, 0.004, 0.020)], 2.2, 0.006)
    front = lambda x, y, z: np.where(z > 0, np.hypot(np.abs(x) - 0.160, y - 0.312) - 0.070, 9)
    return Item({"full": [*trousers(leg, tris=420), *sides(hem, "secondary", tris=240, weights=leg_weights, voxel=0.003), *sides(thread(leg, front, 0.0060, 0.006), "secondary", tris=100, weights=leg_weights, voxel=0.0028)]}, hides=PANTS_HIDE, around=[everything])
