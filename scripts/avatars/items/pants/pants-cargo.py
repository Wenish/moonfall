"""Wide and heavy, with a large pocket that stands out at each side and a seam over the knee."""
from _shared import *


def build():
    leg = leg_tube([(0.090, 0.092, 0.102, 0.002, 0.012), (0.110, 0.094, 0.104, 0.002, 0.013), (0.170, 0.090, 0.102, 0.002, 0.009), (0.235, 0.084, 0.100, 0, 0.002), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.8, 0.014)
    bag, flap = side_pocket(leg, 0.012, 0.202, 0.048, 0.046, 0.024)
    hem, knee = lambda x, y, z: y - 0.120, lambda x, y, z: np.where(z > 0, y - 0.205 - (np.abs(x) - 0.09) * 0.10, 9)
    grooved = groove(groove(leg, hem, 0.004), knee, 0.004)
    return Item({"full": [*trousers(grooved, tris=420, shade=seam(hem, knee)), *sides(bag, tris=130, weights=thigh_only), *sides(flap, "secondary", tris=130, weights=thigh_only, voxel=0.0036)]}, hides=PANTS_HIDE, around=[everything])
